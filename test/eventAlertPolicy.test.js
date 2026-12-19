import { describe, expect, it, vi } from "vitest";
import { ensureOpenAlert } from "../server/services/eventAlertService.js";

function clientWithOpenAlert(result) {
  return { query: vi.fn(async (sql) => {
    if (String(sql).includes("SELECT id FROM alerts")) return result;
    if (String(sql).includes("INSERT INTO alerts")) return { rowCount: 1, rows: [{ id: 5, event_id: 1, status: "OPEN" }] };
    return { rowCount: 1, rows: [] };
  }) };
}

describe("event update alert policy", () => {
  it("creates an OPEN alert and audit log when score is >=70 and no alert exists", async () => {
    const client = clientWithOpenAlert({ rowCount: 0, rows: [] });
    const alert = await ensureOpenAlert(client, { id: 1, risk_score: 70 }, 9);
    expect(alert.status).toBe("OPEN");
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(true);
  });

  it("leaves an existing OPEN alert unchanged when score stays >=70", async () => {
    const client = clientWithOpenAlert({ rowCount: 1, rows: [{ id: 5 }] });
    await ensureOpenAlert(client, { id: 1, risk_score: 80 }, 9);
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO alerts"))).toBe(false);
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes("UPDATE alerts"))).toBe(false);
  });

  it("leaves an existing OPEN alert unchanged when score falls below 70", async () => {
    const client = clientWithOpenAlert({ rowCount: 1, rows: [{ id: 5 }] });
    await ensureOpenAlert(client, { id: 1, risk_score: 69 }, 9);
    expect(client.query).not.toHaveBeenCalled();
  });

  it("creates a new OPEN alert when score is >=70 and only resolved alerts exist", async () => {
    const client = clientWithOpenAlert({ rowCount: 0, rows: [] });
    await ensureOpenAlert(client, { id: 1, risk_score: 80 }, 9);
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO alerts"))).toBe(true);
    expect(client.query.mock.calls.some(([sql]) => String(sql).includes("INSERT INTO audit_logs"))).toBe(true);
  });
});
