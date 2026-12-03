import nodemailer from 'nodemailer';
import { rewardMailConfigured } from './rewardEmail.js';

export const directMessageEmailConfigured = rewardMailConfigured;
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export async function sendDirectMessageEmail(message) {
  if (!directMessageEmailConfigured()) throw Error('Email is not configured');
  const sender = message.sender_role === 'tarek' ? 'طارق' : 'شيرين';
  const to = message.sender_role === 'tarek'
    ? (process.env.STUDY_EMAIL_TO?.trim() || 'shrieenabdella@gmail.com')
    : (process.env.STUDY_MESSAGE_EMAIL_TO?.trim() || process.env.STUDY_EMAIL_CC?.trim() || process.env.STUDY_TEST_EMAIL?.trim() || 'tarekattallah0@gmail.com');
  const subject = `💌 رسالة جديدة من ${sender} من الموقع`;
  const link = 'https://my-soul-study.vercel.app/?messages=open';
  const text = `${sender} بعت رسالة ليك من الموقع:\n\n${message.body}\n\nوقت الرسالة: ${new Date(message.created_at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}\n\nعشان ترد عليها، افتح المحادثة داخل الموقع:\n${link}\n\nالرد على الإيميل نفسه مش هيظهر في محادثة الموقع.`;
  const html = `<html lang="ar" dir="rtl"><body style="font-family:Tahoma,sans-serif;background:#fff7fa;padding:24px"><main style="max-width:600px;margin:auto;background:white;border-radius:20px;padding:24px"><h1 style="color:#9d174d;font-size:22px">رسالة من ${sender} 💌</h1><p style="white-space:pre-wrap;line-height:1.9">${escape(message.body)}</p><a href="${link}" style="display:inline-block;background:#9d174d;color:white;padding:12px 20px;border-radius:12px;text-decoration:none">افتح المحادثة ورد عليها</a><p style="font-size:12px;color:#526176">الرد على الإيميل نفسه مش هيظهر في محادثة الموقع.</p></main></body></html>`;
  if (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()) {
    const user = process.env.GMAIL_USER.trim();
    const transport = nodemailer.createTransport({ service: 'gmail', connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
      auth: { user, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') } });
    const result = await transport.sendMail({ from: `"رسائل شيري وطارق 💌" <${user}>`, to, subject, text, html, messageId: `<direct-message-${message.id}@${user.split('@')[1]}>` });
    if (result.rejected?.length || !result.accepted?.length) throw Error('Message notification rejected');
    return result.messageId;
  }
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(12000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`, 'Content-Type': 'application/json', 'Idempotency-Key': `direct-message-${message.id}` },
    body: JSON.stringify({ from: `رسائل شيري وطارق <${process.env.RESEND_FROM_EMAIL.trim()}>`, to: [to], subject, text, html }) });
  const result = await response.json();
  if (!response.ok || !result.id) throw Error('Message notification rejected');
  return result.id;
}
