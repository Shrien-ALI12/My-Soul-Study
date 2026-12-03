import { api, parseBody, urlFor, fail } from '../server/http.js';
import { requireVisitor, permit } from '../server/auth.js';
import { getPool, transaction } from '../server/database.js';
import { appendAudit, EVENT_TYPES, getAuditHistoryState, redact } from '../server/audit.js';

const fields = `a.sequence::text, a.event_id AS id, a.actor_role AS actor, a.actor_session AS session_id,
  a.event_type AS type,a.action,a.occurred_at,a.recorded_at,a.source,octet_length(a.details::text) AS detail_bytes`;
const summary = `jsonb_strip_nulls(jsonb_build_object(
  'phase',a.details->'phase','exchangeId',a.details->'exchangeId','reportId',a.details->'reportId',
  'label',left(a.details->>'label',220),'section',a.details->'section','action',a.details->'action',
  'doctorName',COALESCE(a.details->'doctorName',a.details->'doctor'),
  'lectureTitle',a.details->'lectureTitle','document',a.details->'document',
  'title',left(COALESCE(a.details->>'title',a.details->'note'->>'title',a.details->'summary'->>'title',a.details->'file'->>'title',a.details->>'examTitle',a.details->>'name',a.details->>'subject'),200),
  'file',CASE WHEN jsonb_typeof(a.details->'file')='string' THEN a.details->'file' END,
  'questionPreview',left(COALESCE(a.details->>'question',a.details->>'questionPreview'),200),
  'responsePreview',left(COALESCE(a.details->>'response',a.details->>'responseSnippet',a.details->>'responsePreview'),240),
  'hasResponse',a.details ? 'response' OR a.details ? 'responseSnippet',
  'selected',left(a.details->>'selected',160),'earned',a.details->'earned','cost',a.details->'cost',
  'checked',a.details->'checked','mode',a.details->'mode','percent',a.details->'percent',
  'open',a.details->'open','showAnswer',a.details->'showAnswer','reason',left(a.details->>'reason',200),
  'front',left(a.details->>'front',160),'message',left(a.details->>'message',200)
)) AS details`;

function validSequence(value) { return /^\d{1,19}$/.test(value || '') && BigInt(value) <= 9223372036854775807n; }
async function fullRecord(row) {
  if (!row?.details?.reportId || typeof row.details.content !== 'string') return row;
  const parts = await getPool().query(`SELECT details FROM audit_logs WHERE actor_role=$1 AND event_type=$2 AND details->>'reportId'=$3`, [row.actor, row.type, row.details.reportId]);
  const sorted = new Map(parts.rows.map(part => [Number(part.details.part), part.details.content]));
  const expected = Number(row.details.parts);
  if (expected > 0 && expected <= 1000 && sorted.size === expected && Array.from({ length: expected }, (_, index) => sorted.has(index + 1)).every(Boolean)) {
    try { return { ...row, details: redact(JSON.parse(Array.from({ length: expected }, (_, index) => sorted.get(index + 1)).join(''))), fragmentCount: expected }; } catch {}
  }
  return { ...row, incomplete: true };
}

