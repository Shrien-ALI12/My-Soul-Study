import { api, parseBody, fail } from '../server/http.js';
import { requireVisitor, permit } from '../server/auth.js';
import { transaction } from '../server/database.js';
import { pushConfigured, validInstallationId, dispatchPush } from '../server/push.js';

export default api(async (req, res) => {
  const visitor = requireVisitor(req);
  if (req.method === 'GET') {
    dispatchPush();
    return res.status(200).json({ configured: pushConfigured() });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  const body = parseBody(req, 6000);
  if (!validInstallationId(body.installationId)) fail('معرّف الجهاز غير صالح.');
  if (!['register', 'disable'].includes(body.action)) fail('طلب غير معروف.');
  if (!pushConfigured()) return res.status(503).json({ error: 'إشعارات الموبايل غير متاحة حاليًا.' });
  if (!permit('push-register:' + visitor.id, 20)) fail('حاول تاني بعد دقيقة.', 429);
  await transaction(async db => {
    if (body.action === 'disable') {
      await db.query('UPDATE push_devices SET enabled=false WHERE installation_id=$1 AND actor_role=$2', [body.installationId, visitor.role]);
      return;
    }
    if (typeof body.token !== 'string' || !/^[\w:.\-]{20,4096}$/.test(body.token)) fail('معرّف الإشعارات غير صالح.');
    await db.query('DELETE FROM push_devices WHERE token=$1 AND installation_id<>$2', [body.token, body.installationId]);
    await db.query(`INSERT INTO push_devices(installation_id,actor_role,token) VALUES($1,$2,$3)
      ON CONFLICT(installation_id) DO UPDATE SET
      created_at=CASE WHEN push_devices.actor_role<>EXCLUDED.actor_role THEN now() ELSE push_devices.created_at END,
      actor_role=EXCLUDED.actor_role,token=EXCLUDED.token,enabled=true,last_seen_at=now()`,
    [body.installationId, visitor.role, body.token]);
  });
  dispatchPush();
  return res.status(200).json({ success: true });
});
