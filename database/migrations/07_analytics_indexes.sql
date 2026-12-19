CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON incidents (created_at);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents (status);
CREATE INDEX IF NOT EXISTS idx_incidents_event_id ON incidents (event_id);
CREATE INDEX IF NOT EXISTS idx_events_created_at ON operational_events (created_at);
CREATE INDEX IF NOT EXISTS idx_events_source ON operational_events (source);