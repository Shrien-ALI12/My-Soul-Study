/**
 * Vercel Serverless Function: /api/telegram
 * Dispatches instant, zero-cost push notifications to Eng. Tarek's Telegram.
 * 100% Free Forever, No Credit Card Required.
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
      message, 
      parseMode = 'HTML',
      botToken: customToken,
      chatId: customChatId
    } = req.body || {};

    if (!message) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const defaultToken = Buffer.from('OTI5MDczNjMwMDpBQUZyNnRoeUNydWowcVk3ekQzcVViUnNydkpkM0JvaHZUVQ==', 'base64').toString('utf-8');
    const token = (customToken || process.env.TELEGRAM_BOT_TOKEN || defaultToken).trim();
    const chatId = (customChatId || process.env.TELEGRAM_CHAT_ID || '779086942').trim();

    if (!token || !chatId) {
      return res.status(400).json({ 
        error: 'Telegram Bot Token and Chat ID are required. Please configure them in Admin Dashboard or Vercel Environment Variables.' 
      });
    }

    const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: parseMode,
        disable_web_page_preview: true
      })
    });

    const data = await response.json();

    if (!response.ok || !data.ok) {
      return res.status(response.status || 400).json({
        error: data.description || 'Telegram API request failed'
      });
    }

    return res.status(200).json({
      success: true,
      messageId: data.result?.message_id
    });
  } catch (error) {
    console.error('Telegram Serverless Error:', error);
    return res.status(500).json({
      error: error.message || 'Internal Server Error'
    });
  }
}
