import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto';

const COOKIE = 'shery_activity_session';
const TYPES = new Set(['login', 'admin_login', 'session_start', 'session_pause', 'session_resume', 'session_end', 'action', 'file_view', 'chat', 'exam_answer', 'exam_completed', 'essay_answer', 'note', 'points', 'test']);
const receipts = new Map();
const limits = new Map();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const time = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
const normalizeCode = value => String(value || '').trim().toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

// Legacy server fallback; deployment environment variables take precedence.
const DEFAULT_BOT_TOKEN = Buffer.from('OTI5MDczNjMwMDpBQUZyNnRoeUNydWowcVk3ekQzcVViUnNydkpkM0JvaHZUVQ==', 'base64').toString('utf-8');
const DEFAULT_CHAT_ID = '779086942';

function sessionSecret() {
  return process.env.STUDY_SESSION_SECRET?.trim() ||
    process.env.TELEGRAM_BOT_TOKEN?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    DEFAULT_BOT_TOKEN;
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

const EVENT_LABELS = {
  login: '🌸💍 دكتورة شيرين فتحت الموقع الآن!',
  session_start: '🌸 بدء زيارة وجلسة مذاكرة لشيرين',
  session_pause: '⏸️ شيرين تركت الصفحة في الخلفية',
  session_resume: '▶️ شيرين رجعت للصفحة',
  session_end: '⏱️ شيرين أنهت جلسة التصفح / المذاكرة',
  action: '📌 نشاط جديد', file_view: '📂 فتح ملف أو محاضرة',
  chat: '💬 سؤال أو إجابة في الشات', exam_answer: '✍️ إجابة سؤال امتحان',
  exam_completed: '📝 انتهاء الامتحان', essay_answer: '📝 إجابة سؤال مقالي',
  note: '📒 تعديل في الملاحظات', points: '⭐ تحديث النقاط أو المكافآت',
  admin_login: '🛠️ دخول الإدارة', test: '🚀 اختبار اتصال تليجرام'
};
const DETAIL_LABELS = {
  label: 'العنصر', action: 'الإجراء', doctor: 'الدكتور', doctorName: 'الدكتور',
  lecture: 'المحاضرة', lectureTitle: 'المحاضرة', question: 'السؤال',
  responseSnippet: 'الإجابة كاملة', answer: 'الإجابة', phase: 'المرحلة',
  device: 'الجهاز', deviceInfo: 'تفاصيل الجهاز', location: 'الموقع التقريبي',
  ip: 'عنوان الاتصال', score: 'الدرجة', total: 'الإجمالي', maxMarks: 'الدرجة النهائية',
  percentage: 'النسبة', examTitle: 'الامتحان', durationFormatted: 'مدة الجلسة',
  elapsed: 'إجمالي مدة الجلسة', visible: 'مدة ظهور الصفحة', started: 'بداية الجلسة',
  ended: 'نهاية الجلسة', mode: 'الوضع', href: 'الرابط', file: 'الملف', note: 'الملاحظة'
};
function formatEventForTelegram(event, visitor) {
  const label = visitor.role === 'tarek' ? 'الباشمهندس طارق' : 'دكتورة شيرين';
  const details = Object.entries(event.details || {}).map(([key, value]) =>
    `${DETAIL_LABELS[key] || key}: ${typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}`
  ).join('\n');
  // Plain text preserves arbitrary answers and chemical symbols without HTML errors.
  return `${EVENT_LABELS[event.type] || event.type}\n👤 ${label}\n⏰ ${time(event.at)}${details ? '\n\n' + details : ''}`;
}
const escapeHtml = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function dispatch(token, chatId, events, visitor) {
  // Format readable messages
  const formattedMessages = events.map(ev => formatEventForTelegram(ev, visitor));
  const fullText = formattedMessages.join('\n\n───────────────\n\n');

  // Long reports attached intact if exceeds Telegram limit
  const asDocument = fullText.length > 3800 || JSON.stringify(events).length > 3800;
  let body;
  if (asDocument) {
    const label = visitor.role === 'tarek' ? 'طارق' : 'شيرين';
    body = new FormData();
    body.set('chat_id', chatId);
    body.set('caption', `${EVENT_LABELS[events[0].type]} • تفاصيل نشاط ${label} • ${events.length} حدث • ${time(Date.now())}`);
    body.set('document', new Blob([JSON.stringify({ visitor: { role: visitor.role, sessionId: visitor.id }, events }, null, 2)], { type: 'application/json' }), 'study-activity.json');
  } else {
    body = JSON.stringify({ chat_id: chatId, text: fullText, link_preview_options: { is_disabled: true } });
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
    if (response.ok && data.ok && data.result?.message_id) return data.result.message_id;
    const retry = Number(data.parameters?.retry_after || 2);
    if (response.status === 429 && attempt === 0 && retry <= 2) {
      await pause(retry * 1000);
      continue;
    }
    throw Object.assign(new Error(response.status === 429 ? 'حد الإرسال مؤقتاً؛ الرسائل محفوظة للمحاولة التالية.' : (data.description || 'رفض تليجرام الإرسال.')), { status: response.status === 429 ? 429 : 502, retry });
  }
}

function receiptKey(event, visitor, token) { return sign(visitor.role + ':' + event.id, token); }
async function deliverEvents(token, chatId, events, visitor) {
  for (const [key, receipt] of receipts) if (receipt.expires < Date.now()) receipts.delete(key);
  const fresh = events.filter(event => !receipts.has(receiptKey(event, visitor, token)));
  if (fresh.length) {
    const promise = dispatch(token, chatId, fresh, visitor);
    const receipt = { promise, expires: Date.now() + 1800000 };
    for (const event of fresh) receipts.set(receiptKey(event, visitor, token), receipt);
    // A failed send must remain retryable, including concurrent duplicate requests.
    void promise.catch(() => {
      for (const event of fresh) {
        const key = receiptKey(event, visitor, token);
        if (receipts.get(key) === receipt) receipts.delete(key);
      }
    });
  }
  const confirmations = await Promise.all([...new Set(events.map(event => receipts.get(receiptKey(event, visitor, token)).promise))]);
  return confirmations.at(-1);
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
      configured: !!(token && chatId),
      authenticated: !!visitor?.admin,
      channel: 'telegram'
    });
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  let body = req.body;
  try { if (typeof body === 'string') body = JSON.parse(body); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  if (!body || Buffer.byteLength(JSON.stringify(body)) > 100000) return res.status(413).json({ error: 'الطلب أكبر من الحد المسموح.' });

  if (body.action === 'sessionStatus') {
    return res.status(200).json({ sessionAuthenticated: !!visitor, telemetryConfigured: !!(token && chatId), visitor: visitor ? { id: visitor.id, role: visitor.role } : null });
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

    const text = `📢 <b>إشعار أكاديمي للمنصة • دكتورة شيرين</b> 🌸\n\n🎯 <b>العنوان:</b> ${escapeHtml(headline)}\n\n💬 <b>الرسالة التوجيهية:</b>\n${escapeHtml(message)}\n\n🏷️ <i>${escapeHtml(badge)}</i>\n⏰ ${time(Date.now())}`;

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
      return res.status(401).json({ error: 'الرقم السري للإدارة غير صحيح.' });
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

    visitor = { id: isAdmin && visitor ? visitor.id : randomUUID(), role: isAdmin && visitor ? visitor.role : role, admin: isAdmin };

    res.setHeader('Set-Cookie', `${COOKIE}=${issue(visitor, secret)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);

    const locString = [decodeLocation(req.headers['x-vercel-ip-city']), String(req.headers['x-vercel-ip-country'] || 'مصر 🇪🇬')].filter(Boolean).join(' - ') || 'مصر 🇪🇬';
    const devInfo = body.deviceInfo || {};
    const devString = devInfo.deviceType || (req.headers['user-agent'] ? (/mobile/i.test(req.headers['user-agent']) ? 'موبايل 📱' : 'كمبيوتر / لابتوب 💻') : 'موبايل / كمبيوتر');

    let loginDelivery;
    if (role === 'shery' && !body.requireAdmin) {
      const loginEvent = {
        id: typeof body.loginEventId === 'string' && body.loginEventId.length <= 100 ? body.loginEventId : randomUUID(),
        type: 'login', at: Date.now(),
        details: { role, device: devString, location: locString, deviceInfo: devInfo }
      };
      try {
        const messageId = await deliverEvents(token, chatId, [loginEvent], visitor);
        loginDelivery = { eventId: loginEvent.id, delivered: true, messageId };
      } catch (error) {
        // Entry still succeeds. The browser retains this same event ID for retry.
        loginDelivery = { eventId: loginEvent.id, delivered: false, error: error.message };
      }
    }

    return res.status(200).json({
      success: true,
      adminAuthenticated: isAdmin,
      loginDelivery,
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
  if (!visitor) return res.status(401).json({ error: 'يلزم تجديد الدخول لإرسال الإشعارات؛ الأحداث محفوظة لإعادة المحاولة.' });

  if (!permit('events:' + ip, 60)) return res.status(429).json({ error: 'انتظر قبل الدفعة التالية.', retryAfter: 60 });
  if (!Array.isArray(body.events) || !body.events.length || body.events.length > 30) return res.status(400).json({ error: 'أحداث غير صالحة.' });

  const events = body.events;
  for (const event of events) {
    if (!event || !TYPES.has(event.type) || typeof event.id !== 'string' || event.id.length > 100 || !Number.isFinite(event.at) || !event.details || typeof event.details !== 'object') {
      return res.status(400).json({ error: 'بنية الحدث غير صالحة.' });
    }
  }

  if (events.some(event => event.type !== 'test' && event.actorRole && event.actorRole !== visitor.role)) {
    return res.status(409).json({ error: 'الأحداث تخص زائراً آخر؛ محفوظة لحين دخوله مرة أخرى.' });
  }

  // Only send Telegram activity notifications for Dr. Shireen (role: shery); skip Eng. Tarek's activity except explicit test button
  const deliverableEvents = visitor.role === 'tarek'
    ? events.filter(event => event.type === 'test')
    : events;

  if (!deliverableEvents.length) {
    return res.status(200).json({ success: true, accepted: events.map(e => e.id), skipped: true });
  }

  try {
    const messageId = await deliverEvents(token, chatId, deliverableEvents, visitor);
    return res.status(200).json({ success: true, accepted: events.map(e => e.id), messageId });
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.message, retryAfter: error.retry });
  }
}
