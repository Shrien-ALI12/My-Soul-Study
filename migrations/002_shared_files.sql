CREATE TABLE IF NOT EXISTS study_files (
  id uuid PRIMARY KEY,
  object_key text UNIQUE NOT NULL,
  actor_session text NOT NULL,
  file_name text NOT NULL,
  content_type text NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 26214400),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
