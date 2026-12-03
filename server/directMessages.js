import { getPool, transaction } from './database.js';
import { appendAudit } from './audit.js';
import { fail } from './http.js';
import { sendDirectMessageEmail } from './directMessageEmail.js';
import { queuePush } from './push.js';

export const messageFields = 'id,sequence::text,sender_role,body,created_at,read_at,email_status';
export async function saveDirectMessage(req, visitor, body) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.id || '')) fail('معرّف الرسالة غير صالح.');
  if (typeof body.text !== 'string' || !body.text.trim() || [...body.text.trim()].length > 4000) fail('اكتبي رسالة من حرف إلى ٤٠٠٠ حرف.');
  const text = body.text.trim();
  return transaction(async db => {
    const saved = await db.query(`INSERT INTO direct_messages(id,sender_role,body,email_status) VALUES($1,$2,$3,$4)
      ON CONFLICT(id) DO NOTHING RETURNING ${messageFields}`, [body.id, visitor.role, text, 'pending']);
    if (!saved.rowCount) {
      const existing = (await db.query(`SELECT ${messageFields} FROM direct_messages WHERE id=$1`, [body.id])).rows[0];
      if (!existing || existing.sender_role !== visitor.role || existing.body !== text) fail('معرّف الرسالة مستخدم لرسالة أخرى.', 409);
      return existing;
    }
    const message = saved.rows[0];
    await queuePush(db, { id: `message:${message.id}`, role: visitor.role === 'tarek' ? 'shery' : 'tarek',
      title: visitor.role === 'tarek' ? 'رسالة من طارق 💌' : 'رسالة من شيرين 💌',
      body: 'وصلك رسالة جديدة. افتح Toty لقراءتها.', kind: 'messages' });
    await appendAudit(db, req, visitor, { id: `direct-${body.id}`, type: 'direct_message', action: 'direct_message_sent', details: { messageId: message.id, message: text, recipient: visitor.role === 'shery' ? 'tarek' : 'shery' } });
    return message;
  });
}

export async function deliverDirectMessageEmail(id, req, visitor, send = sendDirectMessageEmail) {
  const db = getPool();
  const message = (await db.query(`UPDATE direct_messages SET email_status='sending',email_attempt_at=now()
    WHERE id=$1 AND (email_status IN ('pending','failed') OR (email_status='sending' AND email_attempt_at<now()-interval '5 minutes'))
    RETURNING ${messageFields}`, [id])).rows[0];
  if (!message) return (await db.query(`SELECT ${messageFields} FROM direct_messages WHERE id=$1`, [id])).rows[0];
  let messageId;
  try { messageId = await send(message); }
  catch { return (await db.query(`UPDATE direct_messages SET email_status='failed' WHERE id=$1 RETURNING ${messageFields}`, [id])).rows[0]; }
  const saved = (await db.query(`UPDATE direct_messages SET email_status='sent',email_message_id=$2 WHERE id=$1 RETURNING ${messageFields}`, [id, messageId])).rows[0];
  await appendAudit(db, req, visitor, { id: `direct-email-${id}`, type: 'email', action: 'email_sent', details: { subject: message.sender_role === 'tarek' ? 'رسالة جديدة من طارق لشيرين' : 'رسالة جديدة من شيرين لطارق', messageId: id, providerMessageId: messageId } }).catch(() => {});
  return saved;
}
