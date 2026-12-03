import nodemailer from 'nodemailer';

export function rewardMailConfigured() {
  return Boolean((process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()) ||
    (process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim()));
}
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export function buildRewardTicketHtml(receipt) {
  const ticketCode = escape(receipt.ticketCode || `SH-${String(receipt.id || '').slice(0, 8).toUpperCase()}`);
  const title = escape(receipt.title);
  const description = escape(receipt.description || 'هدية خاصة من طارق لدكتورة قلبه شيرين.');
  const kindLabel = receipt.kind === 'wheel' ? 'هدية عجلة الحظ 🎡' : 'مكافأة بنقاط المذاكرة 💖';
  const claimedAt = escape(new Date(receipt.claimedAt).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' }));
  const cost = Number(receipt.cost) || 0;
  const pointsAfter = Number(receipt.pointsAfter) || 0;
  const activitiesHtml = (receipt.activities || []).map(item => {
    const label = escape(item.label);
    const ctxTitle = item.context?.title ? ` — <strong>${escape(item.context.title)}</strong>` : '';
    const pts = item.points > 0 ? ` <span style="color:#b11457;font-weight:bold">(${item.points} نقطة)</span>` : '';
    const detail = item.context?.detail ? `<div style="color:#6b5468;font-size:12px;margin-top:2px">${escape(item.context.detail)}</div>` : '';
    return `<li style="margin-bottom:6px;line-height:1.7">${label}${ctxTitle}${pts}${detail}</li>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>تذكرة هدية لشيري 🎟️</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#fff5f3;font-family:Tahoma,'Segoe UI',Arial,sans-serif;color:#3b2a3a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;">
    <tr>
      <td>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#ffffff;border:2px solid #f4cfd8;border-radius:24px;overflow:hidden;box-shadow:0 12px 32px rgba(177,20,87,0.12);">
          <!-- Ticket Top Stub Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#b11457 0%,#b6113a 55%,#7e22ce 100%);background-color:#b11457;padding:24px 24px 20px;text-align:center;color:#ffffff;">
              <div style="display:inline-block;padding:5px 14px;border-radius:999px;background:rgba(0,0,0,0.22);font-size:11px;font-weight:bold;letter-spacing:0.6px;margin-bottom:10px;">
                🎟️ تذكرة هدية رسمية • VIP GIFT TICKET
              </div>
              <h1 style="margin:0;font-size:24px;line-height:1.4;font-weight:900;color:#ffffff;">
                مبروك هديتك يا دكتورة شيرين! 🎁💍
              </h1>
              <p style="margin:6px 0 0;font-size:13px;color:#fce7f3;">
                تذكرة معتمدة من عالم شيري وطارق • جاهزة للتنفيذ الفوري
              </p>
            </td>
          </tr>

          <!-- Ticket Spotlight: What She Won -->
          <tr>
            <td style="padding:24px 24px 16px;">
              <div style="background:#fff0f5;border:2px dashed #b11457;border-radius:18px;padding:20px;text-align:center;">
                <div style="font-size:12px;font-weight:bold;color:#9d174d;margin-bottom:8px;">
                  ✨ الهدية اللي كسبتيها ✨
                </div>
                <div style="font-size:22px;font-weight:900;color:#3b2a3a;line-height:1.5;margin-bottom:8px;">
                  ${title}
                </div>
                <div style="font-size:14px;color:#4d3a4c;line-height:1.7;">
                  ${description}
                </div>
              </div>
            </td>
          </tr>

          <!-- Perforated Divider -->
          <tr>
            <td style="padding:4px 20px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="border-top:2px dashed #f4cfd8;font-size:1px;line-height:1px;">&nbsp;</td>
                  <td width="160" style="text-align:center;font-size:11px;font-weight:bold;color:#9d174d;white-space:nowrap;padding:0 8px;">
                    ✂️ كود التذكرة: <span dir="ltr" style="font-family:monospace;">#${ticketCode}</span>
                  </td>
                  <td style="border-top:2px dashed #f4cfd8;font-size:1px;line-height:1px;">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Ticket Metadata Grid -->
          <tr>
            <td style="padding:16px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#fff5f3;border:1px solid #f4cfd8;border-radius:16px;">
                <tr>
                  <td width="50%" style="padding:12px 14px;border-bottom:1px solid #f4cfd8;border-left:1px solid #f4cfd8;">
                    <div style="font-size:11px;color:#6b5468;">نوع التذكرة</div>
                    <div style="font-size:13px;font-weight:bold;color:#3b2a3a;margin-top:2px;">${kindLabel}</div>
                  </td>
                  <td width="50%" style="padding:12px 14px;border-bottom:1px solid #f4cfd8;">
                    <div style="font-size:11px;color:#6b5468;">النقاط المصروفة</div>
                    <div style="font-size:13px;font-weight:bold;color:#9d174d;margin-top:2px;">${cost} نقطة حب</div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="padding:12px 14px;border-left:1px solid #f4cfd8;">
                    <div style="font-size:11px;color:#6b5468;">رصيدك المتبقي</div>
                    <div style="font-size:13px;font-weight:bold;color:#065f46;margin-top:2px;">${pointsAfter} نقطة</div>
                  </td>
                  <td width="50%" style="padding:12px 14px;">
                    <div style="font-size:11px;color:#6b5468;">وقت الإصدار</div>
                    <div style="font-size:12px;font-weight:bold;color:#3b2a3a;margin-top:2px;">${claimedAt}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Earned Activities -->
          ${activitiesHtml ? `
          <tr>
            <td style="padding:0 24px 16px;">
              <div style="background:#ffffff;border:1px solid #f4cfd8;border-radius:14px;padding:14px 16px;">
                <div style="font-size:12px;font-weight:bold;color:#7e22ce;margin-bottom:8px;">
                  🌟 سبب الاستحقاق ومجهودك الرائع:
                </div>
                <ul style="margin:0;padding-right:18px;font-size:13px;color:#4d3a4c;">
                  ${activitiesHtml}
                </ul>
              </div>
            </td>
          </tr>` : ''}

          <!-- Ticket Footer / Stamp -->
          <tr>
            <td style="background:#fff0ef;border-top:1px solid #f4cfd8;padding:16px 24px;text-align:center;">
              <div style="font-size:13px;font-weight:bold;color:#9d174d;line-height:1.7;">
                صادرة بكل الحب من الباشمهندس طارق لروح قلبه دكتورة شيرين 👑❤️
              </div>
              <div style="font-size:11px;color:#6b5468;margin-top:4px;">
                طارق استلم نسخة من التذكرة دي فوراً عشان يرتبلك هديتك وينفذهالك من عيونه 💍✨
              </div>
              <div style="font-size:10px;color:#6b5468;margin-top:6px;font-family:monospace;" dir="ltr">
                ID: ${escape(receipt.id)}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendRewardEmail(receipt) {
  if (!rewardMailConfigured()) throw Error('Email is not configured');
  const to = process.env.STUDY_EMAIL_TO?.trim() || 'shrieenabdella@gmail.com';
  const cc = process.env.STUDY_EMAIL_CC?.trim() || process.env.STUDY_TEST_EMAIL?.trim() || 'tarekattallah0@gmail.com';
  const ticketCode = receipt.ticketCode || `SH-${String(receipt.id || '').slice(0, 8).toUpperCase()}`;
  const subject = `🎟️ تذكرة هديتك يا شيري: ${receipt.title}`;
  const activities = receipt.activities.map(item => `${item.label}${item.context?.title ? ` — ${item.context.title}` : ''}: ${item.points} نقطة${item.context?.detail ? `\n${item.context.detail}` : ''}`).join('\n');
  const text = `🎟️ تذكرة هدية رسمية • كود #${ticketCode}\nيا شيري، مبروك هديتك يا روح قلبي ❤️\nالهدية: ${receipt.title}\nالنوع: ${receipt.kind === 'wheel' ? 'هدية عجلة الحظ' : 'مكافأة بالنقاط'}\n${receipt.description}\nالنقاط المستخدمة: ${receipt.cost}\nالرصيد قبل الاستلام: ${receipt.pointsBefore}\nالرصيد بعد الاستلام: ${receipt.pointsAfter}\nسبب الاستحقاق:\n${activities}\nرقم الاستلام: ${receipt.id}\nوقت الاستلام: ${new Date(receipt.claimedAt).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}\nطارق استلم نسخة من التذكرة لترتيب تنفيذ الهدية.`;
  const html = buildRewardTicketHtml(receipt);
  if (process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()) {
    const user = process.env.GMAIL_USER.trim();
    const transport = nodemailer.createTransport({ service: 'gmail', connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
      auth: { user, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') } });
    const info = await transport.sendMail({ from: `"تذاكر هدايا شيري 🎟️" <${user}>`, to, ...(cc !== to ? { cc } : {}), subject, text, html,
      messageId: `<reward-${receipt.id}@${user.split('@')[1]}>` });
    if (info.rejected?.length || !info.accepted?.length) throw Error('Reward email recipients rejected');
    return info.messageId;
  }
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(12000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY.trim()}`, 'Content-Type': 'application/json', 'Idempotency-Key': `reward-${receipt.id}` },
    body: JSON.stringify({ from: `تذاكر هدايا شيري <${process.env.RESEND_FROM_EMAIL.trim()}>`, to: [to], ...(cc !== to ? { cc: [cc] } : {}), subject, text, html }) });
  const result = await response.json();
  if (!response.ok || !result.id) throw Error('Reward email rejected');
  return result.id;
}
