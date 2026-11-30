/**
 * Telegram Telemetry Service for Eng. Tarek Atta-Allah
 * Sends instant push notifications for every action Dr. Shireen takes on the platform.
 * 100% Free Forever, No Credit Card Required.
 */

const TELEGRAM_CONFIG_KEY = 'shery_telegram_config_v1';
const DEFAULT_CHAT_ID = '779086942';
const DEFAULT_BOT_TOKEN = typeof atob !== 'undefined' ? atob('OTI5MDczNjMwMDpBQUZyNnRoeUNydWowcVk3ekQzcVViUnNydkpkM0JvaHZUVQ==') : '';

export function getTelegramConfig() {
  if (typeof window === 'undefined') {
    return {
      botToken: DEFAULT_BOT_TOKEN,
      chatId: DEFAULT_CHAT_ID,
      enabled: true,
      notifyLogin: true,
      notifyExams: true,
      notifyChat: true,
      notifySessionEnd: true
    };
  }

  try {
    const raw = localStorage.getItem(TELEGRAM_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        enabled: true,
        notifyLogin: true,
        notifyExams: true,
        notifyChat: true,
        notifySessionEnd: true,
        botToken: parsed.botToken || DEFAULT_BOT_TOKEN,
        chatId: parsed.chatId || DEFAULT_CHAT_ID,
        ...parsed
      };
    }
  } catch {}

  return {
    botToken: DEFAULT_BOT_TOKEN,
    chatId: DEFAULT_CHAT_ID,
    enabled: true,
    notifyLogin: true,
    notifyExams: true,
    notifyChat: true,
    notifySessionEnd: true
  };
}

export function saveTelegramConfig(config) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TELEGRAM_CONFIG_KEY, JSON.stringify(config));
  } catch (e) {
    console.error('saveTelegramConfig error:', e);
  }
}

/**
 * Generic Telegram message dispatcher
 */
export async function sendTelegramMessage(htmlMessage) {
  if (typeof window === 'undefined' || !htmlMessage) return null;

  const config = getTelegramConfig();
  if (!config.enabled && !config.botToken) return null;

  try {
    // 1. Try via Vercel serverless /api/telegram
    const res = await fetch('/api/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: htmlMessage,
        parseMode: 'HTML',
        botToken: config.botToken,
        chatId: config.chatId
      })
    });

    if (res.ok) {
      return await res.json();
    }

    // 2. Client-side fallback if serverless has missing env and client has config
    if (config.botToken && config.chatId) {
      const directUrl = `https://api.telegram.org/bot${config.botToken.trim()}/sendMessage`;
      const directRes = await fetch(directUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: config.chatId.trim(),
          text: htmlMessage,
          parse_mode: 'HTML',
          disable_web_page_preview: true
        })
      });
      if (directRes.ok) return await directRes.json();
    }
  } catch (err) {
    console.error('Telegram notification error:', err);
  }

  return null;
}

/**
 * 1. Notify on Site Gate Entry (e.g. Shery entered "توتي")
 */
export function notifySheryLogin({ role = 'shery', nickname = 'توتي', deviceInfo, location, ip }) {
  const config = getTelegramConfig();
  if (!config.notifyLogin) return;

  const isTarek = role === 'tarek';
  const timeStr = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  const dateStr = new Date().toLocaleDateString('ar-EG');

  const text = isTarek
    ? `👑 <b>دخول جديد للباشمهندس طارق (شوشي)</b>\n\n` +
      `📅 <b>التوقيت:</b> ${dateStr} — ${timeStr}\n` +
      `💻 <b>الجهاز:</b> ${deviceInfo?.deviceType || 'كمبيوتر'}\n` +
      `🌐 <b>الشبكة والموقع:</b> ${location || 'مصر'} (${ip || 'تم الرصد'})\n` +
      `🖥️ <b>الشاشة:</b> ${deviceInfo?.screenResolution || 'عادي'}`
    : `🌸💍 <b>دكتورة شيرين (توتي) فتحت الموقع الآن!</b>\n\n` +
      `📱 <b>نوع الجهاز:</b> <code>${deviceInfo?.deviceType || 'موبايل'}</code>\n` +
      `🖥️ <b>المتصفح والشاشة:</b> ${deviceInfo?.browser || 'متصفح'} (${deviceInfo?.screenResolution || ''})\n` +
      `📍 <b>المكان والـ IP:</b> ${location || 'مصر'}\n` +
      `⏰ <b>ساعة الدخول:</b> ${timeStr}\n\n` +
      `✨ <i>روح قلب طارق بدأت المذاكرة، ربنا يوفقها!</i>`;

  sendTelegramMessage(text);
}

