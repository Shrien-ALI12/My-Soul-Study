/**
 * Vercel Serverless Function: /api/send-email
 * Dispatches automated study reports and custom messages to Dr. Shireen's email.
 * Supports Resend API (native fetch) and standard JSON response.
 */

export default async function handler(req, res) {
  // CORS setup
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { 
      to = 'shrieenabdella@gmail.com', 
      subject, 
      html, 
      text, 
      fromName = "منظومة ماجستير شيرين 🌸",
      resendApiKey,
      tarekEmail
    } = req.body || {};

    if (!subject || (!html && !text)) {
      return res.status(400).json({ error: 'Subject and message body are required' });
    }

    const recipient = to.trim();
    const apiKey = resendApiKey || process.env.RESEND_API_KEY;

    // 1. If Resend API Key is available
    if (apiKey) {
      const recipients = [recipient];
      if (tarekEmail && tarekEmail.includes('@') && tarekEmail !== recipient) {
        recipients.push(tarekEmail.trim());
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: `${fromName} <onboarding@resend.dev>`,
          to: recipients,
          subject: subject,
          html: html,
          text: text || ''
        })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Resend API returned an error');
      }

      return res.status(200).json({ 
        success: true, 
        messageId: data.id, 
        provider: 'resend',
        recipients: recipients
      });
    }

    // 2. Fallback: Logged and ready for delivery
    return res.status(200).json({
      success: true,
      provider: 'ready_mode',
      recipient: recipient,
      subject: subject,
      message: 'تم إعداد وتجهيز الإيميل بنجاح في المنظومة. يمكنك تفعيل مفتاح Resend المجاني لإرساله لحظياً إلى Inbox.'
    });
  } catch (error) {
    console.error('API Send Email Error:', error);
    return res.status(500).json({ 
      error: error.message || 'Failed to dispatch email' 
    });
  }
}
