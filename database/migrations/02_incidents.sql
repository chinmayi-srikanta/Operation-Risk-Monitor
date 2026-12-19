-- Normalize only case variants that are already valid severity values.
UPDATE operational_events
SET severity = UPPER(severity)
WHERE UPPER(severity) IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
  AND severity IS DISTINCT FROM UPPER(severity);

ALTER TABLE operational_events
  ADD CONSTRAINT operational_events_severity_check
  CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'));

CREATE TABLE services (
  id SERIAL PRIMARY KEY,
  name VARCHAR NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE operational_events
  ADD COLUMN service_id INTEGER REFERENCES services(id) ON DELETE SET NULL;

-- Replace the original CASCADE relationship so alerts prevent event deletion.
DO $$
DECLARE
  existing_constraint_name TEXT;
BEGIN
  SELECT constraint_definition.conname
  INTO existing_constraint_name
  FROM pg_constraint AS constraint_definition
  JOIN pg_class AS relation
    ON relation.oid = constraint_definition.conrelid
  JOIN pg_namespace AS relation_namespace
    ON relation_namespace.oid = relation.relnamespace
  JOIN pg_attribute AS attribute
    ON attribute.attrelid = relation.oid
    AND attribute.attnum = ANY(constraint_definition.conkey)
  WHERE constraint_definition.contype = 'f'
    AND relation_namespace.nspname = current_schema()
    AND relation.relname = 'alerts'
    AND attribute.attname = 'event_id'
  LIMIT 1;

  IF existing_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE alerts DROP CONSTRAINT %I', existing_constraint_name);
  END IF;
END $$;

ALTER TABLE alerts
  ADD CONSTRAINT alerts_event_id_fkey
  FOREIGN KEY (event_id) REFERENCES operational_events(id) ON DELETE RESTRICT;

CREATE TABLE incidents (
  id SERIAL PRIMARY KEY,
  event_id INTEGER REFERENCES operational_events(id) ON DELETE SET NULL,
  service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
  title VARCHAR NOT NULL,
  severity VARCHAR NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status VARCHAR NOT NULL DEFAULT 'OPEN'
    CHECK (status IN ('OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED')),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP
);

CREATE TABLE incident_assignments (
  id SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE RESTRICT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE incident_timeline (
  id SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON DELETE RESTRICT,
  actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE post_incident_reviews (
  id SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL UNIQUE REFERENCES incidents(id) ON DELETE RESTRICT,
  summary TEXT,
  root_cause TEXT,
  lessons TEXT,
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_operational_events_created_by ON operational_events (created_by);
CREATE INDEX idx_operational_events_service_id ON operational_events (service_id);
CREATE INDEX idx_alerts_event_id ON alerts (event_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX idx_incidents_event_id ON incidents (event_id);
CREATE INDEX idx_incidents_service_id ON incidents (service_id);
CREATE INDEX idx_incidents_created_by ON incidents (created_by);
CREATE INDEX idx_incidents_status ON incidents (status);
CREATE INDEX idx_incident_assignments_incident_id ON incident_assignments (incident_id);
CREATE INDEX idx_incident_assignments_user_id ON incident_assignments (user_id);
CREATE INDEX idx_incident_assignments_assigned_by ON incident_assignments (assigned_by);
CREATE INDEX idx_incident_timeline_incident_id ON incident_timeline (incident_id);
CREATE INDEX idx_incident_timeline_actor_id ON incident_timeline (actor_id);
CREATE INDEX idx_post_incident_reviews_created_by ON post_incident_reviews (created_by);
