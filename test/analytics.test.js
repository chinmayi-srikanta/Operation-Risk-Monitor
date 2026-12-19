import { beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
});

vi.mock("../server/config/db.js", () => ({ default: { query: vi.fn() } }));

import jwt from "jsonwebtoken";
import request from "supertest";
import app from "../server/server.js";
import pool from "../server/config/db.js";

let currentUser;
let analyticsRows;
const rows = [{ label: "mocked", total: 2 }];
const token = () => jwt.sign({ id: 1 }, "test-secret");
const authenticated = (builder, role = "ADMIN") => {
  currentUser = { id: 1, name: "Reader", email: "reader@example.com", role };
  return builder.set("Authorization", `Bearer ${token()}`);
};

beforeEach(() => {
  currentUser = null;
  analyticsRows = rows;
  pool.query.mockReset();
  pool.query.mockImplementation(async (sql) => {
    if (String(sql).includes("SELECT id, name, email, role FROM users")) return { rowCount: 1, rows: [currentUser] };
    return { rowCount: analyticsRows.length, rows: analyticsRows };
  });
});

describe("analytics endpoints", () => {
  it.each([
    ["/api/analytics/incident-trend"],
    ["/api/analytics/recurring-risks"],
    ["/api/analytics/resolution-times"],
    ["/api/analytics/source-exposure"],
  ])("returns rows and default days for %s", async (url) => {
    const response = await authenticated(request(app).get(url));
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ days: 30, data: rows });
    expect(pool.query.mock.calls[1][1]).toEqual([30]);
  });

  it("allows a VIEWER to read analytics with a numeric days value", async () => {
    const response = await authenticated(request(app).get("/api/analytics/incident-trend?days=14"), "VIEWER");
    expect(response.status).toBe(200);
    expect(response.body.days).toBe(14);
    expect(pool.query.mock.calls[1][1]).toEqual([14]);
  });

  it.each(["0", "366", "abc"])('rejects invalid days "%s"', async (days) => {
    const response = await authenticated(request(app).get(`/api/analytics/incident-trend?days=${days}`));
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 401 with no token", async () => {
    expect((await request(app).get("/api/analytics/incident-trend")).status).toBe(401);
  });

  it("aggregates SLA breaches using calculateSla", async () => {
    analyticsRows = [
      { id: 1, title: "Old high", severity: "HIGH", status: "OPEN", created_at: new Date("2000-01-01T00:00:00Z"), responded_at: null, resolved_at: null },
      { id: 2, title: "Old low", severity: "LOW", status: "RESOLVED", created_at: new Date("2000-01-01T00:00:00Z"), responded_at: null, resolved_at: null },
    ];
    const response = await authenticated(request(app).get("/api/analytics/sla?days=90"));
    expect(response.status).toBe(200);
    expect(response.body.days).toBe(90);
    expect(response.body.total).toBe(2);
    expect(response.body.breached).toBe(2);
    expect(response.body.bySeverity.HIGH).toEqual({ total: 1, breached: 1 });
    expect(response.body.bySeverity.LOW).toEqual({ total: 1, breached: 1 });
    expect(response.body.recentBreaches).toHaveLength(2);
    expect(response.body.recentBreaches[0]).toMatchObject({ id: 1, title: "Old high", responseBreached: true });
    expect(pool.query.mock.calls[1][1]).toEqual([90]);
  });
});