export default api(async (req, res) => {
  const visitor = requireVisitor(req, req.method === 'GET');
  if (req.method === 'GET') {
    const params = urlFor(req).searchParams;
    const ids = params.has('id') ? [params.get('id')] : params.has('ids') ? params.get('ids').split(',') : null;
    if (ids) {
      if (!ids.length || ids.length > 100 || ids.some(id => !validSequence(id))) fail('معرّف السجل غير صالح.');
      const result = await getPool().query(`SELECT ${fields},a.details,a.request_context FROM audit_logs a WHERE a.sequence=ANY($1::bigint[]) ORDER BY a.sequence DESC`, [ids]);
      if (params.has('id') && !result.rowCount) fail('السجل اتشال أو لم يعد موجوداً. حدّث القائمة.', 404);
      const records = await Promise.all(result.rows.map(fullRecord));
      return res.status(200).json(params.has('id') ? { event: records[0] } : { events: records });
    }
    const limit = Math.max(1, Math.min(100, Math.floor(Number(params.get('limit'))) || 40));
    const cursor = params.get('cursor');
    if (cursor && !validSequence(cursor)) fail('مؤشر الصفحة غير صالح.');
    const type = params.get('type') || null, actor = params.get('actor') || null;
    const search = (params.get('search') || '').slice(0, 120);
    const from = params.get('from') || null, to = params.get('to') || null;
    if ((from && !Number.isFinite(Date.parse(from))) || (to && !Number.isFinite(Date.parse(to)))) fail('تاريخ غير صالح.');
    const result = await getPool().query(`SELECT ${fields},${params.get('summary') === '1' ? summary : 'a.details,a.request_context'} FROM audit_logs a
      WHERE ($1::bigint IS NULL OR a.sequence < $1) AND ($2::text IS NULL OR a.event_type=$2 OR ($2='chat' AND a.event_type='legacy_chat'))
      AND ($3::text IS NULL OR a.actor_role=$3) AND ($4='' OR a.action ILIKE '%'||$4||'%' OR a.details::text ILIKE '%'||$4||'%'
        OR (a.details ? 'reportId' AND EXISTS (SELECT 1 FROM audit_logs part WHERE part.actor_role=a.actor_role
          AND part.details->>'reportId'=a.details->>'reportId' AND part.details::text ILIKE '%'||$4||'%')))
      AND ($5::timestamptz IS NULL OR a.recorded_at >= $5) AND ($6::timestamptz IS NULL OR a.recorded_at <= $6)
      AND NOT (a.event_type='chat' AND a.details->>'phase'='question' AND a.details->>'exchangeId' IS NOT NULL
        AND EXISTS (SELECT 1 FROM audit_logs reply WHERE reply.event_type='chat' AND reply.actor_role=a.actor_role
          AND reply.details->>'exchangeId'=a.details->>'exchangeId' AND reply.details->>'phase'='response'))
      AND (NOT (a.details ? 'reportId') OR a.sequence=(SELECT MAX(part.sequence) FROM audit_logs part
        WHERE part.actor_role=a.actor_role AND part.details->>'reportId'=a.details->>'reportId'))
      ORDER BY a.sequence DESC LIMIT $7`, [cursor || null, type, actor, search, from, to, limit + 1]);
    const rows = result.rows.slice(0, limit);
    return res.status(200).json({ events: rows, nextCursor: result.rows.length > limit ? rows.at(-1).sequence : null, history: await getAuditHistoryState(getPool()) });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  const body = parseBody(req, 1000000);
  if (body.action === 'clear') {
    requireVisitor(req, true);
    if (body.confirm !== 'clear-all-audit-logs') fail('أكد مسح سجل النشاط كله أولاً.');
    if (!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(body.requestId || '')) fail('طلب المسح غير صالح. افتح نافذة التأكيد مرة أخرى.');
    if (!permit('clear-audit:' + visitor.id, 4)) fail('انتظر قبل مسح السجل مرة أخرى.', 429);
    const result = await transaction(async db => {
      await db.query('SELECT singleton FROM audit_history_state WHERE singleton=true FOR UPDATE');
      const previous = await db.query('SELECT deleted_count::text,cleared_before,generation::text FROM audit_clear_receipts WHERE request_id=$1', [body.requestId]);
      if (previous.rowCount) return previous.rows[0];
      const cleared = (await db.query('SELECT deleted_count::text,cleared_before,generation::text FROM clear_study_audit($1)', [visitor.role])).rows[0];
      await db.query('INSERT INTO audit_clear_receipts(request_id,deleted_count,cleared_before,generation) VALUES($1,$2,$3,$4)', [body.requestId, cleared.deleted_count, cleared.cleared_before, cleared.generation]);
      return cleared;
    });
    return res.status(200).json({ success: true, ...result });
  }
  if (!permit('audit:' + visitor.id, 90)) fail('انتظر قبل الدفعة التالية.', 429);
  const { events } = body;
  if (!Array.isArray(events) || !events.length || events.length > 30) fail('أحداث غير صالحة.');
  for (const event of events) {
    if (!event || !EVENT_TYPES.has(event.type) || !/^[\w-]{1,100}$/.test(event.id || '') || !Number.isFinite(event.at) || !event.details || typeof event.details !== 'object') fail('بنية الحدث غير صالحة.');
    if (event.actorRole && event.actorRole !== visitor.role) fail('الأحداث تخص مستخدماً آخر؛ محفوظة لحين دخوله.', 409);
    if (Number.isNaN(new Date(event.at).getTime())) fail('تاريخ الحدث غير صالح.');
  }
  await transaction(async db => {
    for (const event of events) await appendAudit(db, req, visitor, { ...event, action: String(event.details.action || event.type).slice(0, 160), source: event.type.startsWith('legacy_') ? 'migration' : 'client' });
  });
  return res.status(200).json({ success: true, stored: true, accepted: events.map(event => event.id), history: await getAuditHistoryState(getPool()) });
});
