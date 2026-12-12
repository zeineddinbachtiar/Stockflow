-- StockFlow: enforce an absolute lifetime for authentication sessions

ALTER TABLE auth_sessions
    ADD COLUMN absolute_expires_at TIMESTAMPTZ;

UPDATE auth_sessions
SET absolute_expires_at = created_at + INTERVAL '90 days';

UPDATE auth_sessions
SET expires_at = LEAST(expires_at, absolute_expires_at);

ALTER TABLE auth_sessions
    ALTER COLUMN absolute_expires_at SET NOT NULL;

INSERT INTO schema_migrations (version, description)
VALUES (
    '004',
    'Add absolute expiration to authentication sessions'
);
