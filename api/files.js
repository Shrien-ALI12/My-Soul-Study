import { api, parseBody, urlFor, fail } from '../server/http.js';
import { requireVisitor, permit } from '../server/auth.js';
import { getPool, transaction } from '../server/database.js';
import { appendAudit } from '../server/audit.js';
import { MAX_AUDIO_BYTES, objectInfo, playbackUrl, uploadUrl } from '../server/storage.js';

export default api(async (req, res) => {
  const visitor = requireVisitor(req);
  if (req.method === 'GET') {
    const id = urlFor(req).searchParams.get('id');
    if (!/^[\da-f-]{36}$/i.test(id || '')) fail('معرّف الملف غير صالح.');
    const { rows } = await getPool().query('SELECT object_key FROM study_files WHERE id=$1 AND completed_at IS NOT NULL', [id]);
    if (!rows[0]) fail('الملف غير موجود.', 404);
    res.setHeader('Location', await playbackUrl(rows[0].object_key));
    return res.status(302).end();
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  if (!permit('files:' + visitor.id, 60)) fail('انتظر قبل رفع ملفات أخرى.', 429);
  const body = parseBody(req, 12000);
  if (!/^[\da-f-]{36}$/i.test(body.id || '')) fail('معرّف الملف غير صالح.');
  if (body.action === 'prepare') {
    const type = String(body.contentType || '').split(';')[0].toLowerCase();
    const image = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic'].includes(type);
    const document = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/msword', 'application/vnd.ms-powerpoint'].includes(type);
    if (!image && !document) fail('صيغة الملف غير مدعومة. استخدم صورة أو PDF أو Word أو PowerPoint.');
    if (document && !visitor.admin) fail('دخول الإدارة مطلوب لرفع المحاضرات.', 403);
    if (!Number.isInteger(body.size) || body.size < 1 || body.size > MAX_AUDIO_BYTES) fail('حجم الملف لازم يكون من ١ بايت لحد ٢٥ ميجا.');
    const existing = await getPool().query('SELECT completed_at FROM study_files WHERE id=$1', [body.id]);
    if (existing.rows[0]?.completed_at) return res.status(200).json({ ready: true, fileUrl: `/api/files?id=${body.id}` });
    const key = `files/${body.id}`, url = await uploadUrl(key, type, body.size);
    await getPool().query(`INSERT INTO study_files(id,object_key,actor_session,file_name,content_type,byte_size) VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT(id) DO UPDATE SET actor_session=EXCLUDED.actor_session,content_type=EXCLUDED.content_type,byte_size=EXCLUDED.byte_size WHERE study_files.completed_at IS NULL`,
    [body.id, key, visitor.id, String(body.fileName || 'attachment').slice(0, 200), type, body.size]);
    return res.status(200).json({ url, contentType: type });
  }
  if (body.action === 'complete') {
    const { rows } = await getPool().query('SELECT * FROM study_files WHERE id=$1 AND actor_session=$2', [body.id, visitor.id]);
    const file = rows[0]; if (!file) fail('الملف غير موجود.', 404);
    const info = await objectInfo(file.object_key);
    if (Number(info.ContentLength) !== file.byte_size || info.ContentType?.split(';')[0] !== file.content_type) fail('رفع الملف غير مكتمل.');
    await transaction(async db => {
      const saved = await db.query('UPDATE study_files SET completed_at=now() WHERE id=$1 AND completed_at IS NULL RETURNING id', [body.id]);
      if (saved.rowCount) await appendAudit(db, req, visitor, { action: 'file_uploaded', details: { fileId: body.id, name: file.file_name, bytes: file.byte_size, type: file.content_type } });
    });
    return res.status(200).json({ success: true, fileUrl: `/api/files?id=${body.id}` });
  }
  fail('طلب غير معروف.');
});
