const BASE_SCORES = Object.freeze({ LOW: 20, MEDIUM: 50, HIGH: 80, CRITICAL: 100 });

export function calculateRiskScore({ severity, title = "", source = "" }) {
  let score = BASE_SCORES[String(severity).toUpperCase()] ?? 10;
  const normalizedTitle = String(title).toLowerCase();
  const normalizedSource = String(source).toLowerCase();

  if (normalizedTitle.includes("database")) score += 10;
  if (normalizedTitle.includes("unauthorized")) score += 15;
  if (normalizedSource.includes("payment")) score += 10;

  return Math.min(score, 100);
}

export function requiresOpenAlert(score) {
  return score >= 70;
}
