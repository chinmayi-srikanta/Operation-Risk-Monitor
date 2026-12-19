import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
  process.env.DB_NAME = "test_database_not_used";
});

vi.mock("../server/config/db.js", () => {
  const query = vi.fn();
  return { default: { query, connect: vi.fn(async () => ({ query, release: vi.fn() })) } };
});

import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../server/server.js";
import pool from "../server/config/db.js";

let currentUser;
const tokenFor = (id = 1, jwtRole = "VIEWER") => jwt.sign({ id, role: jwtRole }, "test-secret");
const authorized = (requestBuilder, role, id = 1) => {
  currentUser = { id, name: "Current User", email: "current@example.com", role };
  return requestBuilder.set("Authorization", `Bearer ${tokenFor(id, "ADMIN")}`);
};
const eventPayload = { title: "Network interruption", description: "Test", severity: "low", source: "monitor" };

function mockDatabase() {
  pool.query.mockImplementation(async (sql, values = []) => {
    const statement = String(sql).replace(/\s+/g, " ");
    if (statement.includes("SELECT id, role FROM users WHERE id = $1 FOR UPDATE")) return { rowCount: 1, rows: [{ id: Number(values[0]), role: "VIEWER" }] };
    if (statement.includes("SELECT id, name, email, role FROM users WHERE id = $1")) return currentUser ? { rowCount: 1, rows: [currentUser] } : { rowCount: 0, rows: [] };
    if (statement.includes("SELECT COUNT(*) FROM operational_events")) return { rows: [{ count: "0" }] };
    if (statement.includes("SELECT COUNT(*) FROM alerts")) return { rows: [{ count: "0" }] };
    if (statement.includes("AVG(risk_score)")) return { rows: [{ avg: 0 }] };
    if (statement.includes("FROM operational_events e")) return { rows: [] };
    if (statement.includes("FROM alerts a")) return { rows: [] };
    if (statement.includes("FROM audit_logs")) return { rows: [] };
    if (statement.includes("INSERT INTO operational_events")) return { rows: [{ id: 10, ...eventPayload, severity: "LOW", risk_score: 20 }] };
    if (statement.includes("UPDATE operational_events")) return { rowCount: 1, rows: [{ id: 10, ...eventPayload, severity: "LOW", risk_score: 20 }] };
    if (statement.includes("UPDATE alerts")) return { rowCount: 1, rows: [{ id: 1 }] };
    if (statement.includes("SELECT id, name, email, role, created_at FROM users")) return { rows: [] };
    if (statement.includes("SELECT id FROM users WHERE email")) return { rowCount: 0, rows: [] };
    if (statement.includes("INSERT INTO users")) return { rows: [{ id: 2, name: "New User", email: "new@example.com", role: "VIEWER" }] };
    if (statement.includes("UPDATE users SET role")) return { rows: [{ id: Number(values[1]), name: "User", email: "user@example.com", role: values[0] }] };
    return { rowCount: 1, rows: [] };
  });
}

beforeEach(() => {
  currentUser = null;
  pool.query.mockReset();
  pool.connect.mockClear();
  mockDatabase();
});

const readableRoutes = [
  ["dashboard", "get", "/api/dashboard"],
  ["events", "get", "/api/events"],
  ["alerts", "get", "/api/alerts"],
  ["profile", "get", "/api/profile"],
];

