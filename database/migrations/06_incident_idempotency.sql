ALTER TABLE incidents
  ADD COLUMN idempotency_key VARCHAR(255),
  ADD COLUMN request_hash CHAR(64),
  ADD CONSTRAINT incidents_created_by_idempotency_key_key
    UNIQUE (created_by, idempotency_key);