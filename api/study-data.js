import { api, parseBody, urlFor, fail } from '../server/http.js';
import { requireVisitor } from '../server/auth.js';
import { getPool, transaction } from '../server/database.js';
import { appendAudit, describeChanges } from '../server/audit.js';
import { mergeImported, deletedPaths } from '../src/services/dataMerge.js';
import { mergeRewards } from '../src/data/rewardsData.js';
import { queuePush, dispatchPush } from '../server/push.js';

const KEYS = new Set(['courses', 'notes', 'rewards', 'progress', 'schedule', 'chat', 'email-config', 'email-logs', 'preferences', 'announcement']);
const ADMIN_KEYS = new Set(['courses', 'email-config', 'email-logs', 'announcement']);
function documentKey(key, visitor) {
  if (!KEYS.has(key)) fail('نوع بيانات غير معروف.');
  return key;
}
function validateValue(key, value) {
  if (value === undefined || value === null) fail('البيانات غير صالحة.');
  if (['courses', 'notes', 'rewards', 'chat', 'email-logs'].includes(key) && !Array.isArray(value)) fail('قائمة البيانات غير صالحة.');
  if (key === 'schedule' && (!Array.isArray(value.lectures) || !Array.isArray(value.exams))) fail('بيانات الجدول غير صالحة.');
  if (key === 'progress' && (!Number.isFinite(value.points) || value.points < 0 || !Number.isFinite(value.resetAt))) fail('بيانات النقاط غير صالحة.');
  const encoded = JSON.stringify(value);
  if (/"(?:__proto__|constructor|prototype)"\s*:/.test(encoded)) fail('بيانات غير صالحة.');
  // Binary attachments belong in object storage, never a JSON document.
  if (/"(?:data:|blob:)/i.test(encoded)) fail('ارفع الملفات في مساحة الملفات أولاً.');
}

export default api(async (req, res) => {
  const visitor = requireVisitor(req);
  if (req.method === 'GET') {
    const key = urlFor(req).searchParams.get('key');
    const storedKey = documentKey(key, visitor);
    if (key.startsWith('email-') && !visitor.admin) fail('دخول الإدارة مطلوب.', 403);
    const result = await getPool().query('SELECT value, revision FROM study_documents WHERE key=$1', [storedKey]);
    return res.status(200).json({ document: result.rows[0] || null });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  const body = parseBody(req);
  const key = documentKey(body.key, visitor);
  if (ADMIN_KEYS.has(body.key) && !visitor.admin) fail('دخول الإدارة مطلوب لتعديل المحتوى.', 403);
  if (!['save', 'migrate'].includes(body.action)) fail('طلب غير معروف.');
  validateValue(body.key, body.value);
  if (body.action === 'migrate' && !/^[\w-]{1,100}$/.test(body.importId || '')) fail('معرّف النقل غير صالح.');
  if (body.action === 'save' && (!Number.isInteger(body.revision) || body.revision < 0)) fail('نسخة البيانات غير صالحة.');
  const result = await transaction(async db => {
    // Serialize creates as well as updates, including simultaneous first imports.
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);
    const { rows } = await db.query('SELECT value, revision, tombstones FROM study_documents WHERE key=$1 FOR UPDATE', [key]);
    const current = rows[0];
    if (body.action === 'migrate') {
      const receipt = await db.query('INSERT INTO study_imports(import_id,document_key) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING import_id', [body.importId, key]);
      if (!receipt.rowCount) return { document: current ? { value: current.value, revision: current.revision } : null, migrated: true };
    } else if ((current?.revision || 0) !== body.revision) return { conflict: true, document: current ? { value: current.value, revision: current.revision } : null };
    let value = body.action === 'migrate' ? mergeImported(current?.value, body.value, current?.tombstones || []) : body.value;
    if (key === 'progress' && body.action === 'save' &&
      (await db.query('SELECT 1 FROM reward_earnings UNION ALL SELECT 1 FROM reward_claims LIMIT 1')).rowCount) fail('النقاط بتتحفظ من نظام المكافآت. حدّث الصفحة وحاول تاني.', 400);
    if (key === 'rewards') {
      const counts = new Map((await db.query('SELECT reward_id, count(*)::int AS count FROM reward_claims GROUP BY reward_id')).rows.map(row => [row.reward_id, row.count]));
      value = mergeRewards(value).map(item => {
        const old = current?.value?.find(entry => entry.id === item.id);
        const claimCount = Math.max(counts.get(item.id) || 0, Number(old?.claimCount) || 0, old?.claimed ? 1 : 0, body.action === 'migrate' && item.claimed ? 1 : 0);
        return { ...item, claimed: claimCount > 0, claimCount };
      });
    }
    const tombstones = [...new Set([...(current?.tombstones || []), ...deletedPaths(current?.value, value)])];
    const saved = await db.query(`INSERT INTO study_documents(key,value,tombstones) VALUES($1,$2::jsonb,$3::jsonb)
      ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value, tombstones=EXCLUDED.tombstones, revision=study_documents.revision+1, updated_at=now() RETURNING value,revision`, [key, JSON.stringify(value), JSON.stringify(tombstones)]);
    await appendAudit(db, req, visitor, { action: body.action === 'migrate' ? 'data_imported' : 'data_saved', details: { document: key, revision: saved.rows[0].revision, ...describeChanges(current?.value, value) } });
    if (key === 'announcement' && body.action === 'save' && value?.id && value.id !== current?.value?.id) {
      await queuePush(db, { id: `announcement:${value.id}`, role: 'shery', kind: 'announcement',
        title: 'تنبيه جديد من طارق 🌸', body: 'فيه تنبيه جديد ليكي في Toty.' });
    }
    return { document: saved.rows[0], migrated: body.action === 'migrate' };
  });
  if (!result.conflict) dispatchPush();
  return res.status(result.conflict ? 409 : 200).json({ success: !result.conflict, ...result });
});

