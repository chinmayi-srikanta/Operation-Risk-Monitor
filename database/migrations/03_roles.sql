-- Stop rather than guessing how to map unsupported existing role values.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM users
    WHERE role IS NULL OR role NOT IN ('ANALYST', 'ADMIN', 'RESPONDER', 'VIEWER')
  ) THEN
    RAISE EXCEPTION 'users.role contains NULL or unsupported values; correct them before applying 03_roles.sql';
  END IF;
END $$;

-- ANALYST is the only legacy role with an explicit replacement.
UPDATE users SET role = 'VIEWER' WHERE role = 'ANALYST';

ALTER TABLE users ALTER COLUMN role SET DEFAULT 'VIEWER';
ALTER TABLE users ALTER COLUMN role SET NOT NULL;
ALTER TABLE users
  ADD CONSTRAINT users_role_check
  CHECK (role IN ('ADMIN', 'RESPONDER', 'VIEWER'));
