CREATE TABLE IF NOT EXISTS audit_clear_receipts (
  request_id uuid PRIMARY KEY,
  deleted_count bigint NOT NULL,
  cleared_before timestamptz NOT NULL,
  generation bigint NOT NULL
);
