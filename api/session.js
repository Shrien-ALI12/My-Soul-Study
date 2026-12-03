import { randomUUID } from 'node:crypto';
import { api, parseBody, fail } from '../server/http.js';
import { getRequestVisitor, isAllowedOrigin, issueSession, newVisitor, normalizeCode, permit, requestContext } from '../server/auth.js';
import { databaseConfigured, getPool } from '../server/database.js';
import { appendAudit } from '../server/audit.js';

export default api(async (req, res) => {
  if (!isAllowedOrigin(req)) fail('مصدر الطلب غير مسموح.', 403);
  const current = getRequestVisitor(req);
  if (req.method === 'GET') return res.status(200).json({ configured: databaseConfigured(), authenticated: Boolean(current?.admin), sessionAuthenticated: Boolean(current), telemetryConfigured: databaseConfigured(), visitor: current ? { id: current.id, role: current.role, admin: current.admin } : null, channel: 'database' });
  if (req.method !== 'POST') fail('Method Not Allowed', 405);
  const body = parseBody(req, 12000);
  if (body.action === 'sessionStatus') return res.status(200).json({ sessionAuthenticated: Boolean(current), telemetryConfigured: databaseConfigured(), visitor: current ? { id: current.id, role: current.role, admin: current.admin } : null });
  if (body.action !== 'authorize') fail('طلب غير معروف.');
  if (!permit('login:' + requestContext(req).ip, 30)) fail('محاولات دخول كثيرة؛ انتظر دقيقة.', 429);
  const code = normalizeCode(body.code);
  const isAdmin = Boolean(code && code === normalizeCode(process.env.STUDY_ADMIN_PIN || '1617'));
  if (body.requireAdmin && !isAdmin) fail('الرقم السري للإدارة غير صحيح.', 401);
  const role = isAdmin || code === normalizeCode(process.env.STUDY_TAREK_CODE || 'شوشي') ? 'tarek'
    : code === normalizeCode(process.env.STUDY_SHERY_CODE || 'توتي') ? 'shery' : null;
  if (!role) fail('بيانات الدخول غير صحيحة.', 401);
  const visitor = body.requireAdmin && current ? { ...current, admin: true } : newVisitor(role, isAdmin);
  issueSession(res, visitor);
  const eventId = typeof body.loginEventId === 'string' && /^[\w-]{1,100}$/.test(body.loginEventId) ? body.loginEventId : randomUUID();
  let loginDelivery = { eventId, delivered: false };
  if (databaseConfigured()) {
    try {
      await appendAudit(getPool(), req, visitor, { id: eventId, type: body.requireAdmin ? 'admin_login' : 'login', details: { deviceInfo: body.deviceInfo || {} } });
      loginDelivery = { eventId, delivered: true, stored: true };
    } catch { /* A temporary logging outage must not lock the owner out of the app. */ }
  }
  return res.status(200).json({ success: true, adminAuthenticated: Boolean(visitor.admin), sessionAuthenticated: true, telemetryConfigured: databaseConfigured(), loginDelivery, visitor: { id: visitor.id, role: visitor.role, admin: visitor.admin }, location: requestContext(req) });
});

