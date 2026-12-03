import { randomUUID } from 'node:crypto';
import { requestContext } from './auth.js';

export const EVENT_TYPES = new Set(['login', 'admin_login', 'session_start', 'session_pause', 'session_resume', 'session_end', 'action', 'file_view', 'chat', 'exam_answer', 'exam_completed', 'essay_answer', 'note', 'points', 'test', 'legacy_session', 'legacy_chat']);
const sensitive = /token|password|secret|api.?key|pin|nickname|authorization|cookie|credential/i;
export function redact(value, key = '', depth = 0) {
  if (sensitive.test(key)) return '[محجوب]';
  if (depth > 16) return '[بيانات متداخلة]';
  if (typeof value === 'string') {
    if (/^(data:|blob:)/i.test(value)) return '[ملف محلي]';
    if (/^https?:/i.test(value)) { try { const url = new URL(value); return url.origin + url.pathname; } catch { return '[رابط]'; } }
    return value;
  }
  if (Array.isArray(value)) return value.map(item => redact(item, '', depth + 1));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, redact(item, name, depth + 1)]));
  return value;
}

export function describeChanges(before, after) {
  const changes = [];
  let total = 0;
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const short = value => typeof value === 'string' ? value.slice(0, 300) : Array.isArray(value) ? { count: value.length } : value;
  const record = (path, operation, old, next) => {
    total++;
    if (changes.length >= 100) return;
    if (sensitive.test(path.split('/').at(-1))) { changes.push({ path, operation, redacted: true }); return; }
    const item = next || old;
    changes.push({ path, operation, ...(item && typeof item === 'object' ? { id: item.id, title: short(item.title || item.question || item.front),
      fields: [...new Set([...Object.keys(old || {}), ...Object.keys(next || {})])].filter(key => !equal(old?.[key], next?.[key])) } : { before: short(old), after: short(next) }) });
  };
  const walk = (old, next, path = '$', depth = 0) => {
    if (equal(old, next)) return;
    if (depth > 12) { record(path, 'changed', old, next); return; }
    if (Array.isArray(next) && (old === undefined || Array.isArray(old)) && [...(old || []), ...next].every(item => item && typeof item === 'object' && item.id !== undefined)) {
      const previous = new Map((old || []).map(item => [item.id, item])), following = new Map(next.map(item => [item.id, item]));
      for (const [id, item] of previous) if (!following.has(id)) record(`${path}/${id}`, 'removed', item);
      for (const [id, item] of following) {
        if (!previous.has(id)) record(`${path}/${id}`, 'added', undefined, item);
        else walk(previous.get(id), item, `${path}/${id}`, depth + 1);
      }
    } else if (old && next && typeof old === 'object' && typeof next === 'object' && !Array.isArray(old) && !Array.isArray(next)) {
      for (const key of new Set([...Object.keys(old), ...Object.keys(next)])) walk(old[key], next[key], `${path}/${key}`, depth + 1);
    } else record(path, old === undefined ? 'added' : next === undefined ? 'removed' : 'changed', old, next);
  };
  walk(before, after);
  return { total, changes, truncated: total > changes.length };
}
export async function appendAudit(db, req, visitor, { id = randomUUID(), type = 'action', action = type, details = {}, at = Date.now(), source = 'server' }) {
  // Old local archives must not reappear after an administrator clears history.
  if (source === 'migration' || details.action === 'legacy_import') {
    const original = details.timestamp ?? details.openTimestamp;
    const originalAt = typeof original === 'number' ? original : Date.parse(original);
    at = Number.isFinite(originalAt) ? originalAt : 0;
  }
  return db.query(`WITH state AS MATERIALIZED (
      SELECT cleared_before,generation FROM audit_history_state WHERE singleton=true FOR SHARE
    ) INSERT INTO audit_logs (event_id, actor_role, actor_session, event_type, action, occurred_at, source, details, request_context)
    SELECT $1,$2,$3,$4,$5,$6::timestamptz,$7,$8::jsonb,$9::jsonb FROM state
    WHERE $7='server' OR state.generation=0 OR $6::timestamptz > state.cleared_before
    ON CONFLICT (actor_role,event_id) DO NOTHING RETURNING sequence::text`,
  [id, visitor.role, visitor.id, type, action, new Date(at), source, JSON.stringify(redact(details)), JSON.stringify(requestContext(req))]);
}

export async function getAuditHistoryState(db) {
  return (await db.query('SELECT generation::text,cleared_before,cleared_by,deleted_count::text FROM audit_history_state WHERE singleton=true')).rows[0];
}

