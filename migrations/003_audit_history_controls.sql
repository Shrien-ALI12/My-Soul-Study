CREATE TABLE IF NOT EXISTS audit_history_state (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  cleared_before timestamptz NOT NULL DEFAULT '1970-01-01T00:00:00Z',
  generation bigint NOT NULL DEFAULT 0,
  cleared_by text,
  deleted_count bigint NOT NULL DEFAULT 0
);
INSERT INTO audit_history_state(singleton) VALUES(true) ON CONFLICT DO NOTHING;

CREATE INDEX IF NOT EXISTS audit_chat_exchange ON audit_logs (actor_role, (details->>'exchangeId')) WHERE event_type='chat';
CREATE INDEX IF NOT EXISTS audit_fragment_report ON audit_logs (actor_role, (details->>'reportId')) WHERE details ? 'reportId';

CREATE OR REPLACE FUNCTION deny_audit_mutation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='DELETE' AND current_setting('study.audit_clear', true)='on' THEN RETURN OLD; END IF;
  RAISE EXCEPTION 'Audit records are append-only';
END;
$$;

-- The application exposes this operation only to a signed administrator after
-- explicit confirmation. Individual row editing/deletion remains prohibited.
CREATE OR REPLACE FUNCTION clear_study_audit(actor text)
RETURNS TABLE(deleted_count bigint, cleared_before timestamptz, generation bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public AS $$
DECLARE boundary timestamptz; cutoff bigint; removed bigint; next_generation bigint;
BEGIN
  IF actor NOT IN ('tarek','shery') THEN RAISE EXCEPTION 'Invalid audit administrator'; END IF;
  PERFORM 1 FROM public.audit_history_state WHERE singleton=true FOR UPDATE;
  SELECT COALESCE(MAX(sequence),0) INTO cutoff FROM public.audit_logs;
  boundary := clock_timestamp();
  UPDATE public.audit_history_state AS state SET cleared_before=boundary,
    generation=state.generation+1, cleared_by=actor WHERE singleton=true
    RETURNING state.generation INTO next_generation;
  PERFORM set_config('study.audit_clear','on',true);
  DELETE FROM public.audit_logs WHERE sequence <= cutoff;
  GET DIAGNOSTICS removed = ROW_COUNT;
  PERFORM set_config('study.audit_clear','off',true);
  UPDATE public.audit_history_state SET deleted_count=removed WHERE singleton=true;
  RETURN QUERY SELECT removed,boundary,next_generation;
END;
$$;
REVOKE ALL ON FUNCTION clear_study_audit(text) FROM PUBLIC;
