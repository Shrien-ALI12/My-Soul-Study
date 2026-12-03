CREATE TABLE IF NOT EXISTS direct_messages (
  id uuid PRIMARY KEY,
  sequence bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  sender_role text NOT NULL CHECK (sender_role IN ('shery','tarek')),
  body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  email_status text NOT NULL CHECK (email_status IN ('not_needed','pending','sending','sent','failed')),
  email_attempt_at timestamptz,
  email_message_id text
);
CREATE INDEX IF NOT EXISTS direct_messages_unread ON direct_messages(sender_role, sequence) WHERE read_at IS NULL;
