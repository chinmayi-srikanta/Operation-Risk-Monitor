const ALLOWED_TRANSITIONS = Object.freeze({
  OPEN: ["INVESTIGATING"],
  INVESTIGATING: ["MITIGATED", "RESOLVED"],
  MITIGATED: ["INVESTIGATING", "RESOLVED"],
  RESOLVED: [],
});

export function canTransitionIncidentStatus(fromStatus, toStatus) {
  return ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export function assertIncidentTransition(fromStatus, toStatus) {
  if (!canTransitionIncidentStatus(fromStatus, toStatus)) {
    const allowedNextStatuses = ALLOWED_TRANSITIONS[fromStatus] ?? [];
    const error = new Error(`Cannot transition incident from ${fromStatus} to ${toStatus}. Allowed next statuses: ${allowedNextStatuses.join(", ") || "none"}`);
    error.status = 409;
    error.publicCode = "INVALID_INCIDENT_TRANSITION";
    error.allowedNextStatuses = allowedNextStatuses;
    throw error;
  }
}

export { ALLOWED_TRANSITIONS };
