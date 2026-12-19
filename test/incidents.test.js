import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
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
let override;
const incident = { id: 10, title: "Payment outage", severity: "HIGH", status: "OPEN", event_id: null, created_by: 1, created_at: new Date("2026-01-01T00:00:00Z"), responded_at: null, resolved_at: null };
const token = () => jwt.sign({ id: 1 }, "test-secret");
const incidentHash = ({ title, severity, event_id = null }) => crypto.createHash("sha256").update(JSON.stringify({ title, severity, event_id })).digest("hex");
const authenticated = (builder, role = "ADMIN") => {
  currentUser = { id: 1, name: "Actor", email: "actor@example.com", role };
  return builder.set("Authorization", `Bearer ${token()}`);
};

function installMock() {
  pool.query.mockImplementation(async (sql, values = []) => {
    const statement = String(sql).replace(/\s+/g, " ");
    if (override) return override(statement, values);
    if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
    if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
    if (statement.includes("SELECT id FROM operational_events")) return { rowCount: 1, rows: [{ id: values[0] }] };
    if (statement.includes("INSERT INTO incidents")) return { rowCount: 1, rows: [incident] };
    if (statement.includes("FROM incidents WHERE id")) return { rowCount: 1, rows: [incident] };
    if (statement.includes("SELECT ia.*")) return { rowCount: 0, rows: [] };
    if (statement.includes("SELECT it.*")) return { rowCount: 0, rows: [] };
    if (statement.includes("SELECT id, status FROM incidents")) return { rowCount: 1, rows: [incident] };
    if (statement.includes("UPDATE incidents")) return { rowCount: 1, rows: [{ ...incident, status: values[0], resolved_at: values[0] === "RESOLVED" ? "now" : null }] };
    if (statement.includes("SELECT id FROM incidents")) return { rowCount: 1, rows: [{ id: 10 }] };
    if (statement.includes("SELECT id, role FROM users")) return { rowCount: 1, rows: [{ id: values[0], role: "RESPONDER" }] };
    if (statement.includes("SELECT id FROM incident_assignments")) return { rowCount: 0, rows: [] };
    if (statement.includes("INSERT INTO incident_assignments")) return { rowCount: 1, rows: [{ id: 3, incident_id: 10, user_id: values[1] }] };
    if (statement.includes("FROM incidents")) return { rowCount: 1, rows: [incident] };
    return { rowCount: 1, rows: [] };
  });
}

beforeEach(() => {
  currentUser = null;
  override = null;
  pool.query.mockReset();
  pool.connect.mockClear();
  installMock();
});

