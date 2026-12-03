import { api, parseBody, urlFor, fail } from '../server/http.js';
import { requireVisitor, permit } from '../server/auth.js';
import { getPool, transaction } from '../server/database.js';
import { appendAudit, EVENT_TYPES } from '../server/audit.js';

export default api(async (req, res) => {
  const visitor = requireVisitor(req, req.method === 'GET');
  if (req.method === 'GET') {
    const params = urlFor(req).searchParams;
    const limit = Math.max(1, Math.min(100, Number(params.get('limit')) || 40));
    const cursor = params.get('cursor');
    if (cursor && !/^\d{1,19}$/.test(cursor)) fail('مؤشر الصفحة غير صالح.');
    const type = params.get('type') || null, actor = params.get('actor') || null;
    const search = (params.get('search') || '').slice(0, 120);
    const from = params.get('from') || null, to = params.get('to') || null;
    if ((from && !Number.isFinite(Date.parse(from))) || (to && !Number.isFinite(Date.parse(to)))) fail('تاريخ غير صالح.');
    const result = await getPool().query(`SELECT sequence::text, event_id AS id, actor_role AS actor, actor_session AS session_id, event_type AS type,
      action, occurred_at, recorded_at, source, details, request_context FROM audit_logs
      WHERE ($1::bigint IS NULL OR sequence < $1) AND ($2::text IS NULL OR event_type = $2)
      AND ($3::text IS NULL OR actor_role = $3) AND ($4 = '' OR action ILIKE '%' || $4 || '%' OR details::text ILIKE '%' || $4 || '%')
      AND ($5::timestamptz IS NULL OR recorded_at >= $5) AND ($6::timestamptz IS NULL OR recorded_at <= $6)
      ORDER BY sequence DESC LIMIT $7`, [cursor || null, type, actor, search, from, to, limit + 1]);
    const rows = result.rows.slice(0, limit);
    return res.status(200).json({ events: rows, nextCursor: result.rows.length > limit ? rows.at(-1).sequence : null });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  if (!permit('audit:' + visitor.id, 90)) fail('انتظر قبل الدفعة التالية.', 429);
  const { events } = parseBody(req, 120000);
  if (!Array.isArray(events) || !events.length || events.length > 30) fail('أحداث غير صالحة.');
  for (const event of events) {
    if (!event || !EVENT_TYPES.has(event.type) || !/^[\w-]{1,100}$/.test(event.id || '') || !Number.isFinite(event.at) || !event.details || typeof event.details !== 'object') fail('بنية الحدث غير صالحة.');
    if (event.actorRole && event.actorRole !== visitor.role) fail('الأحداث تخص مستخدماً آخر؛ محفوظة لحين دخوله.', 409);
    if (Number.isNaN(new Date(event.at).getTime())) fail('تاريخ الحدث غير صالح.');
  }
  await transaction(async db => {
    for (const event of events) await appendAudit(db, req, visitor, { ...event, action: String(event.details.action || event.type).slice(0, 160), source: event.type.startsWith('legacy_') ? 'migration' : 'client' });
  });
  return res.status(200).json({ success: true, stored: true, accepted: events.map(event => event.id) });
});
