const VALID_SEVERITIES = new Set(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);

export function validateEventInput({ title, description, severity, source }) {
  if (typeof title !== "string" || !title.trim()) {
    return { error: "Title must be a non-empty string" };
  }

  if (typeof source !== "string" || !source.trim()) {
    return { error: "Source must be a non-empty string" };
  }

  if (typeof severity !== "string" || !VALID_SEVERITIES.has(severity.trim().toUpperCase())) {
    return { error: "Severity must be LOW, MEDIUM, HIGH, or CRITICAL" };
  }

  return {
    value: {
      title,
      description,
      severity: severity.trim().toUpperCase(),
      source,
    },
  };
}
