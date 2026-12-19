import { describe, expect, it } from "vitest";
import { calculateRiskScore, requiresOpenAlert } from "../server/utils/riskScore.js";

describe("calculateRiskScore", () => {
  it.each([
    ["LOW", 20], ["MEDIUM", 50], ["HIGH", 80], ["CRITICAL", 100], ["UNKNOWN", 10],
  ])("scores %s severity as %i", (severity, expected) => {
    expect(calculateRiskScore({ severity })).toBe(expected);
  });

  it("applies each case-insensitive keyword rule", () => {
    expect(calculateRiskScore({ severity: "low", title: "DATABASE delay" })).toBe(30);
    expect(calculateRiskScore({ severity: "low", title: "UNAUTHORIZED access" })).toBe(35);
    expect(calculateRiskScore({ severity: "low", source: "PAYMENT gateway" })).toBe(30);
  });

  it("caps combined adjustments at 100", () => {
    expect(calculateRiskScore({ severity: "HIGH", title: "database unauthorized", source: "payment" })).toBe(100);
  });

  it("uses the 69/70 alert threshold boundary", () => {
    expect(requiresOpenAlert(69)).toBe(false);
    expect(requiresOpenAlert(70)).toBe(true);
  });
});
