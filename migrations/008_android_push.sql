CREATE TABLE IF NOT EXISTS push_devices (
  installation_id uuid PRIMARY KEY,
  actor_role text NOT NULL CHECK (actor_role IN ('tarek','shery')),
  token text NOT NULL UNIQUE CHECK (length(token) BETWEEN 20 AND 4096),
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS push_devices_recipient ON push_devices(actor_role) WHERE enabled;
CREATE TABLE IF NOT EXISTS push_events (
  id text PRIMARY KEY,
  recipient_role text NOT NULL CHECK (recipient_role IN ('tarek','shery')),
  title text NOT NULL,
  body text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('messages','announcement','voices','rewards')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS push_deliveries (
  event_id text NOT NULL REFERENCES push_events(id) ON DELETE CASCADE,
  installation_id uuid NOT NULL REFERENCES push_devices(installation_id) ON DELETE CASCADE,
  attempts integer NOT NULL DEFAULT 0,
  lease_until timestamptz,
  sent_at timestamptz,
  PRIMARY KEY(event_id, installation_id)
);
CREATE INDEX IF NOT EXISTS push_deliveries_pending ON push_deliveries(lease_until) WHERE sent_at IS NULL;
