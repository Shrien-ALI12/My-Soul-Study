import { api, parseBody, urlFor, fail } from '../server/http.js';
import { requireVisitor, permit } from '../server/auth.js';
import { getPool, transaction } from '../server/database.js';
import { appendAudit } from '../server/audit.js';
import { saveDirectMessage, deliverDirectMessageEmail, messageFields } from '../server/directMessages.js';
import { directMessageEmailConfigured } from '../server/directMessageEmail.js';
import { dispatchPush } from '../server/push.js';

const sequence = value => /^\d{1,19}$/.test(value || '') && BigInt(value) <= 9223372036854775807n;
export default api(async (req, res) => {
  const visitor = requireVisitor(req);
  const db = getPool();
  if (req.method === 'GET') {
    const params = urlFor(req).searchParams, before = params.get('before'), after = params.get('after');
    if (before && !sequence(before)) fail('مؤشر الرسائل غير صالح.');
    if ((after && !sequence(after)) || (after && before)) fail('مؤشر الرسائل غير صالح.');
    const unread = (await db.query('SELECT count(*)::int AS count FROM direct_messages WHERE sender_role<>$1 AND read_at IS NULL', [visitor.role])).rows[0].count;
    const base = { unread, emailConfigured: directMessageEmailConfigured(), role: visitor.role };
    if (params.get('summary') === '1') return res.status(200).json(base);
    const messages = await db.query(`SELECT ${messageFields} FROM direct_messages
      WHERE ($1::bigint IS NULL OR sequence<$1) AND ($2::bigint IS NULL OR sequence>$2)
      ORDER BY direct_messages.sequence ${after ? 'ASC' : 'DESC'} LIMIT 41`, [before || null, after || null]);
    const rows = messages.rows.slice(0, 40);
    if (!after) rows.reverse();
    const states = (await db.query('SELECT id,read_at,email_status FROM direct_messages WHERE sender_role=$1 ORDER BY sequence DESC LIMIT 40', [visitor.role])).rows;
    return res.status(200).json({ ...base, messages: rows, states, hasMore: messages.rows.length > 40,
      ...(!after ? { before: messages.rows.length > 40 ? rows[0]?.sequence : null } : {}) });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  const body = parseBody(req, 25000);
  if (body.action === 'read') {
    if (!sequence(String(body.through || ''))) fail('مؤشر الرسائل غير صالح.');
    const count = await transaction(async client => {
      const updated = await client.query('UPDATE direct_messages SET read_at=now() WHERE sender_role<>$1 AND read_at IS NULL AND sequence<=$2 RETURNING id', [visitor.role, body.through]);
      if (updated.rowCount) await appendAudit(client, req, visitor, { type: 'direct_message', action: 'direct_messages_read', details: { count: updated.rowCount, through: body.through } });
      return updated.rowCount;
    });
    return res.status(200).json({ success: true, count });
  }
  if (!['send', 'retry-email'].includes(body.action)) fail('طلب غير معروف.');
  if (!permit('direct-messages:' + visitor.id, 20)) fail('رسائل كتير في وقت قصير؛ استنى دقيقة وحاول تاني.', 429);
  if (body.action === 'retry-email') {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id || '')) fail('معرّف الرسالة غير صالح.');
    const existing = (await db.query('SELECT sender_role FROM direct_messages WHERE id=$1', [body.id])).rows[0];
    if (!existing) fail('الرسالة غير موجودة.', 404);
  } else await saveDirectMessage(req, visitor, body);
  dispatchPush();
  const message = await deliverDirectMessageEmail(body.id, req, visitor);
  return res.status(200).json({ success: true, message });
});