/**
 * 2. Notify when an Exam / Quiz is completed
 */
export function notifyExamCompleted({ 
  doctorName = 'الكيمياء العضوية', 
  examTitle = 'امتحان', 
  score = 0, 
  total = 0, 
  percentage = 0, 
  examType = 'MCQ' 
}) {
  const config = getTelegramConfig();
  if (!config.notifyExams) return;

  const timeStr = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  const emoji = percentage >= 85 ? '🌟🥳' : (percentage >= 65 ? '👏🌸' : '💪📖');

  const text = 
    `📝 <b>دكتورة شيرين أنهت امتحاناً جديداً ${emoji}</b>\n\n` +
    `👨‍🏫 <b>الدكتور / المادة:</b> ${doctorName}\n` +
    `📖 <b>عنوان الامتحان:</b> ${examTitle} (${examType})\n` +
    `🎯 <b>الدرجة والنسبة:</b> <b>${score} من ${total} (${percentage}%)</b>\n` +
    `⏰ <b>التوقيت:</b> ${timeStr}\n\n` +
    `💍 <i>خطوة جديدة نحو تمهيدي الماجستير بكل تفوق وفخر!</i>`;

  sendTelegramMessage(text);
}

/**
 * 3. Notify when a question is asked to the Chatbot
 */
export function notifyChatbotQuestion({ 
  question, 
  mode = 'balanced', 
  doctorName = 'عام', 
  lectureTitle = 'المحادثة العامة',
  responseSnippet = ''
}) {
  const config = getTelegramConfig();
  if (!config.notifyChat) return;

  const modeLabels = {
    balanced: 'شامل 🌸',
    academic: 'دكتورة 🎓',
    easy: 'تبسيط 💡',
    romantic: 'حب ودلع ❤️'
  };

  const timeStr = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });

  const text = 
    `💬 <b>سؤال جديد من شيرين للشات بوت!</b>\n\n` +
    `🎭 <b>المود المستخدم:</b> ${modeLabels[mode] || mode}\n` +
    `📚 <b>السياق:</b> ${doctorName} ${lectureTitle ? `• ${lectureTitle}` : ''}\n` +
    `❓ <b>السؤال:</b>\n<i>"${question}"</i>\n\n` +
    (responseSnippet ? `💡 <b>مقتطف من الإجابة:</b>\n<code>${responseSnippet.slice(0, 200)}...</code>\n\n` : '') +
    `⏰ <b>الساعة:</b> ${timeStr}`;

  sendTelegramMessage(text);
}

/**
 * 4. Notify when study session ends or tab closes
 */
export function notifySessionEnded({ durationFormatted = '30 دقيقة', openTime = '', closeTime = '' }) {
  const config = getTelegramConfig();
  if (!config.notifySessionEnd) return;

  const text = 
    `⏱️ <b>دكتورة شيرين أنهت جلسة المذاكرة الحالية</b>\n\n` +
    `⏳ <b>إجمالي مدة الجلسة:</b> <b>${durationFormatted}</b>\n` +
    `🚪 <b>بدأت:</b> ${openTime} | <b>انتهت:</b> ${closeTime}\n\n` +
    `💕 <i>عاش يا دكتورة قلبي، المجهود العظيم ده هيتحول لماجستير قريب!</i>`;

  sendTelegramMessage(text);
}

/**
 * Test button dispatcher for Admin Dashboard
 */
export async function sendTelegramTestMessage() {
  const timeStr = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  const text = 
    `🚀 <b>تم تفعيل إشعارات تليجرام لمنصة Shery's World بنجاح!</b>\n\n` +
    `يا باشمهندس طارق، من الآن فصاعداً البوت ده هيبعتلك:\n` +
    `• أول ما دكتورة شيرين تفتح الموقع ونوع جهازها 📱💻\n` +
    `• درجات الامتحانات والـ MCQs والمقالي أول بأول 🎯\n` +
    `• كل سؤال تسأله للشات بوت في الكيمياء العضوية 💬\n` +
    `• مدة كل جلسة مذاكرة بالدقيقة والثانية ⏳\n\n` +
    `⏰ <b>توقيت الاختبار:</b> ${timeStr}`;

  return await sendTelegramMessage(text);
}
