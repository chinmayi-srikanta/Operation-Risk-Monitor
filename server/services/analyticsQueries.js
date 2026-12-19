// Step 9: analytics queries. All take one parameter: $1 = number of days.
// These were tested by hand in pgAdmin. Do not change the SQL without re-testing it.

export const INCIDENT_TREND = `
SELECT to_char(d, 'YYYY-MM-DD') AS day, COALESCE(c.n, 0)::int AS incidents
FROM generate_series(
       date_trunc('day', LOCALTIMESTAMP - make_interval(days => $1::int - 1)),
       date_trunc('day', LOCALTIMESTAMP),
       interval '1 day') AS d
LEFT JOIN (SELECT date_trunc('day', created_at) AS day, COUNT(*) AS n
           FROM incidents GROUP BY 1) c ON c.day = d
ORDER BY d`;

export const RECURRING_RISKS = `
SELECT MAX(title) AS title, MAX(source) AS source, COUNT(*)::int AS occurrences,
       MAX(risk_score)::int AS max_risk, MAX(created_at) AS last_seen
FROM operational_events
WHERE created_at >= LOCALTIMESTAMP - make_interval(days => $1::int)
GROUP BY lower(title), lower(source)
HAVING COUNT(*) >= 2
ORDER BY occurrences DESC, max_risk DESC
LIMIT 10`;

export const SLA_INCIDENTS = `
SELECT id, title, severity, status, created_at, responded_at, resolved_at
FROM incidents
WHERE created_at >= LOCALTIMESTAMP - make_interval(days => $1::int)
ORDER BY created_at DESC
LIMIT 1000`;

export const RESOLUTION_TIMES = `
SELECT severity,
  COUNT(*) FILTER (WHERE responded_at IS NOT NULL)::int AS responded_count,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (responded_at - created_at))::float8)
    FILTER (WHERE responded_at IS NOT NULL) AS median_response_seconds,
  COUNT(*) FILTER (WHERE resolved_at IS NOT NULL)::int AS resolved_count,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (resolved_at - created_at))::float8)
    FILTER (WHERE resolved_at IS NOT NULL) AS median_resolution_seconds,
  percentile_cont(0.9) WITHIN GROUP (ORDER BY EXTRACT(EPOCH FROM (resolved_at - created_at))::float8)
    FILTER (WHERE resolved_at IS NOT NULL) AS p90_resolution_seconds
FROM incidents
WHERE created_at >= LOCALTIMESTAMP - make_interval(days => $1::int)
GROUP BY severity
ORDER BY severity`;

export const SOURCE_EXPOSURE = `
WITH ev AS (
  SELECT e.id, COALESCE(e.source, 'unknown') AS source, e.risk_score,
         EXISTS (SELECT 1 FROM incidents i WHERE i.event_id = e.id) AS has_incident
  FROM operational_events e
  WHERE e.created_at >= LOCALTIMESTAMP - make_interval(days => $1::int)
)
SELECT source, COUNT(*)::int AS events, ROUND(AVG(risk_score))::int AS avg_risk,
       MAX(risk_score)::int AS max_risk,
       COUNT(*) FILTER (WHERE has_incident)::int AS events_with_incident
FROM ev
GROUP BY source
ORDER BY max_risk DESC, events DESC
LIMIT 10`;