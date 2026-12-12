-- StockFlow: support bounded lookup of sessions eligible for cleanup

CREATE INDEX idx_auth_sessions_effective_expires_at
    ON auth_sessions (LEAST(expires_at, absolute_expires_at))
    WHERE revoked_at IS NULL;

CREATE INDEX idx_auth_sessions_revoked_at
    ON auth_sessions (revoked_at)
    WHERE revoked_at IS NOT NULL;

INSERT INTO schema_migrations (version, description)
VALUES (
    '005',
    'Add indexes for authentication session cleanup eligibility'
);
