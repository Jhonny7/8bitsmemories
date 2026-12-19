CREATE UNIQUE INDEX IF NOT EXISTS players_alias_lower_unique
    ON dino_rewind.players (LOWER(alias));

CREATE UNIQUE INDEX IF NOT EXISTS players_token_hash_unique
    ON dino_rewind.players (token_hash);
