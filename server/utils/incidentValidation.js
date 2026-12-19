import { ALLOWED_TRANSITIONS } from "./incidentTransitions.js";

export const INCIDENT_SEVERITIES = new Set(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
export const INCIDENT_STATUSES = new Set(Object.keys(ALLOWED_TRANSITIONS));

export function parsePositiveId(value, field = "id") {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isSafeInteger(number) || number <= 0) return { error: `${field} must be a positive integer` };
  return { value: number };
}

export function validateIncidentInput({ title, severity, event_id }) {
  if (typeof title !== "string" || !title.trim()) return { error: "Title must be a non-empty string" };
  if (typeof severity !== "string" || !INCIDENT_SEVERITIES.has(severity.trim().toUpperCase())) {
    return { error: "Severity must be LOW, MEDIUM, HIGH, or CRITICAL" };
  }
  if (event_id === undefined || event_id === null) {
    return { value: { title: title.trim(), severity: severity.trim().toUpperCase(), eventId: null } };
  }
  const eventId = parsePositiveId(event_id, "event_id");
  if (eventId.error) return eventId;
  return { value: { title: title.trim(), severity: severity.trim().toUpperCase(), eventId: eventId.value } };
}
