ALTER TABLE flappy_plop.matches DROP CONSTRAINT IF EXISTS matches_duration_ms_check;
ALTER TABLE flappy_plop.matches ADD CONSTRAINT matches_duration_ms_check CHECK (duration_ms = 60000);
