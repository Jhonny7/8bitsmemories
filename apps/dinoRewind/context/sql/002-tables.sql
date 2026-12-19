CREATE TABLE IF NOT EXISTS dino_rewind.players (
    id UUID PRIMARY KEY,
    alias VARCHAR(20) NOT NULL,
    token_hash CHAR(64) NOT NULL,
    progress JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT players_alias_format CHECK (alias ~ '^[A-Za-z0-9_.-]{3,20}$'),
    CONSTRAINT players_token_hash_format CHECK (token_hash ~ '^[a-f0-9]{64}$'),
    CONSTRAINT players_progress_object CHECK (jsonb_typeof(progress) = 'object')
);
