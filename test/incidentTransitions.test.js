import { describe, expect, it, vi } from "vitest";
import { ALLOWED_TRANSITIONS, assertIncidentTransition, canTransitionIncidentStatus } from "../server/utils/incidentTransitions.js";

vi.mock("../server/config/db.js", () => {
  const query = vi.fn();
  return { default: { connect: vi.fn(async () => ({ query, release: vi.fn() })) } };
});

import pool from "../server/config/db.js";
import { changeIncidentStatus } from "../server/services/incidentStatusService.js";

describe("incident state machine", () => {
  it("accepts every owner-confirmed transition", () => {
    for (const [from, destinations] of Object.entries(ALLOWED_TRANSITIONS)) {
      for (const to of destinations) {
        expect(canTransitionIncidentStatus(from, to)).toBe(true);
        expect(() => assertIncidentTransition(from, to)).not.toThrow();
      }
    }
  });

  it("rejects same-status, unknown, and forbidden transitions", () => {
    for (const [from, destinations] of Object.entries(ALLOWED_TRANSITIONS)) {
      expect(() => assertIncidentTransition(from, from)).toThrow();
      for (const to of Object.keys(ALLOWED_TRANSITIONS)) {
        if (!destinations.includes(to) && to !== from) expect(() => assertIncidentTransition(from, to)).toThrow();
      }
    }
    expect(() => assertIncidentTransition("UNKNOWN", "OPEN")).toThrow();
    expect(() => assertIncidentTransition("OPEN", "UNKNOWN")).toThrow();
  });
});

describe("changeIncidentStatus", () => {
  it("updates status and writes its timeline row in one transaction", async () => {
    const client = await pool.connect();
    client.query.mockImplementation(async (sql) => {
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") return { rows: [] };
      if (String(sql).includes("SELECT id, status")) return { rowCount: 1, rows: [{ id: 4, status: "OPEN" }] };
      if (String(sql).includes("UPDATE incidents")) return { rowCount: 1, rows: [{ id: 4, status: "INVESTIGATING" }] };
      return { rowCount: 1, rows: [] };
    });

    const result = await changeIncidentStatus({ incidentId: 4, actorId: 9, nextStatus: "INVESTIGATING" });
    expect(result.status).toBe("INVESTIGATING");
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO incident_timeline"))).toBe(true);
    expect(client.query.mock.calls.findIndex(([sql]) => sql === "BEGIN")).toBeLessThan(client.query.mock.calls.findIndex(([sql]) => String(sql).includes("UPDATE incidents")));
    expect(client.query.mock.calls.findIndex(([sql]) => sql === "COMMIT")).toBeGreaterThan(client.query.mock.calls.findIndex(([sql]) => String(sql).includes("INSERT INTO incident_timeline")));
  });
});
