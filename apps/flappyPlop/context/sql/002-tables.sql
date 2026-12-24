BEGIN;
CREATE TABLE flappy_plop.players (
  id uuid PRIMARY KEY,
  core_user_id bigint NOT NULL UNIQUE REFERENCES core.users(id),
  credential_hash char(64) NOT NULL UNIQUE CHECK (credential_hash ~ '^[a-f0-9]{64}$'),
  alias varchar(20) NOT NULL CHECK (alias ~ '^[a-zA-Z0-9_.-]{3,20}$'),
  profile jsonb NOT NULL CHECK (jsonb_typeof(profile) = 'object'),
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX flappy_players_alias_unique ON flappy_plop.players (LOWER(alias));
CREATE INDEX flappy_players_rating ON flappy_plop.players (((profile->>'rating')::int) DESC);
CREATE TABLE flappy_plop.sessions (
  token_hash char(64) PRIMARY KEY CHECK (token_hash ~ '^[a-f0-9]{64}$'),
  player_id uuid NOT NULL REFERENCES flappy_plop.players(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX flappy_sessions_player ON flappy_plop.sessions (player_id, expires_at);
CREATE TABLE flappy_plop.birds (
  id varchar(24) PRIMARY KEY,
  configuration jsonb NOT NULL CHECK (jsonb_typeof(configuration) = 'object')
);
CREATE TABLE flappy_plop.scenarios (
  id varchar(24) PRIMARY KEY,
  configuration jsonb NOT NULL CHECK (jsonb_typeof(configuration) = 'object')
);
CREATE TABLE flappy_plop.matches (
  id uuid PRIMARY KEY,
  scenario_id varchar(24) NOT NULL REFERENCES flappy_plop.scenarios(id),
  seed bigint NOT NULL,
  started_at timestamptz NOT NULL,
  ended_at timestamptz NOT NULL,
  duration_ms integer NOT NULL CHECK (duration_ms = 60000),
  winner_id uuid REFERENCES flappy_plop.players(id) ON DELETE SET NULL,
  termination_reason varchar(12) NOT NULL CHECK (termination_reason IN ('time', 'forfeit')),
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object')
);
CREATE INDEX flappy_matches_period ON flappy_plop.matches (ended_at DESC, scenario_id);
CREATE TABLE flappy_plop.match_players (
  id bigserial PRIMARY KEY,
  match_id uuid NOT NULL REFERENCES flappy_plop.matches(id) ON DELETE CASCADE,
  player_id uuid REFERENCES flappy_plop.players(id) ON DELETE SET NULL,
  bird_id varchar(24) NOT NULL REFERENCES flappy_plop.birds(id),
  score integer NOT NULL CHECK (score >= 0),
  shots integer NOT NULL CHECK (shots >= score),
  food_consumed integer NOT NULL CHECK (food_consumed >= 0),
  best_combo integer NOT NULL CHECK (best_combo >= 0),
  rating_before integer NOT NULL CHECK (rating_before >= 0),
  rating_after integer NOT NULL CHECK (rating_after >= 0),
  result varchar(4) NOT NULL CHECK (result IN ('win', 'loss', 'draw')),
  bird_stats jsonb NOT NULL,
  UNIQUE (match_id, player_id)
);
CREATE INDEX flappy_match_players_best ON flappy_plop.match_players (score DESC, match_id);
CREATE INDEX flappy_match_players_history ON flappy_plop.match_players (player_id, bird_id, match_id);
CREATE TABLE flappy_plop.reward_events (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES flappy_plop.players(id) ON DELETE CASCADE,
  bird_id varchar(24) NOT NULL REFERENCES flappy_plop.birds(id),
  stat_type varchar(24) NOT NULL CHECK (stat_type IN ('flap', 'speed', 'stability', 'glide', 'digestion', 'capacity', 'maneuver', 'windResistance')),
  status varchar(12) NOT NULL CHECK (status IN ('pending', 'completed')),
  provider_event_id varchar(256) UNIQUE,
  created_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX flappy_rewards_player ON flappy_plop.reward_events (player_id, created_at DESC);
COMMIT;
