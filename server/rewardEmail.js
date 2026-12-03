import nodemailer from 'nodemailer';

export function rewardMailConfigured() {
  return Boolean((process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()) ||
    (process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim()));
}
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export async function sendRewardEmail(receipt) {
  if (!rewardMailConfigured()) throw Error('Email is not configured');
  const to = process.env.STUDY_EMAIL_TO?.trim() || 'shrieenabdella@gmail.com';
  const cc = process.env.STUDY_EMAIL_CC?.trim() || process.env.STUDY_TEST_EMAIL?.trim() || 'tarekattallah0@gmail.com';
  const subject = `🎁 تأكيد استلام مكافأتك: ${receipt.title}`;
  const activities = receipt.activities.map(item => `${item.label}${item.context?.title ? ` — ${item.context.title}` : ''}: ${item.points} نقطة${item.context?.detail ? `\n${item.context.detail}` : ''}`).join('\n');
  const text = `يا شيري، اتسجل استلامك للمكافأة بنجاح ❤️\n${receipt.title}\nالنوع: ${receipt.kind === 'wheel' ? 'هدية عجلة الحظ' : 'مكافأة بالنقاط'}\n${receipt.description}\nالنقاط المستخدمة: ${receipt.cost}\nالرصيد قبل الاستلام: ${receipt.pointsBefore}\nالرصيد بعد الاستلام: ${receipt.pointsAfter}\nسبب الاستحقاق:\n${activities}\nرقم الاستلام: ${receipt.id}\nوقت الاستلام: ${new Date(receipt.claimedAt).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}\nطارق استلم نسخة ببيانات مكافأتك لترتيب تنفيذ الهدية.`;
  const html = `<html lang="ar" dir="rtl"><body style="font-family:Tahoma,sans-serif;background:#fff1f2;padding:24px"><main style="max-width:600px;margin:auto;background:white;border-radius:20px;padding:24px"><h1 style="color:#db2777">مبروك مكافأتك يا شيري 🎁</h1><p style="white-space:pre-line;line-height:1.9">${escape(text)}</p></main></body></html>`;
  if (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()) {
    const user = process.env.GMAIL_USER.trim();
    const transport = nodemailer.createTransport({ service: 'gmail', connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
      auth: { user, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') } });
    const info = await transport.sendMail({ from: `"مكافآت شيري 🎁" <${user}>`, to, ...(cc !== to ? { cc } : {}), subject, text, html,
      messageId: `<reward-${receipt.id}@${user.split('@')[1]}>` });
    if (info.rejected?.length || !info.accepted?.length) throw Error('Reward email recipients rejected');
    return info.messageId;
  }
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(12000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`, 'Content-Type': 'application/json', 'Idempotency-Key': `reward-${receipt.id}` },
    body: JSON.stringify({ from: `مكافآت شيري <${process.env.RESEND_FROM_EMAIL.trim()}>`, to: [to], ...(cc !== to ? { cc: [cc] } : {}), subject, text, html }) });
  const result = await response.json();
  if (!response.ok || !result.id) throw Error('Reward email rejected');
  return result.id;
}
