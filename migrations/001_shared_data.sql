CREATE TABLE IF NOT EXISTS study_documents (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  tombstones jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS study_imports (
  import_id text NOT NULL,
  document_key text NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (import_id, document_key)
);
CREATE TABLE IF NOT EXISTS voice_notes (
  id text PRIMARY KEY,
  metadata jsonb NOT NULL,
  object_key text,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE TABLE IF NOT EXISTS study_uploads (
  id uuid PRIMARY KEY,
  note_id text UNIQUE NOT NULL,
  actor_session text NOT NULL,
  object_key text UNIQUE NOT NULL,
  content_type text NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 26214400),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_logs (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_id text NOT NULL,
  actor_role text NOT NULL CHECK (actor_role IN ('tarek', 'shery')),
  actor_session text NOT NULL,
  event_type text NOT NULL,
  action text NOT NULL,
  occurred_at timestamptz NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL CHECK (source IN ('client', 'server', 'migration')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  request_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (actor_role, event_id)
);
CREATE INDEX IF NOT EXISTS audit_logs_actor_sequence ON audit_logs (actor_role, sequence DESC);
CREATE INDEX IF NOT EXISTS audit_logs_type_sequence ON audit_logs (event_type, sequence DESC);
CREATE INDEX IF NOT EXISTS audit_logs_recorded_at ON audit_logs (recorded_at DESC);
CREATE OR REPLACE FUNCTION deny_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Audit records are append-only'; END;
$$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'audit_logs_immutable') THEN
    CREATE TRIGGER audit_logs_immutable BEFORE UPDATE OR DELETE ON audit_logs FOR EACH ROW EXECUTE FUNCTION deny_audit_mutation();
  END IF;
END $$;

