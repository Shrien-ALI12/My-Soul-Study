import { randomUUID } from 'node:crypto';
import { api, parseBody, urlFor, fail } from '../server/http.js';
import { requireVisitor, permit } from '../server/auth.js';
import { getPool, transaction } from '../server/database.js';
import { appendAudit } from '../server/audit.js';
import { audioType, MAX_AUDIO_BYTES, objectInfo, playbackUrl, uploadUrl, deleteStoredObject } from '../server/storage.js';
import { queuePush, dispatchPush } from '../server/push.js';

function metadata(note) {
  if (!note || typeof note.title !== 'string' || !note.title.trim() || note.title.length > 200) fail('اكتب عنواناً للتسجيل بحد أقصى ٢٠٠ حرف.');
  return { title: note.title.trim(), category: String(note.category || 'تشجيع ودعم').slice(0, 80), previewText: String(note.previewText || '').slice(0, 1000),
    durationSeconds: Math.max(0, Math.min(86400, Number(note.durationSeconds) || 0)), durationText: String(note.durationText || '').slice(0, 12), date: String(note.date || '').slice(0, 50) };
}
const publicNote = row => ({ ...row.metadata, id: row.id, audioUrl: row.object_key ? `/api/voice-notes?action=play&id=${encodeURIComponent(row.id)}` : row.metadata.audioUrl });
export default api(async (req, res) => {
  const visitor = requireVisitor(req, req.method !== 'GET');
  if (req.method === 'GET') {
    const params = urlFor(req).searchParams;
    if (params.get('action') === 'play') {
      const { rows } = await getPool().query('SELECT id, metadata, object_key FROM voice_notes WHERE id=$1 AND deleted_at IS NULL', [params.get('id')]);
      if (!rows[0]) fail('التسجيل غير موجود.', 404);
      const location = rows[0].object_key ? await playbackUrl(rows[0].object_key) : rows[0].metadata.audioUrl;
      if (!location) fail('ملف التسجيل غير متاح.', 404);
      res.setHeader('Location', location);
      return res.status(302).end();
    }
    const { rows } = await getPool().query('SELECT id, metadata, object_key FROM voice_notes WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 2000');
    return res.status(200).json({ notes: rows.map(publicNote) });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  if (!permit('voice:' + visitor.id, 60)) fail('انتظر قبل المحاولة التالية.', 429);
  const body = parseBody(req, 20000);
  if (body.action === 'prepare') {
    if (!Number.isInteger(body.size) || body.size < 1 || body.size > MAX_AUDIO_BYTES) fail('اختار ملف صوت حجمه لا يزيد عن ٢٥ ميجا.');
    const contentType = audioType(body.contentType, body.fileName);
    if (!contentType) fail('صيغة الصوت غير مدعومة. استخدم MP3 أو M4A أو WAV أو OGG.');
    const note = metadata(body.note);
    const noteId = /^[\w-]{1,100}$/.test(body.note?.id || '') ? body.note.id : `vn-${randomUUID()}`;
    const existing = await getPool().query('SELECT id,metadata,object_key,deleted_at FROM voice_notes WHERE id=$1', [noteId]);
    if (existing.rows[0]) return res.status(200).json({ success: true, existing: existing.rows[0].deleted_at ? null : publicNote(existing.rows[0]), skipped: Boolean(existing.rows[0].deleted_at) });
    const previous = await getPool().query('SELECT id,object_key FROM study_uploads WHERE note_id=$1 AND completed_at IS NULL', [noteId]);
    const id = previous.rows[0]?.id || randomUUID(), key = previous.rows[0]?.object_key || `voice/${id}`;
    const signedUrl = await uploadUrl(key, contentType, body.size);
    await transaction(async db => {
      await db.query('INSERT INTO study_uploads(id,note_id,actor_session,object_key,content_type,byte_size) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(note_id) DO UPDATE SET id=EXCLUDED.id, actor_session=EXCLUDED.actor_session, object_key=EXCLUDED.object_key, content_type=EXCLUDED.content_type, byte_size=EXCLUDED.byte_size, created_at=now()', [id, noteId, visitor.id, key, contentType, body.size]);
      await appendAudit(db, req, visitor, { action: 'voice_upload_started', details: { noteId, title: note.title, bytes: body.size, contentType } });
    });
    return res.status(200).json({ uploadId: id, noteId, url: signedUrl, contentType });
  }
  if (body.action === 'complete') {
    if (!/^[\da-f-]{36}$/i.test(body.uploadId || '')) fail('معرّف الرفع غير صالح.');
    const { rows } = await getPool().query('SELECT * FROM study_uploads WHERE id=$1 AND actor_session=$2', [body.uploadId, visitor.id]);
    const upload = rows[0];
    if (!upload) fail('طلب الرفع غير موجود؛ اختار الملف وحاول مرة أخرى.', 404);
    const note = metadata(body.note);
    const info = await objectInfo(upload.object_key);
    if (Number(info.ContentLength) !== upload.byte_size || info.ContentType?.split(';')[0] !== upload.content_type) fail('الملف لم يكتمل رفعه أو بياناته مختلفة.');
    const saved = await transaction(async db => {
      const result = await db.query('INSERT INTO voice_notes(id,metadata,object_key) VALUES($1,$2::jsonb,$3) ON CONFLICT(id) DO NOTHING RETURNING id,metadata,object_key', [upload.note_id, JSON.stringify(note), upload.object_key]);
      await db.query('UPDATE study_uploads SET completed_at=now() WHERE id=$1', [upload.id]);
      if (result.rowCount) await appendAudit(db, req, visitor, { action: 'voice_note_published', details: { noteId: upload.note_id, title: note.title, bytes: upload.byte_size } });
      if (result.rowCount) await queuePush(db, { id: `voice:${upload.note_id}`, role: 'shery', kind: 'voices',
        title: 'فويس جديد من طارق 🎙️', body: 'فيه رسالة صوتية جديدة ليكي في Toty.' });
      return result.rows[0] || (await db.query('SELECT id,metadata,object_key,deleted_at FROM voice_notes WHERE id=$1', [upload.note_id])).rows[0];
    });
    dispatchPush();
    return res.status(200).json({ success: true, note: saved.deleted_at ? null : publicNote(saved) });
  }
  if (body.action === 'link') {
    const note = metadata(body.note);
    let url; try { url = new URL(body.note.audioUrl); } catch { fail('اكتب رابطاً مباشراً صالحاً لملف صوتي.'); }
    if (url.protocol !== 'https:' || url.username || url.password) fail('رابط الصوت لازم يبدأ بـ https://');
    const id = /^[\w-]{1,100}$/.test(body.note.id || '') ? body.note.id : `vn-${randomUUID()}`;
    const saved = await transaction(async db => {
      const result = await db.query('INSERT INTO voice_notes(id,metadata) VALUES($1,$2::jsonb) ON CONFLICT(id) DO NOTHING RETURNING id,metadata,object_key', [id, JSON.stringify({ ...note, audioUrl: url.href })]);
      if (result.rowCount) await appendAudit(db, req, visitor, { action: 'voice_note_linked', details: { noteId: id, title: note.title } });
      if (result.rowCount) await queuePush(db, { id: `voice:${id}`, role: 'shery', kind: 'voices',
        title: 'فويس جديد من طارق 🎙️', body: 'فيه رسالة صوتية جديدة ليكي في Toty.' });
      return result.rows[0] || (await db.query('SELECT * FROM voice_notes WHERE id=$1', [id])).rows[0];
    });
    dispatchPush();
    return res.status(200).json({ success: true, note: saved.deleted_at ? null : publicNote(saved) });
  }
  if (body.action === 'delete') {
    if (!/^[\w-]{1,100}$/.test(body.id || '')) fail('معرّف التسجيل غير صالح.');
    const key = await transaction(async db => {
      const result = await db.query('UPDATE voice_notes SET deleted_at=now() WHERE id=$1 AND deleted_at IS NULL RETURNING id,metadata,object_key', [body.id]);
      if (result.rowCount) await appendAudit(db, req, visitor, { action: 'voice_note_deleted', details: { noteId: body.id, title: result.rows[0].metadata.title } });
      return result.rows[0]?.object_key || (await db.query('SELECT object_key FROM voice_notes WHERE id=$1', [body.id])).rows[0]?.object_key;
    });
    if (key) await deleteStoredObject(key);
    return res.status(200).json({ success: true });
  }
  fail('طلب غير معروف.');
});
