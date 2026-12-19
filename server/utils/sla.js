// SLA targets in minutes, by incident severity.
export const SLA_TARGETS_MINUTES = {
  CRITICAL: { response: 15, resolution: 240 },
  HIGH: { response: 30, resolution: 480 },
  MEDIUM: { response: 240, resolution: 1440 },
  LOW: { response: 1440, resolution: 4320 },
};

function toDate(value, name) {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`${name} is not a valid date`);
  }
  return date;
}

// MET = done on or before the deadline. BREACHED = done late, or not done and past
// the deadline. PENDING = not done yet and still within the deadline.
function evaluate(dueAt, doneAt, now) {
  if (doneAt) return doneAt <= dueAt ? "MET" : "BREACHED";
  return now > dueAt ? "BREACHED" : "PENDING";
}

export function calculateSla(
  { severity, createdAt, respondedAt, resolvedAt },
  now = new Date()
) {
  const key = typeof severity === "string" ? severity.toUpperCase() : "";
  const targets = SLA_TARGETS_MINUTES[key];
  if (!targets) return null;

  const created = toDate(createdAt, "createdAt");
  if (!created) throw new TypeError("createdAt is required");
  const responded = toDate(respondedAt, "respondedAt");
  const resolved = toDate(resolvedAt, "resolvedAt");
  const current = toDate(now, "now");

  const responseDueAt = new Date(created.getTime() + targets.response * 60000);
  const resolutionDueAt = new Date(created.getTime() + targets.resolution * 60000);

  const response = {
    dueAt: responseDueAt,
    status: evaluate(responseDueAt, responded, current),
  };
  const resolution = {
    dueAt: resolutionDueAt,
    status: evaluate(resolutionDueAt, resolved, current),
  };

  return {
    response,
    resolution,
    breached: response.status === "BREACHED" || resolution.status === "BREACHED",
  };
}