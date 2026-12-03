import nodemailer from 'nodemailer';
import { getRequestVisitor, isAllowedOrigin } from '../server/auth.js';
import { createHash } from 'node:crypto';
import { getPool } from '../server/database.js';
import { appendAudit } from '../server/audit.js';

const emailLimits = new Map();

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ error: 'مصدر الطلب غير مسموح.' });

  const visitor = getRequestVisitor(req);
  if (!visitor) return res.status(401).json({ error: 'سجل الدخول أولاً.' });
  const recordDelivery = async (provider, messageId) => {
    try {
      await appendAudit(getPool(), req, visitor, { id: 'email-' + createHash('sha256').update(provider + ':' + messageId).digest('hex'), type: 'email', action: 'email_sent', details: { provider, subject: req.body?.subject, messageId } });
      return true;
    } catch { return false; } // Delivery already happened; never invite a duplicate send.
  };

  // Option 1 (Primary): Gmail SMTP via Google App Password
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '').trim();
  const hasGmail = Boolean(gmailUser && gmailPass);

  // Option 2 (Fallback): Resend API
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim();
  const hasResend = Boolean(resendApiKey && resendFrom);

  const configured = hasGmail || hasResend;
  const provider = hasGmail ? 'gmail' : (hasResend ? 'resend' : null);
  const senderEmail = hasGmail ? gmailUser : (resendFrom || '');

  const sheryEmail = process.env.STUDY_EMAIL_TO?.trim() || 'shrieenabdella@gmail.com';
  const testEmail = process.env.STUDY_TEST_EMAIL?.trim() || 'tarekattallah0@gmail.com';
  const copy = process.env.STUDY_EMAIL_CC?.trim();

  if (req.method === 'GET') {
    if (!visitor.admin) return res.status(403).json({ error: 'دخول الإدارة مطلوب.' });
    return res.status(200).json({
      configured,
      provider,
      senderEmail,
      targetEmail: sheryEmail,
      testEmail,
      tarekEmail: copy || ''
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  let body = req.body;
  try {
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    return res.status(400).json({ error: 'بيانات الطلب غير صالحة.' });
  }
  body = body || {};

  if (body.type !== 'auto_exam_report' && !visitor.admin) {
    return res.status(403).json({ error: 'إرسال الرسائل المخصصة متاح لطارق من لوحة التحكم.' });
  }

  const isTestMode = Boolean(visitor.admin && body.recipientMode === 'test');
  const to = isTestMode ? testEmail : sheryEmail;
  const ccRecipient = !isTestMode && copy && copy !== to ? copy : null;

  if (!configured) {
    return res.status(503).json({
      error: 'الإرسال عبر الإيميل غير مفعل بعد: أضف GMAIL_USER و GMAIL_APP_PASSWORD في إعدادات السيرفر (Vercel Environment Variables) ثم أعد النشر.'
    });
  }

  const now = Date.now();
  for (const [key, entry] of emailLimits) if (entry.until < now) emailLimits.delete(key);
  const limit = emailLimits.get(visitor.id) || { count: 0, until: now + 3600000 };
  if (++limit.count > 30) {
    return res.status(429).json({ error: 'عدد رسائل البريد لهذه الجلسة وصل للحد؛ حاول لاحقاً.' });
  }
  emailLimits.set(visitor.id, limit);

  if (
    typeof body.subject !== 'string' ||
    body.subject.length > 300 ||
    (!body.html && !body.text) ||
    JSON.stringify(body).length > 150000
  ) {
    return res.status(400).json({ error: 'عنوان الرسالة أو المحتوى غير صالح.' });
  }

  const safeFromName = String(body.fromName || "منظومة ماجستير شيرين 🌸").replace(/["<>\r\n]/g, '');
  const recipients = [to, ...(ccRecipient ? [ccRecipient] : [])];

  // Dispatch via Gmail SMTP (Nodemailer)
  if (hasGmail) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass
        }
      });

      const info = await transporter.sendMail({
        from: `"${safeFromName}" <${gmailUser}>`,
        to,
        ...(ccRecipient ? { cc: ccRecipient } : {}),
        subject: body.subject,
        html: body.html || undefined,
        text: body.text || undefined
      });

      return res.status(200).json({
        success: true,
        auditStored: await recordDelivery('gmail', info.messageId),
        provider: 'gmail',
        messageId: info.messageId,
        senderEmail: gmailUser,
        recipients,
        isTestMode
      });
    } catch (error) {
      console.error('Gmail SMTP send error:', error);
      const isAuthError = error?.code === 'EAUTH' || error?.responseCode === 535;
      return res.status(502).json({
        error: isAuthError
          ? 'فشل تسجيل الدخول لـ Gmail: تأكد من صحة GMAIL_USER وكلمة مرور التطبيق (App Password المكونة من 16 حرفاً) في إعدادات السيرفر.'
          : 'تعذر إرسال الإيميل عبر Gmail حالياً؛ راجع الإعدادات وحاول مرة أخرى.'
      });
    }
  }

  // Fallback: Dispatch via Resend API
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: `${safeFromName} <${resendFrom}>`,
        to: [to],
        ...(ccRecipient ? { cc: [ccRecipient] } : {}),
        subject: body.subject,
        html: body.html || undefined,
        text: body.text || undefined
      }),
      signal: AbortSignal.timeout(12000)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.id) {
      return res.status(502).json({ error: 'مزود البريد لم يؤكد الإرسال؛ راجع العنوان الموثق وصلاحية إعدادات Resend.' });
    }
    return res.status(200).json({
      success: true,
      auditStored: await recordDelivery('resend', data.id),
      provider: 'resend',
      messageId: data.id,
      senderEmail: resendFrom,
      recipients,
      isTestMode
    });
  } catch {
    return res.status(502).json({ error: 'تعذر الاتصال بمزود البريد. حاول مرة أخرى.' });
  }
}