describe("incident endpoints", () => {
  it("creates an incident, timeline entry, and audit row in one transaction", async () => {
    const response = await authenticated(request(app).post("/api/incidents")).send({ title: "Payment outage", severity: "high", event_id: 3 });
    expect(response.status).toBe(201);
    expect(response.body.status).toBe("OPEN");
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("'CREATED'"))).toBe(true);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(true);
    expect(pool.query.mock.calls.some(([sql]) => sql === "COMMIT")).toBe(true);
  });

  it("keeps no-key incident creation unchanged", async () => {
    const response = await authenticated(request(app).post("/api/incidents")).send({ title: "Payment outage", severity: "high" });
    expect(response.status).toBe(201);
    const insert = pool.query.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO incidents"))[0];
    expect(insert).not.toContain("idempotency_key");
  });

  it("creates a keyed incident with its idempotency data", async () => {
    const response = await authenticated(request(app).post("/api/incidents"))
      .set("Idempotency-Key", "incident-key-1")
      .send({ title: "Payment outage", severity: "high", event_id: 3 });
    expect(response.status).toBe(201);
    const insert = pool.query.mock.calls.find(([sql]) => String(sql).includes("INSERT INTO incidents"));
    expect(insert[0]).toContain("ON CONFLICT");
    expect(insert[1]).toContain("incident-key-1");
  });

  it("returns the existing incident for an identical key replay without timeline or audit writes", async () => {
    const existing = { ...incident, idempotency_key: "incident-key-1", request_hash: incidentHash({ title: "Payment outage", severity: "HIGH" }) };
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("INSERT INTO incidents")) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT * FROM incidents WHERE created_by")) return { rowCount: 1, rows: [existing] };
      return { rowCount: 1, rows: [] };
    };
    const response = await authenticated(request(app).post("/api/incidents"))
      .set("Idempotency-Key", "incident-key-1")
      .send({ title: "Payment outage", severity: "high" });
    expect(response.status).toBe(200);
    expect(response.body.id).toBe(10);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("incident_timeline"))).toBe(false);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(false);
  });

  it("returns 409 when the same key has a different normalized request", async () => {
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("INSERT INTO incidents")) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT * FROM incidents WHERE created_by")) return { rowCount: 1, rows: [{ ...incident, request_hash: "different" }] };
      return { rowCount: 1, rows: [] };
    };
    const response = await authenticated(request(app).post("/api/incidents"))
      .set("Idempotency-Key", "incident-key-1")
      .send({ title: "Payment outage", severity: "high" });
    expect(response.status).toBe(409);
  });

  it("rejects invalid idempotency keys", async () => {
    const blank = await authenticated(request(app).post("/api/incidents")).set("Idempotency-Key", " ").send({ title: "Payment outage", severity: "HIGH" });
    const long = await authenticated(request(app).post("/api/incidents")).set("Idempotency-Key", "x".repeat(256)).send({ title: "Payment outage", severity: "HIGH" });
    expect(blank.status).toBe(400);
    expect(long.status).toBe(400);
  });

  it.each([["same", 200], ["different", 409]])("handles a 23505 race with %s request data", async (kind, expectedStatus) => {
    const uniqueError = Object.assign(new Error("duplicate"), { code: "23505" });
    const existing = { ...incident, request_hash: kind === "same" ? incidentHash({ title: "Payment outage", severity: "HIGH" }) : "different" };
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("INSERT INTO incidents")) throw uniqueError;
      if (statement.includes("SELECT * FROM incidents WHERE created_by")) return { rowCount: 1, rows: [existing] };
      return { rowCount: 1, rows: [] };
    };
    const response = await authenticated(request(app).post("/api/incidents"))
      .set("Idempotency-Key", "incident-race-key")
      .send({ title: "Payment outage", severity: "high" });
    expect(response.status).toBe(expectedStatus);
    expect(pool.query.mock.calls.some(([sql]) => sql === "ROLLBACK")).toBe(true);
  });

  it.each(["ADMIN", "RESPONDER", "VIEWER"])("allows %s to list and read incidents", async (role) => {
    const list = await authenticated(request(app).get("/api/incidents?status=OPEN&severity=HIGH&limit=10&offset=0"), role);
    const detail = await authenticated(request(app).get("/api/incidents/10"), role);
    expect(list.status).toBe(200);
    expect(list.body[0].sla).toBeDefined();
    expect(detail.status).toBe(200);
    expect(detail.body.incident.id).toBe(10);
    expect(detail.body.incident.sla).toBeDefined();
  });

  it("changes status through the existing helper and sets resolved_at only for RESOLVED", async () => {
    override = async (statement, values) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT id, status FROM incidents")) return { rowCount: 1, rows: [{ ...incident, status: "INVESTIGATING" }] };
      if (statement.includes("UPDATE incidents")) return { rowCount: 1, rows: [{ ...incident, status: values[0], resolved_at: "now" }] };
      return { rowCount: 1, rows: [] };
    };
    const response = await authenticated(request(app).patch("/api/incidents/10/status")).send({ status: "RESOLVED" });
    expect(response.status).toBe(200);
    expect(response.body.resolved_at).toBe("now");
    const statusUpdate = pool.query.mock.calls.find(([sql]) => String(sql).includes("UPDATE incidents"))[0];
    expect(statusUpdate).toContain("resolved_at");
    expect(statusUpdate).toContain("responded_at = CASE");
    expect(statusUpdate).toContain("$1::text = 'INVESTIGATING'");
  });

  it("does not set resolved_at for a non-RESOLVED transition", async () => {
    override = async (statement, values) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT id, status FROM incidents")) return { rowCount: 1, rows: [incident] };
      if (statement.includes("UPDATE incidents")) return { rowCount: 1, rows: [{ ...incident, status: values[0], resolved_at: null }] };
      return { rowCount: 1, rows: [] };
    };
    const response = await authenticated(request(app).patch("/api/incidents/10/status")).send({ status: "INVESTIGATING" });
    expect(response.status).toBe(200);
    expect(response.body.resolved_at).toBeNull();
  });

  it("assigns an eligible user and writes timeline plus audit", async () => {
    const response = await authenticated(request(app).post("/api/incidents/10/assignments")).send({ user_id: 2 });
    expect(response.status).toBe(201);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("'ASSIGNED'"))).toBe(true);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(true);
  });

  it("adds a note with timeline and audit rows", async () => {
    const response = await authenticated(request(app).post("/api/incidents/10/notes")).send({ note: "Investigating payment logs" });
    expect(response.status).toBe(201);
    expect(pool.query.mock.calls.some(([sql]) => String(sql).includes("'NOTE'"))).toBe(true);
  });

  it("returns validation errors for malformed input and filters", async () => {
    expect((await authenticated(request(app).post("/api/incidents")).send({ title: 7, severity: "HIGH" })).status).toBe(400);
    expect((await authenticated(request(app).get("/api/incidents?status=INVALID"))).status).toBe(400);
    expect((await authenticated(request(app).get("/api/incidents/nope"))).status).toBe(400);
    expect((await authenticated(request(app).post("/api/incidents/10/notes")).send({ note: "" })).status).toBe(400);
  });

  it("returns 404 for missing incident/event", async () => {
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT id FROM operational_events") || statement.includes("FROM incidents WHERE id")) return { rowCount: 0, rows: [] };
      return { rowCount: 1, rows: [] };
    };
    expect((await authenticated(request(app).post("/api/incidents")).send({ title: "Incident", severity: "LOW", event_id: 99 })).status).toBe(404);
    expect((await authenticated(request(app).get("/api/incidents/99"))).status).toBe(404);
  });

  it("returns 409 for an invalid transition and duplicate assignment", async () => {
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT id, status FROM incidents")) return { rowCount: 1, rows: [incident] };
      if (statement.includes("SELECT id FROM incidents")) return { rowCount: 1, rows: [{ id: 10 }] };
      if (statement.includes("SELECT id, role FROM users")) return { rowCount: 1, rows: [{ id: 2, role: "RESPONDER" }] };
      if (statement.includes("SELECT id FROM incident_assignments")) return { rowCount: 1, rows: [{ id: 1 }] };
      return { rowCount: 1, rows: [] };
    };
    const status = await authenticated(request(app).patch("/api/incidents/10/status")).send({ status: "RESOLVED" });
    const assignment = await authenticated(request(app).post("/api/incidents/10/assignments")).send({ user_id: 2 });
    expect(status.status).toBe(409);
    expect(status.body.error.message).toContain("Allowed next statuses: INVESTIGATING");
    expect(assignment.status).toBe(409);
  });

  it("returns 400 for an unknown status and ineligible assignee", async () => {
    expect((await authenticated(request(app).patch("/api/incidents/10/status")).send({ status: "CLOSED" })).status).toBe(400);
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("SELECT id FROM incidents")) return { rowCount: 1, rows: [{ id: 10 }] };
      if (statement.includes("SELECT id, role FROM users")) return { rowCount: 1, rows: [{ id: 2, role: "VIEWER" }] };
      return { rowCount: 1, rows: [] };
    };
    expect((await authenticated(request(app).post("/api/incidents/10/assignments")).send({ user_id: 2 })).status).toBe(400);
  });

  it("blocks VIEWER from every incident write and rejects unauthenticated access", async () => {
    expect((await authenticated(request(app).post("/api/incidents"), "VIEWER").send({ title: "Incident", severity: "LOW" })).status).toBe(403);
    expect((await authenticated(request(app).patch("/api/incidents/10/status"), "VIEWER").send({ status: "INVESTIGATING" })).status).toBe(403);
    expect((await authenticated(request(app).post("/api/incidents/10/assignments"), "VIEWER").send({ user_id: 2 })).status).toBe(403);
    expect((await authenticated(request(app).post("/api/incidents/10/notes"), "VIEWER").send({ note: "Note" })).status).toBe(403);
    expect((await request(app).get("/api/incidents")).status).toBe(401);
  });

  it("rolls back when creation fails after the incident insert", async () => {
    override = async (statement) => {
      if (statement.includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
      if (["BEGIN", "COMMIT", "ROLLBACK"].includes(statement)) return { rowCount: 0, rows: [] };
      if (statement.includes("INSERT INTO incidents")) return { rowCount: 1, rows: [incident] };
      if (statement.includes("incident_timeline")) throw new Error("timeline failed");
      return { rowCount: 1, rows: [] };
    };
    const response = await authenticated(request(app).post("/api/incidents")).send({ title: "Incident", severity: "LOW" });
    expect(response.status).toBe(500);
    expect(pool.query.mock.calls.some(([sql]) => sql === "ROLLBACK")).toBe(true);
  });
});
