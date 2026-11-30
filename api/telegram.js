import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const COOKIE = 'shery_activity_session';
const TYPES = new Set(['login', 'session_start', 'session_pause', 'session_resume', 'session_end', 'action', 'file_view', 'chat', 'exam_answer', 'exam_completed', 'essay_answer', 'note', 'points', 'test']);
const receipts = new Map();
const limits = new Map();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const time = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
const normalizeCode = value => String(value || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
function sessionSecret() { return process.env.STUDY_SESSION_SECRET?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim() || process.env.RESEND_API_KEY?.trim(); }
function decodeLocation(value) { try { return decodeURIComponent(String(value || '')); } catch { return ''; } }
function sign(value, secret) { return createHmac('sha256', secret).update(value).digest('base64url'); }
function issue(visitor, secret) {
  const payload = Buffer.from(JSON.stringify({ ...visitor, exp: Date.now() + 12 * 3600000 })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}
function readVisitor(req, secret) {
  try {
    const raw = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    if (!raw) return null;
    const [payload, signature] = raw.split('.');
    const expected = sign(payload, secret);
    if (!signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const visitor = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return visitor.exp > Date.now() ? visitor : null;
  } catch { return null; }
}
function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser clients still require a signed session.
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
export function getRequestVisitor(req) { const secret = sessionSecret();return secret ? readVisitor(req, secret) : null; }
export function isAllowedOrigin(req) { return allowedOrigin(req); }
function permit(key, maximum) {
  const now = Date.now();
  if (limits.size > 2000) for (const [k, v] of limits) if (v.until < now) limits.delete(k);
  const current = limits.get(key);
  if (!current || current.until < now) { limits.set(key, { count: 1, until: now + 60000 }); return true; }
  return ++current.count <= maximum;
}
async function dispatch(token, chatId, events, visitor) {
  const label = visitor.role === 'tarek' ? 'طارق' : 'شيرين';
  const lines = events.map(event => `${time(event.at)} • ${event.type}\n${JSON.stringify(event.details, null, 2)}`).join('\n\n');
  const text = `نشاط ${label} • ${events.length} حدث\nجلسة: ${visitor.id}\n\n${lines}`;
  // Long reports are attached intact instead of being truncated or breaking HTML.
  const asDocument = text.length > 3500;
  let body;
  if (asDocument) {
    body = new FormData();
    body.set('chat_id', chatId);
    body.set('caption', `تفاصيل نشاط ${label} • ${events.length} حدث • ${time(Date.now())}`);
    body.set('document', new Blob([JSON.stringify({ visitor: { role: visitor.role, sessionId: visitor.id }, events }, null, 2)], { type: 'application/json' }), 'study-activity.json');
  } else {
    body = JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } });
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    let response;
    try {
      response = await fetch(`https://api.telegram.org/bot${token}/${asDocument ? 'sendDocument' : 'sendMessage'}`, {
        method: 'POST', ...(asDocument ? {} : { headers: { 'Content-Type': 'application/json' } }), body,
        signal: AbortSignal.timeout(10000)
      });
    } catch { throw Object.assign(new Error('تعذر الاتصال بتليجرام؛ ستتم إعادة المحاولة.'), { status: 502 }); }
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.ok) return data.result?.message_id;
    const retry = Number(data.parameters?.retry_after || 2);
    if (response.status === 429 && attempt === 0 && retry <= 2) { await pause(retry * 1000); continue; }
    throw Object.assign(new Error(response.status === 429 ? 'حد الإرسال مؤقتاً؛ الرسائل محفوظة للمحاولة التالية.' : 'رفض تليجرام الإرسال؛ راجع إعدادات البوت على السيرفر.'), { status: response.status === 429 ? 429 : 502, retry });
  }
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!allowedOrigin(req)) return res.status(403).json({ error: 'الطلب من مصدر غير مسموح.' });
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  const secret = sessionSecret();
  let visitor = secret ? readVisitor(req, secret) : null;
  if (req.method === 'GET') {
    if (!visitor?.admin) return res.status(401).json({ error: 'دخول الإدارة مطلوب.' });
    return res.status(200).json({ configured: !!(token && chatId), authenticated: true, channel: 'telegram' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  if (!body || Buffer.byteLength(JSON.stringify(body)) > 100000) return res.status(413).json({ error: 'الطلب أكبر من الحد المسموح.' });
  if (body.action === 'sessionStatus') return res.status(200).json({ sessionAuthenticated: !!visitor, telemetryConfigured: !!(token && chatId) });
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0];
  if (body.action === 'authorize') {
    if (!permit('login:' + ip, 15)) return res.status(429).json({ error: 'محاولات دخول كثيرة؛ انتظر دقيقة.' });
    const code = normalizeCode(body.code);
    const adminPin = process.env.STUDY_ADMIN_PIN?.trim();
    if (body.requireAdmin && !adminPin) return res.status(503).json({ error: 'رقم دخول الإدارة غير مضبوط على السيرفر؛ أضف STUDY_ADMIN_PIN.' });
    const admin = !!adminPin && code === normalizeCode(adminPin);
    if (body.requireAdmin && !admin) return res.status(401).json({ error: 'بيانات دخول الإدارة غير صحيحة.' });
    if (admin && !secret) return res.status(503).json({ error: 'حماية جلسة الإدارة تحتاج STUDY_SESSION_SECRET أو مفتاح مزود على السيرفر.' });
    const role = admin || code === normalizeCode(process.env.STUDY_TAREK_CODE || 'شوشي') ? 'tarek' : code === normalizeCode(process.env.STUDY_SHERY_CODE || 'توتي') ? 'shery' : null;
    if (!role) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة.' });
    visitor = { id: admin && visitor ? visitor.id : randomUUID(), role: admin && visitor ? visitor.role : role, admin };
    if (secret) res.setHeader('Set-Cookie', `${COOKIE}=${issue(visitor, secret)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
    return res.status(200).json({ success: true, adminAuthenticated: admin, sessionAuthenticated: !!secret, telemetryConfigured: !!(token && chatId), visitor: { id: visitor.id, role: visitor.role }, location: {
      ip, city: decodeLocation(req.headers['x-vercel-ip-city']), country: String(req.headers['x-vercel-ip-country'] || 'غير معروف')
    } });
  }
  if (!token || !chatId) return res.status(503).json({ error: 'الإشعارات غير مهيأة بعد؛ أضف TELEGRAM_BOT_TOKEN وTELEGRAM_CHAT_ID إلى إعدادات السيرفر.' });
  if (!visitor) return res.status(401).json({ error: 'انتهت جلسة الدخول؛ افتح بوابة الموقع مرة أخرى.' });
  if (!permit('events:' + ip, 50)) return res.status(429).json({ error: 'انتظر قبل الدفعة التالية.', retryAfter: 60 });
  if (!Array.isArray(body.events) || !body.events.length || body.events.length > 30) return res.status(400).json({ error: 'أحداث غير صالحة.' });
  const events = body.events;
  for (const event of events) {
    if (!event || !TYPES.has(event.type) || typeof event.id !== 'string' || event.id.length > 100 || !Number.isFinite(event.at) || !event.details || typeof event.details !== 'object') return res.status(400).json({ error: 'بنية الحدث غير صالحة.' });
    if (event.type === 'test' && !visitor.admin) return res.status(403).json({ error: 'دخول الإدارة مطلوب.' });
  }
  for (const [key, receipt] of receipts) if (receipt.expires < Date.now()) receipts.delete(key);
  const keyFor = event => sign(visitor.role + ':' + event.id, token);
  const fresh = events.filter(event => !receipts.has(keyFor(event)));
  try {
    if (fresh.length) {
      const promise = dispatch(token, chatId, fresh, visitor);
      for (const event of fresh) receipts.set(keyFor(event), { promise, expires: Date.now() + 1800000 });
    }
    const messageIds = await Promise.all([...new Set(events.map(event => receipts.get(keyFor(event)).promise))]);
    return res.status(200).json({ success: true, accepted: events.map(e => e.id), messageId: messageIds.at(-1) });
  } catch (error) {
    for (const event of fresh) receipts.delete(keyFor(event));
    return res.status(error.status || 502).json({ error: error.message, retryAfter: error.retry || 30 });
  }
}
