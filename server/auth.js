import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const COOKIE = 'shery_activity_session';
const limits = new Map();
export const normalizeCode = value => String(value || '').trim().toLowerCase().replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit)).replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
// Existing signed cookies keep working during deployment. No provider is contacted.
const secret = () => process.env.STUDY_SESSION_SECRET?.trim() || process.env.TELEGRAM_BOT_TOKEN?.trim() ||
  process.env.STUDY_STORAGE_SECRET_ACCESS_KEY?.trim() || process.env.DATABASE_URL?.trim();
const sign = payload => createHmac('sha256', secret()).update(payload).digest('base64url');
export function getRequestVisitor(req) {
  try {
    if (!secret()) return null;
    const cookie = (req.headers.cookie || '').split(';').map(value => value.trim()).find(value => value.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    const [payload, signature] = (cookie || '').split('.');
    const expected = sign(payload);
    if (!signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const visitor = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return visitor.exp > Date.now() && ['tarek', 'shery'].includes(visitor.role) && visitor.id ? visitor : null;
  } catch { return null; }
}
export function isAllowedOrigin(req) {
  if (!req.headers.origin) return true;
  try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; }
}
export function requireVisitor(req, admin = false) {
  if (!isAllowedOrigin(req)) throw Object.assign(new Error('مصدر الطلب غير مسموح.'), { status: 403 });
  const visitor = getRequestVisitor(req);
  if (!visitor) throw Object.assign(new Error('سجل الدخول أولاً لمزامنة البيانات.'), { status: 401 });
  if (admin && !visitor.admin) throw Object.assign(new Error('دخول الإدارة مطلوب.'), { status: 403 });
  return visitor;
}
export function issueSession(res, visitor) {
  if (!secret()) throw Object.assign(new Error('أضف STUDY_SESSION_SECRET على السيرفر لتفعيل الدخول.'), { status: 503 });
  const payload = Buffer.from(JSON.stringify({ ...visitor, exp: Date.now() + 12 * 3600000 })).toString('base64url');
  res.setHeader('Set-Cookie', `${COOKIE}=${payload}.${sign(payload)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}
export function requestContext(req) {
  const decode = value => { try { return decodeURIComponent(String(value || '')); } catch { return ''; } };
  return { ip: String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim(),
    city: decode(req.headers['x-vercel-ip-city']), country: decode(req.headers['x-vercel-ip-country']),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 500) };
}
export function permit(key, maximum = 60) {
  const now = Date.now();
  for (const [name, entry] of limits) if (entry.until < now) limits.delete(name);
  const entry = limits.get(key) || { count: 0, until: now + 60000 };
  limits.set(key, entry);
  return ++entry.count <= maximum;
}
export function newVisitor(role, admin = false) { return { id: randomUUID(), role, admin }; }

