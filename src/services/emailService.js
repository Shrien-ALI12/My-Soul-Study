import { trackActivity } from './auditService.js';
import { apiFetch } from './apiTransport.js';
/**
 * Email Service for Shery's World
 * Dispatches automated study reports and custom platform messages to Dr. Shireen (shrieenabdella@gmail.com).
 * Messages appear as official automated system notifications from the platform.
 */

const STORAGE_KEY_CONFIG = 'shery_email_config_v2';
const STORAGE_KEY_LOGS = 'shery_email_sent_logs_v2';

export const DEFAULT_EMAIL_CONFIG = {
  targetEmail: 'shrieenabdella@gmail.com',
  tarekEmail: '',
  autoExamReports: true,
  fromName: 'منظومة ماجستير شيرين 🌸'
};

export function getEmailConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (saved) {
      const config = { ...DEFAULT_EMAIL_CONFIG, ...JSON.parse(saved) };
      delete config.resendApiKey;
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
      return config;
    }
  } catch (e) {
    console.error('Error reading email config:', e);
  }
  return DEFAULT_EMAIL_CONFIG;
}

export function saveEmailConfig(newConfig) {
  try {
    const merged = { ...getEmailConfig(), ...newConfig };
    delete merged.resendApiKey;
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(merged));
    return merged;
  } catch (e) {
    console.error('Error saving email config:', e);
    return DEFAULT_EMAIL_CONFIG;
  }
}

export function getSentEmailLogs() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LOGS);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.error('Error reading sent email logs:', e);
    return [];
  }
}

