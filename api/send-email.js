import { getRequestVisitor, isAllowedOrigin } from './telegram.js';
const emailLimits = new Map();
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ error: 'مصدر الطلب غير مسموح.' });
  const visitor = getRequestVisitor(req);
  if (!visitor) return res.status(401).json({ error: 'سجل الدخول أولاً.' });
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  const to = process.env.STUDY_EMAIL_TO?.trim() || 'shrieenabdella@gmail.com';
  const copy = process.env.STUDY_EMAIL_CC?.trim();
  if (req.method === 'GET') {
    if (!visitor.admin) return res.status(403).json({ error: 'دخول الإدارة مطلوب.' });
    return res.status(200).json({ configured: !!(apiKey && from), targetEmail: to, tarekEmail: copy || '' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const body = req.body || {};
  if (body.type !== 'auto_exam_report' && !visitor.admin) return res.status(403).json({ error: 'إرسال الرسائل المخصصة متاح لطارق من لوحة التحكم.' });
  if (!apiKey || !from) return res.status(503).json({ error: 'الإرسال غير مفعل: أضف RESEND_API_KEY وRESEND_FROM_EMAIL إلى السيرفر، واستخدم عنوان إرسال موثقاً في Resend.' });
  const now = Date.now();
  for (const [key, entry] of emailLimits) if (entry.until < now) emailLimits.delete(key);
  const limit = emailLimits.get(visitor.id) || { count: 0, until: now + 3600000 };
  if (++limit.count > 30) return res.status(429).json({ error: 'عدد رسائل البريد لهذه الجلسة وصل للحد؛ حاول لاحقاً.' });
  emailLimits.set(visitor.id, limit);
  if (typeof body.subject !== 'string' || body.subject.length > 300 || (!body.html && !body.text) || JSON.stringify(body).length > 150000) return res.status(400).json({ error: 'عنوان الرسالة أو المحتوى غير صالح.' });
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `${String(body.fromName || "Shery's World").replace(/[<>\r\n]/g, '')} <${from}>`, to: [to], ...(copy && copy !== to ? { cc: [copy] } : {}), subject: body.subject, html: body.html || undefined, text: body.text || undefined }),
      signal: AbortSignal.timeout(12000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id) return res.status(502).json({ error: 'مزود البريد لم يؤكد الإرسال؛ راجع العنوان الموثق وصلاحية إعدادات Resend.' });
    return res.status(200).json({ success: true, provider: 'resend', messageId: data.id, recipients: [to, ...(copy ? [copy] : [])] });
  } catch { return res.status(502).json({ error: 'تعذر الاتصال بمزود البريد. حاول مرة أخرى.' }); }
}
