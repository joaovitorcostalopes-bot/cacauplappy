CREATE TABLE IF NOT EXISTS leaderboard_scores (
  id SERIAL PRIMARY KEY,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0 AND score <= 9999),
  churus INTEGER NOT NULL DEFAULT 0 CHECK (churus >= 0 AND churus <= 9999),
  skin TEXT NOT NULL DEFAULT 'ilustrada',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
  ON leaderboard_scores (score DESC, churus DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_leaderboard_player_lower
  ON leaderboard_scores (LOWER(player_name), score DESC, churus DESC, created_at ASC);