function addSentEmailLog(logEntry) {
  try {
    const logs = getSentEmailLogs();
    const updated = [{
      id: `email-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      dateStr: new Date().toLocaleDateString('ar-EG', { dateStyle: 'full' }),
      timeStr: new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }),
      ...logEntry
    }, ...logs].slice(0, 50); // keep last 50 logs

    localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(updated));
  } catch (e) {
    console.error('Error adding sent email log:', e);
  }
}

/**
 * Builds a luxurious, responsive HTML email template
 * Designed to look like an official, automated platform notification
 */
export function escapeEmailText(value) { return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
export function emailTextToHtml(value) { return escapeEmailText(value).replace(/\n/g, '<br>'); }

export function buildSystemEmailHtml({
  title = 'إشعار أكاديمي من المنظومة',
  subtitle = 'تمهيدي ماجستير الكيمياء العضوية • كلية العلوم',
  headline = 'مرحباً دكتورة شيرين 🌸',
  messageHtml = '',
  stats = null, // { score, maxMarks, percentage, examTitle, doctorName }
  customNote = '',
  badge = 'إشعار صادر عن منظومة المتابعة الذكية'
}) {
  title = escapeEmailText(title);subtitle = escapeEmailText(subtitle);headline = escapeEmailText(headline);customNote = escapeEmailText(customNote);badge = escapeEmailText(badge);
  if (stats) stats = Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, escapeEmailText(value)]));
  return `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #fdf2f4;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      direction: rtl;
      text-align: right;
      color: #334155;
    }
    .wrapper {
      width: 100%;
      background-color: #fdf2f4;
      padding: 30px 15px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 24px;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(236, 72, 153, 0.12);
      border: 1px solid #fbcfe8;
    }
    .header {
      background: linear-gradient(135deg, #ec4899 0%, #f43f5e 50%, #a855f7 100%);
      padding: 35px 25px;
      text-align: center;
      color: #ffffff;
    }
    .header h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 900;
      letter-spacing: -0.5px;
    }
    .header p {
      margin: 6px 0 0;
      font-size: 13px;
      opacity: 0.9;
    }
    .content {
      padding: 30px 25px;
    }
    .greeting {
      font-size: 18px;
      font-weight: 800;
      color: #1e293b;
      margin-bottom: 16px;
    }
    .card-box {
      background-color: #fff1f2;
      border: 1px solid #fecdd3;
      border-radius: 16px;
      padding: 20px;
      margin: 20px 0;
      color: #475569;
      line-height: 1.8;
      font-size: 14px;
    }
    .stats-grid {
      display: table;
      width: 100%;
      margin: 20px 0;
      border-collapse: separate;
      border-spacing: 8px;
    }
    .stat-cell {
      display: table-cell;
      width: 33.33%;
      background-color: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 14px;
      text-align: center;
    }
    .stat-val {
      font-size: 20px;
      font-weight: 900;
      color: #db2777;
      display: block;
    }
    .stat-lbl {
      font-size: 11px;
      color: #64748b;
      font-weight: bold;
      margin-top: 4px;
      display: block;
    }
    .tarek-signature {
      background: linear-gradient(to right, #fdf2f8, #fdf4ff);
      border-right: 4px solid #ec4899;
      padding: 16px;
      border-radius: 12px;
      margin-top: 25px;
      font-size: 13px;
      color: #4a044e;
      line-height: 1.6;
    }
    .badge {
      display: inline-block;
      background-color: #fce7f3;
      color: #be185d;
      font-size: 11px;
      font-weight: bold;
      padding: 4px 12px;
      border-radius: 20px;
      margin-bottom: 15px;
    }
    .footer {
      background-color: #f8fafc;
      border-top: 1px solid #f1f5f9;
      padding: 20px;
      text-align: center;
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      
      <!-- Top Banner Header -->
      <div class="header">
        <h1>Shery's World 🌸</h1>
        <p>${subtitle}</p>
      </div>

      <!-- Main Body -->
      <div class="content">
        <span class="badge">${badge}</span>
        
        <div class="greeting">${headline}</div>

        ${messageHtml ? `<div class="card-box">${messageHtml}</div>` : ''}

        ${stats ? `
        <div style="background-color: #faf5ff; border: 1px solid #e9d5ff; border-radius: 16px; padding: 18px; margin: 15px 0;">
          <strong style="color: #6b21a8; font-size: 14px; display: block; margin-bottom: 10px;">📊 تفاصيل الاختبار المنجز:</strong>
          <div style="font-size: 13px; color: #334155; margin-bottom: 8px;">
            • <strong>المادة / المحاضرة:</strong> ${stats.doctorName || ''} — ${stats.examTitle || ''}
          </div>
          <table class="stats-grid">
            <tr>
              <td class="stat-cell">
                <span class="stat-val">${stats.score}</span>
                <span class="stat-lbl">الدرجة المحصلة</span>
              </td>
              <td class="stat-cell">
                <span class="stat-val">${stats.maxMarks}</span>
                <span class="stat-lbl">الدرجة العظمى</span>
              </td>
              <td class="stat-cell">
                <span class="stat-val">%${stats.percentage}</span>
                <span class="stat-lbl">النسبة المئوية</span>
              </td>
            </tr>
          </table>
        </div>
        ` : ''}

        ${customNote ? `
        <div class="tarek-signature">
          <strong>💖 رسالة تشجيعية من حبيبك طارق:</strong><br>
          "${customNote}"<br>
          <span style="font-size: 11px; color: #db2777; font-weight: bold; margin-top: 6px; display: block;">حبيبك ومهندسك طارق 💍</span>
        </div>
        ` : ''}
      </div>

      <!-- Footer -->
      <div class="footer">
        هذا الإشعار تلقائي من منصة <strong>Shery's World</strong> لمتابعة ودعم دكتورة شيرين في تمهيدي الماجستير.<br>
        تم التطوير بكل الحب لدكتورة الكيمياء العضوية 🧪❤️
      </div>

    </div>
  </div>
</body>
</html>
  `.trim();
}

export async function getEmailServerStatus() {
  const response = await apiFetch('/api/send-email', { credentials: 'same-origin', signal: AbortSignal.timeout(10000) });
  const data = await response.json();
  if (!response.ok) throw Error(data.error || 'تعذر فحص إعدادات الإيميل.');
  return data;
}

/**
 * Dispatches an email via the serverless API endpoint
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  fromName,
  type = 'custom',
  recipientMode = 'shery'
}) {
  const config = getEmailConfig();
  const recipient = to || config.targetEmail || 'shrieenabdella@gmail.com';

  const payload = {
    to: recipient,
    tarekEmail: config.tarekEmail,
    subject: subject || 'إشعار متابعة من منصة Shery\'s World 🌸',
    html: html,
    text: text || '',
    fromName: fromName || config.fromName || 'منظومة ماجستير شيرين 🌸',
    type,
    recipientMode
  };

  try {
    const res = await apiFetch('/api/send-email', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || "لم يتم تأكيد إرسال الإيميل.");

    const logEntry = {
      type: type,
      recipient: data.recipients?.[0] || recipient,
      subject: payload.subject,
      success: Boolean(data.success),
      provider: data.provider || 'unknown',
      previewText: text || 'تم إرسال إشعار HTML رسمي'
    };

    addSentEmailLog(logEntry);
    trackActivity("action", { action: "email_sent", subject: payload.subject, recipient: data.recipients?.[0] || recipient, type });
    return data;
  } catch (err) {
    console.error('Failed to send email via API:', err);
    addSentEmailLog({
      type: type,
      recipient: recipient,
      subject: payload.subject,
      success: false,
      error: err.message,
      previewText: text || ''
    });
    throw err;
  }
}

/**
 * Sends an automated exam progress report when Dr. Shireen completes an exam
 */
export async function sendAutomaticExamReport({
  doctorName,
  examTitle,
  examType = 'MCQ',
  score,
  maxMarks,
  percentage,
  tarekFeedback = ''
}) {
  const config = getEmailConfig();
  if (!config.autoExamReports) {
    return null; // Disabled by Tarek in settings
  }

  const subject = `🌸 تقرير إنجاز أكاديمي: نتيجة امتحان ${doctorName} (%${percentage})`;
  
  const headline = percentage >= 85 
    ? 'ما شاء الله.. إنجاز مشرف وتفوق ممتاز يا دكتورة شيرين! 🌟' 
    : 'عاش يا دكتورة قلبي.. تقييم خطوة جديدة في المذاكرة! 🌸';

  const messageHtml = `
    رصدت منظومة المتابعة الذكية إنهاءك لاختبار <strong>${escapeEmailText(examTitle)}</strong> في مادة <strong>${escapeEmailText(doctorName)}</strong> بنجاح.<br>
    النسبة المحققة: <strong>%${percentage}</strong> بمجموع درجات <strong>${score} من ${maxMarks}</strong>.<br>
    استمري بهذا الشغف والتركيز، خطوة تلو الأخرى نحو رسالة الماجستير بتفوق!
  `;

  const html = buildSystemEmailHtml({
    title: subject,
    headline: headline,
    messageHtml: messageHtml,
    stats: {
      doctorName,
      examTitle,
      score,
      maxMarks,
      percentage
    },
    customNote: tarekFeedback || 'فخور بيكي وبشطارتك يا روح قلبي.. خطوة جديدة في مشوار الماجستير وأنا في ضهرك دايماً 💍',
    badge: `إشعار إنجاز اختبار • ${examType}`
  });

  return sendEmail({
    to: config.targetEmail,
    subject: subject,
    html: html,
    text: `تقرير إنجاز: نتيجة امتحان ${doctorName} - الدرجة ${score}/${maxMarks} (%${percentage})`,
    type: 'auto_exam_report'
  });
}

/**
 * Sends a custom message authored by Tarek, formatted as an automated system email
 */
export async function sendCustomSystemMessage({
  subject,
  messageText,
  headline = 'مرحباً دكتورة شيرين 🌸',
  badge = 'إشعار صادر عن منظومة المتابعة الأكاديمية',
  recipientMode = 'shery',
  targetEmail = null
}) {
  const config = getEmailConfig();
  const emailSubject = subject || '🌸 إشعار متابعة أكاديمية — منصة Shery\'s World';

  const html = buildSystemEmailHtml({
    title: emailSubject,
    headline: headline,
    messageHtml: emailTextToHtml(messageText),
    badge: badge
  });

  return sendEmail({
    to: targetEmail || config.targetEmail,
    subject: emailSubject,
    html: html,
    text: messageText,
    type: recipientMode === 'test' ? 'test_tarek_email' : 'custom_tarek_message',
    recipientMode
  });
}
