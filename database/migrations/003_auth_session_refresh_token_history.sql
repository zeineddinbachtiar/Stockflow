-- StockFlow: retain hashes of consumed authentication refresh tokens

CREATE TABLE auth_session_refresh_token_history (
    session_id          UUID NOT NULL
                            REFERENCES auth_sessions (id)
                            ON DELETE CASCADE,
    refresh_token_hash  CHAR(64) NOT NULL UNIQUE,
    consumed_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_auth_session_refresh_token_history_session_id
    ON auth_session_refresh_token_history (session_id);

INSERT INTO schema_migrations (version, description)
VALUES (
    '003',
    'Track consumed authentication refresh token hashes for replay detection'
);
