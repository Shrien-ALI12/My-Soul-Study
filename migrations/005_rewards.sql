CREATE TABLE IF NOT EXISTS reward_earnings (
  id uuid PRIMARY KEY,
  points integer NOT NULL CHECK (points > 0),
  remaining integer NOT NULL CHECK (remaining >= 0 AND remaining <= points),
  source text NOT NULL,
  context jsonb NOT NULL DEFAULT '{}'::jsonb,
  cycle_at bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reward_earnings_cycle ON reward_earnings(cycle_at, created_at);
CREATE TABLE IF NOT EXISTS reward_claims (
  id uuid PRIMARY KEY,
  reward_id text UNIQUE NOT NULL,
  receipt jsonb NOT NULL,
  email_status text NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending','sending','sent','failed')),
  email_attempt_at timestamptz,
  email_message_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
