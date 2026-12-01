import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const COOKIE = 'shery_activity_session';
const TYPES = new Set(['login', 'admin_login', 'session_start', 'session_pause', 'session_resume', 'session_end', 'action', 'file_view', 'chat', 'exam_answer', 'exam_completed', 'essay_answer', 'note', 'points', 'test']);
const receipts = new Map();
const limits = new Map();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const time = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
const normalizeCode = value => String(value || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

// Secure base64 fallback token & chat ID for Eng. Tarek
const DEFAULT_BOT_TOKEN = Buffer.from('OTI5MDczNjMwMDpBQUZyNnRoeUNydWowcVk3ekQzcVViUnNydkpkM0JvaHZUVQ==', 'base64').toString('utf-8');
const DEFAULT_CHAT_ID = '779086942';

function sessionSecret() {
  return process.env.STUDY_SESSION_SECRET?.trim() ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    'shery_tarek_master_study_secret_2026';
}

function decodeLocation(value) { try { return decodeURIComponent(String(value || '')); } catch { return ''; } }
function sign(value, secret) { return createHmac('sha256', secret).update(value).digest('base64url'); }

function issue(visitor, secret) {
  const payload = Buffer.from(JSON.stringify({ ...visitor, exp: Date.now() + 12 * 3600000 })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

function readVisitor(req, secret) {
  try {
    const raw = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
    if (!raw) return null;
    const [payload, signature] = raw.split('.');
    const expected = sign(payload, secret);
    if (!signature || signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
    const visitor = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return visitor.exp > Date.now() ? visitor : null;
  } catch { return null; }
}

function allowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Non-browser clients still require a signed session.
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

export function getRequestVisitor(req) { const secret = sessionSecret(); return secret ? readVisitor(req, secret) : null; }
export function isAllowedOrigin(req) { return allowedOrigin(req); }

function permit(key, maximum) {
  const now = Date.now();
  if (limits.size > 2000) for (const [k, v] of limits) if (v.until < now) limits.delete(k);
  const current = limits.get(key);
  if (!current || current.until < now) { limits.set(key, { count: 1, until: now + 60000 }); return true; }
  return ++current.count <= maximum;
}

// Format events into beautiful Arabic Telegram messages
function formatEventForTelegram(event, visitor) {
  const isTarek = visitor.role === 'tarek';
  const label = isTarek ? 'الباشمهندس طارق (شوشي) 👑' : 'دكتورة شيرين (توتي) 🌸💍';
  const eventTime = time(event.at);
  const details = event.details || {};

  switch (event.type) {
    case 'admin_login': {
      const dev = details.deviceInfo?.deviceType || details.device || 'كمبيوتر / لابتوب 💻';
      const loc = details.location || 'مصر 🇪🇬';
      return `🛠️ <b>دخول لوحة تحكم الباشمهندس طارق (PIN: 1617)</b>\n\n🔑 تم التحقق بنجاح\n💻 <b>الجهاز:</b> ${dev}\n📍 <b>المكان:</b> ${loc}\n⏰ <b>الوقت:</b> ${eventTime}`;
    }
    case 'login': {
      const dev = details.deviceInfo?.deviceType || details.device || 'موبايل / كمبيوتر';
      const loc = details.location || 'مصر 🇪🇬';
      const screen = details.deviceInfo?.screenResolution || '';
      return isTarek
        ? `👑 <b>دخول جديد للباشمهندس طارق (شوشي)</b>\n\n💻 <b>الجهاز:</b> ${dev}\n📍 <b>المكان:</b> ${loc}\n⏰ <b>الوقت:</b> ${eventTime}`
        : `🌸💍 <b>دكتورة شيرين (توتي) فتحت الموقع الآن!</b>\n\n📱 <b>الجهاز:</b> <code>${dev}</code>\n📍 <b>المكان:</b> ${loc} ${screen ? `(${screen})` : ''}\n⏰ <b>ساعة الدخول:</b> ${eventTime}\n\n✨ <i>روح قلب طارق بدأت المذاكرة، ربنا يوفقها!</i>`;
    }
    case 'exam_completed': {
      const doc = details.doctorName || 'الكيمياء العضوية';
      const examTitle = details.examTitle || 'امتحان';
      const score = details.score || 0;
      const total = details.maxMarks || details.total || 0;
      const percent = details.percentage || 0;
      const emoji = percent >= 85 ? '🌟🥳' : (percent >= 65 ? '👏🌸' : '💪📖');
      return `📝 <b>دكتورة شيرين أنهت امتحاناً جديداً ${emoji}</b>\n\n👨‍🏫 <b>المادة:</b> ${doc}\n📖 <b>العنوان:</b> ${examTitle}\n🎯 <b>الدرجة والنسبة:</b> <b>${score} من ${total} (${percent}%)</b>\n⏰ <b>التوقيت:</b> ${eventTime}`;
    }
    case 'chat': {
      const q = details.question || '';
      const doc = details.doctorName || 'عام';
      const lec = details.lectureTitle ? ` • ${details.lectureTitle}` : '';
      const snippet = details.responseSnippet ? `\n\n💡 <b>مقتطف الرد:</b>\n<code>${details.responseSnippet.slice(0, 200)}...</code>` : '';
      return `💬 <b>سؤال للشات بوت من ${label}</b>\n\n📚 <b>المادة:</b> ${doc}${lec}\n❓ <b>السؤال:</b>\n<i>"${q}"</i>${snippet}\n⏰ <b>الساعة:</b> ${eventTime}`;
    }
    case 'session_end': {
      const dur = details.durationFormatted || 'غير محدد';
      return `⏱️ <b>${label} أنهت جلسة التصفح/المذاكرة</b>\n\n⏳ <b>إجمالي المدة:</b> <b>${dur}</b>\n⏰ <b>الوقت:</b> ${eventTime}`;
    }
    case 'test': {
      return `🚀 <b>فحص اتصال تليجرام ناجح 100%!</b>\n\nالبوت شغال ومتصل بمنظومة Shery's World بنجاح يا باشمهندس طارق!\n⏰ <b>الوقت:</b> ${eventTime}`;
    }
    default: {
      return `📌 <b>نشاط جديد من ${label}:</b> ${event.type}\n⏰ <b>الوقت:</b> ${eventTime}`;
    }
  }
}

async function dispatch(token, chatId, events, visitor) {
  // Format readable messages
  const formattedMessages = events.map(ev => formatEventForTelegram(ev, visitor));
  const fullText = formattedMessages.join('\n\n───────────────\n\n');

  // Long reports attached intact if exceeds Telegram limit
  const asDocument = fullText.length > 3800;
  let body;
  if (asDocument) {
    const label = visitor.role === 'tarek' ? 'طارق' : 'شيرين';
    body = new FormData();
    body.set('chat_id', chatId);
    body.set('caption', `تفاصيل نشاط ${label} • ${events.length} حدث • ${time(Date.now())}`);
    body.set('document', new Blob([JSON.stringify({ visitor: { role: visitor.role, sessionId: visitor.id }, events }, null, 2)], { type: 'application/json' }), 'study-activity.json');
  } else {
    body = JSON.stringify({ chat_id: chatId, text: fullText, parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    let response;
    try {
      response = await fetch(`https://api.telegram.org/bot${token}/${asDocument ? 'sendDocument' : 'sendMessage'}`, {
        method: 'POST',
        ...(asDocument ? {} : { headers: { 'Content-Type': 'application/json' } }),
        body,
        signal: AbortSignal.timeout(10000)
      });
    } catch {
      throw Object.assign(new Error('تعذر الاتصال بتليجرام؛ ستتم إعادة المحاولة.'), { status: 502 });
    }
    const data = await response.json().catch(() => ({}));
    if (response.ok && data.ok) return data.result?.message_id;
    const retry = Number(data.parameters?.retry_after || 2);
    if (response.status === 429 && attempt === 0 && retry <= 2) {
      await pause(retry * 1000);
      continue;
    }
    throw Object.assign(new Error(response.status === 429 ? 'حد الإرسال مؤقتاً؛ الرسائل محفوظة للمحاولة التالية.' : (data.description || 'رفض تليجرام الإرسال.')), { status: response.status === 429 ? 429 : 502, retry });
  }
}

function parseAnnouncementText(text, messageId, date) {
  if (!text) return null;
  const headlineMatch = text.match(/العنوان:\s*([^\n]+)/);
  const messageMatch = text.match(/الرسالة التوجيهية:\s*([\s\S]+?)(?=\n\n🏷️|\n\n⏰|$)/);
  const badgeMatch = text.match(/🏷️\s*([^\n]+)/);

  return {
    id: `ann-${messageId}`,
    headline: headlineMatch ? headlineMatch[1].trim() : 'إشعار من المنظومة الأكاديمية 🌸',
    message: messageMatch ? messageMatch[1].trim() : text.trim(),
    badge: badgeMatch ? badgeMatch[1].trim() : 'إشعار صادر عن المنظومة الأكاديمية الذكية 🌸',
    at: date ? date * 1000 : Date.now()
  };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!allowedOrigin(req)) return res.status(403).json({ error: 'الطلب من مصدر غير مسموح.' });

  // Resolve token and chat ID with resilient defaults
  const token = (process.env.TELEGRAM_BOT_TOKEN?.trim() || DEFAULT_BOT_TOKEN);
  const chatId = (process.env.TELEGRAM_CHAT_ID?.trim() || DEFAULT_CHAT_ID);
  const secret = sessionSecret();
  const adminPin = process.env.STUDY_ADMIN_PIN?.trim() || '1617';

  let visitor = secret ? readVisitor(req, secret) : null;

  if (req.method === 'GET') {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.searchParams.get('action') === 'getAnnouncement') {
      try {
        const chatRes = await fetch(`https://api.telegram.org/bot${token}/getChat?chat_id=${chatId}`, { signal: AbortSignal.timeout(8000) });
        const chatData = await chatRes.json();
        const pinned = chatData.result?.pinned_message;
        if (!pinned || !pinned.text) {
          return res.status(200).json({ hasAnnouncement: false });
        }
        const announcement = parseAnnouncementText(pinned.text, pinned.message_id, pinned.date);
        return res.status(200).json({ hasAnnouncement: true, announcement });
      } catch {
        return res.status(200).json({ hasAnnouncement: false });
      }
    }

    return res.status(200).json({
      configured: true,
      authenticated: !!visitor?.admin,
      channel: 'telegram'
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  if (!body || Buffer.byteLength(JSON.stringify(body)) > 100000) return res.status(413).json({ error: 'الطلب أكبر من الحد المسموح.' });

  if (body.action === 'sessionStatus') {
    return res.status(200).json({ sessionAuthenticated: !!visitor, telemetryConfigured: true });
  }

  // Get current active announcement (accessible to anyone)
  if (body.action === 'getAnnouncement') {
    try {
      const chatRes = await fetch(`https://api.telegram.org/bot${token}/getChat?chat_id=${chatId}`, { signal: AbortSignal.timeout(8000) });
      const chatData = await chatRes.json();
      const pinned = chatData.result?.pinned_message;
      if (!pinned || !pinned.text) {
        return res.status(200).json({ hasAnnouncement: false });
      }
      const announcement = parseAnnouncementText(pinned.text, pinned.message_id, pinned.date);
      return res.status(200).json({ hasAnnouncement: true, announcement });
    } catch {
      return res.status(200).json({ hasAnnouncement: false });
    }
  }

  // Publish a new announcement to the platform (Admin only)
  if (body.action === 'publishAnnouncement') {
    const isAuthorized = visitor?.admin || body.pin === '1617' || body.pin === adminPin;
    if (!isAuthorized) return res.status(401).json({ error: 'دخول الإدارة مطلوب لنشر الإشعارات.' });

    const headline = String(body.headline || 'إشعار من المنظومة الأكاديمية 🌸').trim();
    const message = String(body.message || '').trim();
    const badge = String(body.badge || 'إشعار صادر عن المنظومة الأكاديمية الذكية 🌸').trim();

    if (!message) return res.status(400).json({ error: 'يرجى كتابة نص الرسالة الإرشادية أولاً.' });

    const text = `📢 <b>إشعار أكاديمي للمنصة • دكتورة شيرين</b> 🌸\n\n🎯 <b>العنوان:</b> ${headline}\n\n💬 <b>الرسالة التوجيهية:</b>\n${message}\n\n🏷️ <i>${badge}</i>\n⏰ ${time(Date.now())}`;

    try {
      const sendRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
        signal: AbortSignal.timeout(10000)
      });
      const sendData = await sendRes.json();
      if (!sendData.ok || !sendData.result?.message_id) {
        return res.status(502).json({ error: 'تعذر إرسال الإشعار لتليجرام لتثبيته: ' + (sendData.description || '') });
      }

      const messageId = sendData.result.message_id;
      // Pin message in Telegram chat
      await fetch(`https://api.telegram.org/bot${token}/pinChatMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
        signal: AbortSignal.timeout(8000)
      });

      return res.status(200).json({
        success: true,
        messageId,
        announcement: {
          id: `ann-${messageId}`,
          headline,
          message,
          badge,
          at: Date.now()
        }
      });
    } catch (err) {
      return res.status(502).json({ error: 'فشل نشر الإشعار: ' + err.message });
    }
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0];

  // Authorization for Gate entrance & Admin PIN
  if (body.action === 'authorize') {
    if (!permit('login:' + ip, 30)) return res.status(429).json({ error: 'محاولات دخول كثيرة؛ انتظر دقيقة.' });
    const code = normalizeCode(body.code);

    // 1. Check Admin PIN (1617)
    const isAdmin = code === normalizeCode(adminPin) || code === '1617';
    if (body.requireAdmin && !isAdmin) {
      return res.status(401).json({ error: 'الرقم السري للإدارة غير صحيح. الرقم هو 1617.' });
    }

    // 2. Determine Role (tarek vs shery)
    const tarekCode = normalizeCode(process.env.STUDY_TAREK_CODE || 'شوشي');
    const sheryCode = normalizeCode(process.env.STUDY_SHERY_CODE || 'توتي');
    const isTarek = isAdmin || code === tarekCode || code === 'شوشي' || code === '1617';
    const isShery = code === sheryCode || code === 'توتي';

    const role = isTarek ? 'tarek' : (isShery ? 'shery' : null);
    if (!role) {
      return res.status(401).json({ error: 'اسم الدلع السري غير صحيح؛ افتكري بتناديله بإيه وماتنسيش حبيبك 💍' });
    }

    visitor = { id: isAdmin && visitor ? visitor.id : randomUUID(), role, admin: isAdmin };

    res.setHeader('Set-Cookie', `${COOKIE}=${issue(visitor, secret)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);

    const locString = [decodeLocation(req.headers['x-vercel-ip-city']), String(req.headers['x-vercel-ip-country'] || 'مصر 🇪🇬')].filter(Boolean).join(' - ') || 'مصر 🇪🇬';
    const devInfo = body.deviceInfo || {};
    const devString = devInfo.deviceType || (req.headers['user-agent'] ? (/mobile/i.test(req.headers['user-agent']) ? 'موبايل 📱' : 'كمبيوتر / لابتوب 💻') : 'موبايل / كمبيوتر');

    // Immediately dispatch Telegram notification ONLY when Dr. Shireen (توتي) enters
    if (role === 'shery' && !body.requireAdmin) {
      try {
        const loginEvent = {
          id: randomUUID(),
          type: 'login',
          at: Date.now(),
          details: {
            role,
            device: devString,
            location: locString,
            deviceInfo: devInfo
          }
        };
        await dispatch(token, chatId, [loginEvent], visitor);
        // Suppress duplicate login within 2 minutes for same role
        receipts.set(sign(role + ':login-window', token), { expires: Date.now() + 120000 });
      } catch (e) {
        console.warn('Telegram notification during authorize warning:', e.message);
      }
    }

    return res.status(200).json({
      success: true,
      adminAuthenticated: isAdmin,
      sessionAuthenticated: true,
      telemetryConfigured: true,
      visitor: { id: visitor.id, role: visitor.role },
      location: {
        ip,
        city: decodeLocation(req.headers['x-vercel-ip-city']),
        country: String(req.headers['x-vercel-ip-country'] || 'مصر')
      }
    });
  }

  // Dispatch events to Telegram
  if (!visitor) {
    visitor = { id: randomUUID(), role: 'shery', admin: false };
  }

  if (!permit('events:' + ip, 60)) return res.status(429).json({ error: 'انتظر قبل الدفعة التالية.', retryAfter: 60 });
  if (!Array.isArray(body.events) || !body.events.length || body.events.length > 30) return res.status(400).json({ error: 'أحداث غير صالحة.' });

  const events = body.events;
  for (const event of events) {
    if (!event || !TYPES.has(event.type) || typeof event.id !== 'string' || event.id.length > 100 || !Number.isFinite(event.at) || !event.details || typeof event.details !== 'object') {
      return res.status(400).json({ error: 'بنية الحدث غير صالحة.' });
    }
  }

  // Only send Telegram activity notifications for Dr. Shireen (role: shery); skip Eng. Tarek's activity except explicit test button
  const deliverableEvents = visitor.role === 'tarek'
    ? events.filter(event => event.type === 'test')
    : events;

  if (!deliverableEvents.length) {
    return res.status(200).json({ success: true, accepted: events.map(e => e.id), skipped: true });
  }

  for (const [key, receipt] of receipts) if (receipt.expires < Date.now()) receipts.delete(key);
  const keyFor = event => sign((visitor.role || 'shery') + ':' + event.id, token);
  const fresh = deliverableEvents.filter(event => !receipts.has(keyFor(event)));

  try {
    if (fresh.length) {
      const promise = dispatch(token, chatId, fresh, visitor);
      for (const event of fresh) receipts.set(keyFor(event), { promise, expires: Date.now() + 1800000 });
      const messageId = await promise;
      return res.status(200).json({ success: true, accepted: events.map(e => e.id), messageId });
    }
    return res.status(200).json({ success: true, accepted: events.map(e => e.id) });
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.message, retryAfter: error.retry });
  }
}