describe("role-based access", () => {
  it.each(["ADMIN", "RESPONDER", "VIEWER"])("allows %s to view every shared route", async (role) => {
    for (const [, method, url] of readableRoutes) {
      const response = await authorized(request(app)[method](url), role);
      expect(response.status).toBe(200);
    }
  });

  it.each(["ADMIN", "RESPONDER"])("allows %s to create/edit events and resolve alerts", async (role) => {
    const create = await authorized(request(app).post("/api/events"), role).send(eventPayload);
    const update = await authorized(request(app).put("/api/events/10"), role).send(eventPayload);
    const resolve = await authorized(request(app).patch("/api/alerts/1/resolve"), role).send({});
    expect([create.status, update.status, resolve.status]).toEqual([201, 200, 200]);
  });

  it("blocks VIEWER from event changes and alert resolution", async () => {
    const create = await authorized(request(app).post("/api/events"), "VIEWER").send(eventPayload);
    const update = await authorized(request(app).put("/api/events/10"), "VIEWER").send(eventPayload);
    const resolve = await authorized(request(app).patch("/api/alerts/1/resolve"), "VIEWER").send({});
    expect([create.status, update.status, resolve.status]).toEqual([403, 403, 403]);
  });

  it("allows ADMIN to use every admin route", async () => {
    const audit = await authorized(request(app).get("/api/audit-logs"), "ADMIN");
    const list = await authorized(request(app).get("/api/users"), "ADMIN");
    const create = await authorized(request(app).post("/api/users"), "ADMIN").send({ name: "New User", email: "new@example.com", password: "very-secure-pass" });
    const change = await authorized(request(app).patch("/api/users/2/role"), "ADMIN").send({ role: "RESPONDER" });
    expect([audit.status, list.status, create.status, change.status]).toEqual([200, 200, 201, 200]);
  });

  it.each(["RESPONDER", "VIEWER"])("blocks %s from every admin route", async (role) => {
    const audit = await authorized(request(app).get("/api/audit-logs"), role);
    const list = await authorized(request(app).get("/api/users"), role);
    const create = await authorized(request(app).post("/api/users"), role).send({});
    const change = await authorized(request(app).patch("/api/users/2/role"), role).send({ role: "VIEWER" });
    expect([audit.status, list.status, create.status, change.status]).toEqual([403, 403, 403, 403]);
  });
});

describe("authentication and user management safeguards", () => {
  it("returns 401 for missing and invalid tokens", async () => {
    expect((await request(app).get("/api/events")).status).toBe(401);
    expect((await request(app).get("/api/events").set("Authorization", "Bearer invalid")).status).toBe(401);
  });

  it("returns 500 when the current-user database lookup fails", async () => {
    pool.query.mockRejectedValueOnce(new Error("database unavailable"));
    const response = await request(app).get("/api/events").set("Authorization", `Bearer ${tokenFor()}`);
    expect(response.status).toBe(500);
    expect(response.body.error).toEqual({ code: "INTERNAL_ERROR", message: "An unexpected server error occurred" });
  });

  it("returns 401 when a valid token belongs to a deleted user", async () => {
    currentUser = null;
    const response = await request(app).get("/api/events").set("Authorization", `Bearer ${tokenFor()}`);
    expect(response.status).toBe(401);
  });

  it("uses the database role instead of the JWT role", async () => {
    currentUser = { id: 1, name: "Viewer", email: "viewer@example.com", role: "VIEWER" };
    const response = await request(app).post("/api/events").set("Authorization", `Bearer ${tokenFor(1, "ADMIN")}`).send(eventPayload);
    expect(response.status).toBe(403);
  });

  it("has no public registration route", async () => {
    const response = await request(app).post("/api/auth/register").send({});
    expect(response.status).toBe(404);
  });

  it("rejects invalid roles without changing the database", async () => {
    const response = await authorized(request(app).patch("/api/users/2/role"), "ADMIN").send({ role: "ANALYST" });
    expect(response.status).toBe(400);
    expect(pool.connect).not.toHaveBeenCalled();
  });

  it("does not demote the last ADMIN", async () => {
    pool.query.mockImplementation(async (sql) => {
      const statement = String(sql).replace(/\s+/g, " ");
      if (statement.includes("FROM users WHERE id = $1")) return { rowCount: 1, rows: [currentUser] };
      if (statement.includes("SELECT id, role FROM users")) return { rowCount: 1, rows: [{ id: 1, role: "ADMIN" }] };
      if (statement.includes("SELECT id FROM users WHERE role = 'ADMIN'")) return { rowCount: 1, rows: [{ id: 1 }] };
      return { rowCount: 1, rows: [] };
    });
    const response = await authorized(request(app).patch("/api/users/1/role"), "ADMIN").send({ role: "VIEWER" });
    expect(response.status).toBe(409);
    expect(response.body.message).toBe("The last ADMIN cannot be demoted");
  });
});
