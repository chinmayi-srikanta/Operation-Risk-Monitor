import { describe, it, expect } from "vitest";
import { calculateSla } from "../server/utils/sla.js";

const BASE = Date.UTC(2026, 0, 1, 0, 0, 0);
const at = (minutes) => new Date(BASE + minutes * 60000);
const created = at(0);

describe("calculateSla", () => {
  it("is pending for a new CRITICAL incident within its deadlines", () => {
    const sla = calculateSla({ severity: "CRITICAL", createdAt: created }, at(10));
    expect(sla.response.status).toBe("PENDING");
    expect(sla.resolution.status).toBe("PENDING");
    expect(sla.breached).toBe(false);
  });

  it("breaches response when nobody responds within 15 minutes (CRITICAL)", () => {
    const sla = calculateSla({ severity: "CRITICAL", createdAt: created }, at(16));
    expect(sla.response.status).toBe("BREACHED");
    expect(sla.breached).toBe(true);
  });

  it("counts a response exactly at the deadline as met", () => {
    const sla = calculateSla(
      { severity: "CRITICAL", createdAt: created, respondedAt: at(15) },
      at(20)
    );
    expect(sla.response.status).toBe("MET");
  });

  it("counts a late response as breached", () => {
    const sla = calculateSla(
      { severity: "CRITICAL", createdAt: created, respondedAt: at(20) },
      at(30)
    );
    expect(sla.response.status).toBe("BREACHED");
    expect(sla.breached).toBe(true);
  });

  it("marks resolution met when resolved in time", () => {
    const sla = calculateSla(
      { severity: "CRITICAL", createdAt: created, respondedAt: at(5), resolvedAt: at(200) },
      at(500)
    );
    expect(sla.resolution.status).toBe("MET");
    expect(sla.breached).toBe(false);
  });

  it("marks resolution breached when resolved late", () => {
    const sla = calculateSla(
      { severity: "CRITICAL", createdAt: created, respondedAt: at(5), resolvedAt: at(300) },
      at(500)
    );
    expect(sla.resolution.status).toBe("BREACHED");
    expect(sla.breached).toBe(true);
  });

  it("is breached overall if resolved on time but responded late", () => {
    const sla = calculateSla(
      { severity: "CRITICAL", createdAt: created, respondedAt: at(20), resolvedAt: at(100) },
      at(500)
    );
    expect(sla.response.status).toBe("BREACHED");
    expect(sla.resolution.status).toBe("MET");
    expect(sla.breached).toBe(true);
  });

  it("uses the confirmed deadlines for every severity", () => {
    const due = (severity) => {
      const sla = calculateSla({ severity, createdAt: created }, at(0));
      return [
        (sla.response.dueAt.getTime() - BASE) / 60000,
        (sla.resolution.dueAt.getTime() - BASE) / 60000,
      ];
    };
    expect(due("CRITICAL")).toEqual([15, 240]);
    expect(due("HIGH")).toEqual([30, 480]);
    expect(due("MEDIUM")).toEqual([240, 1440]);
    expect(due("LOW")).toEqual([1440, 4320]);
  });

  it("accepts lowercase severity and ISO date strings", () => {
    const sla = calculateSla(
      { severity: "high", createdAt: created.toISOString() },
      at(10)
    );
    expect(sla.response.status).toBe("PENDING");
  });

  it("returns null for an unknown severity", () => {
    expect(calculateSla({ severity: "URGENT", createdAt: created }, at(1))).toBeNull();
  });

  it("throws for an invalid or missing createdAt", () => {
    expect(() => calculateSla({ severity: "HIGH", createdAt: "nope" })).toThrow(TypeError);
    expect(() => calculateSla({ severity: "HIGH" })).toThrow(TypeError);
  });
});