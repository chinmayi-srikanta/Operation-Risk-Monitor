ALTER TABLE incidents ADD COLUMN responded_at TIMESTAMP;

-- Back-fill existing incidents from the timeline (first move to INVESTIGATING).
UPDATE incidents i
SET responded_at = t.first_at
FROM (
  SELECT incident_id, MIN(created_at) AS first_at
  FROM incident_timeline
  WHERE action = 'STATUS_CHANGED' AND details LIKE '% -> INVESTIGATING'
  GROUP BY incident_id
) t
WHERE t.incident_id = i.id AND i.responded_at IS NULL;