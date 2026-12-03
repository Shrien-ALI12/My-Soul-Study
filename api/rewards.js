import { api, parseBody, fail } from '../server/http.js';
import { requireVisitor } from '../server/auth.js';
import { getPool } from '../server/database.js';
import { rewardAction, deliverRewardEmail, publicClaim, rewardMailConfigured } from '../server/rewards.js';
import { dispatchPush } from '../server/push.js';

export default api(async (req, res) => {
  const visitor = requireVisitor(req);
  if (req.method === 'GET') {
    const claims = (await getPool().query('SELECT receipt,email_status FROM reward_claims ORDER BY created_at DESC LIMIT 100')).rows.map(publicClaim);
    return res.status(200).json({ claims, emailConfigured: rewardMailConfigured() });
  }
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  const body = parseBody(req, 6000);
  if (body.action === 'retry-email') {
    if (!/^[0-9a-f-]{36}$/i.test(body.id || '')) fail('معرّف غير صالح.');
    const emailStatus = await deliverRewardEmail(body.id, req, visitor);
    if (!emailStatus) fail('الاستلام غير موجود.', 404);
    return res.status(200).json({ emailStatus });
  }
  const result = await rewardAction(req, visitor, body);
  dispatchPush();
  if (result.claim) result.claim.emailStatus = await deliverRewardEmail(result.claim.id, req, visitor);
  return res.status(200).json({ success: true, ...result });
});
