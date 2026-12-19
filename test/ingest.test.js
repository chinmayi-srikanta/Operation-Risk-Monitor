import crypto from "node:crypto";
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

const body = { title: "Database latency", description: "Slow queries", severity: "high", source: "payments" };
const user = { id: 1, name: "Current User", email: "current@example.com", role: "ADMIN" };
const event = { id: 10, ...body, severity: "HIGH", risk_score: 100 };
const hashFor = (value) => crypto.createHash("sha256").update(JSON.stringify({
  title: value.title, description: value.description ?? null, severity: value.severity.trim().toUpperCase(), source: value.source,
})).digest("hex");
const auth = (requestBuilder, role = "ADMIN") => requestBuilder.set("Authorization", `Bearer ${jwt.sign({ id: 1 }, "test-secret")}`);

function installMock({ insert = { rowCount: 1, rows: [event] }, existing = null, alertError = null } = {}) {
  pool.query.mockImplementation(async (sql) => {
    const statement = String(sql).replace(/\s+/g, " ");
    if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [user] };
    if (statement === "BEGIN" || statement === "COMMIT" || statement === "ROLLBACK") return { rowCount: 0, rows: [] };
    if (statement.includes("INSERT INTO operational_events")) {
      if (insert instanceof Error) throw insert;
      return insert;
    }
    if (statement.includes("SELECT * FROM operational_events WHERE created_by")) return { rowCount: existing ? 1 : 0, rows: existing ? [existing] : [] };
    if (statement.includes("SELECT id FROM alerts")) return { rowCount: 0, rows: [] };
    if (statement.includes("INSERT INTO alerts")) {
      if (alertError) throw alertError;
      return { rowCount: 1, rows: [{ id: 20, event_id: 10, status: "OPEN" }] };
    }
    return { rowCount: 1, rows: [] };
  });
}

beforeEach(() => {
  pool.query.mockReset();
  pool.connect.mockClear();
  installMock();
});

describe("idempotent event ingestion", () => {
  it("creates an event, alert, and audit row on the first call", async () => {
    const response = await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "ingest-key-1").send(body);
    expect(response.status).toBe(201);
    expect(response.body.event).toEqual(event);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO alerts"))).toBe(true);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(true);
  });

  it("returns the original event for an identical replay without alert or audit writes", async () => {
    installMock({ insert: { rowCount: 0, rows: [] }, existing: { ...event, request_hash: hashFor(body) } });
    const response = await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "ingest-key-1").send(body);
    expect(response.status).toBe(200);
    expect(response.body.event.id).toBe(10);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO alerts"))).toBe(false);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(false);
  });

  it("returns 409 when a reused key has a different request hash", async () => {
    installMock({ insert: { rowCount: 0, rows: [] }, existing: { ...event, request_hash: "different" } });
    const response = await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "ingest-key-1").send(body);
    expect(response.status).toBe(409);
  });

  it("returns 400 for a missing key and invalid severity", async () => {
    expect((await auth(request(app).post("/api/ingest/events")).send(body)).status).toBe(400);
    expect((await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "key").send({ ...body, severity: "urgent" })).status).toBe(400);
  });

  it("returns 403 for VIEWER and 401 with no token", async () => {
    const viewer = { ...user, role: "VIEWER" };
    pool.query.mockImplementation(async (sql) => String(sql).includes("SELECT id, name") ? { rowCount: 1, rows: [viewer] } : { rowCount: 0, rows: [] });
    expect((await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "key").send(body)).status).toBe(403);
    expect((await request(app).post("/api/ingest/events").set("Idempotency-Key", "key").send(body)).status).toBe(401);
  });

  it("loads the existing event after an insert conflict", async () => {
    const uniqueError = Object.assign(new Error("duplicate"), { code: "23505" });
    installMock({ insert: uniqueError, existing: { ...event, request_hash: hashFor(body) } });
    const response = await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "conflicting-key").send(body);
    expect(response.status).toBe(200);
    expect(pool.query.mock.calls.some(([sql]) => sql === "ROLLBACK")).toBe(true);
  });

  it("rolls back an alert failure and retries as a first attempt", async () => {
    installMock({ alertError: new Error("alert insert failed") });
    const first = await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "retry-key").send(body);
    expect(first.status).toBe(500);
    expect(pool.query.mock.calls.some(([sql]) => sql === "ROLLBACK")).toBe(true);

    installMock();
    const retry = await auth(request(app).post("/api/ingest/events")).set("Idempotency-Key", "retry-key").send(body);
    expect(retry.status).toBe(201);
  });
});
