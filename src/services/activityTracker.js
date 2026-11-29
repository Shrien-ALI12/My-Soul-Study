// Silent Activity & Session Tracking Service for Eng. Tarek
// Tracks sessions, IP location, device model (phone vs laptop), and chatbot questions

const SESSIONS_KEY = 'shery_study_sessions_log';
const CHATBOT_LOG_KEY = 'shery_study_chat_log';
const CURRENT_SESSION_ID_KEY = 'shery_current_session_id';
const CURRENT_VISITOR_KEY = 'shery_current_visitor';

function formatArabicDate(date) {
  const months = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  
  const d = new Date(date);
  const dayName = days[d.getDay()];
  const dayNum = d.getDate();
  const monthName = months[d.getMonth()];
  const year = d.getFullYear();

  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12 || 12;

  return `${dayName} ${dayNum} ${monthName} ${year} — ${hours}:${minutes} ${ampm}`;
}

function formatTimeOnly(date) {
  const d = new Date(date);
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

function formatDuration(ms) {
  if (!ms || ms < 1000) return 'أقل من دقيقة';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMins = minutes % 60;
    return `${hours} ساعة و ${remainingMins} دقيقة`;
  }
  if (minutes > 0) {
    return `${minutes} دقيقة`;
  }
  return `${totalSeconds} ثانية`;
}

/**
 * Detects device hardware, OS, Browser, and screen resolution client-side
 */
export function getDeviceInfo() {
  if (typeof window === 'undefined') {
    return {
      deviceType: 'كمبيوتر / لابتوب 💻',
      os: 'غير محدد',
      browser: 'غير محدد',
      screenResolution: 'غير محدد',
      fullDescription: 'جهاز غير محدد'
    };
  }

  const ua = navigator.userAgent || '';
  let deviceType = 'كمبيوتر / لابتوب 💻';
  let os = 'Windows PC';
  let browser = 'متصفح ويب';

  // Device & OS detection
  if (/iPad|iPhone|iPod/.test(ua)) {
    deviceType = /iPad/.test(ua) ? 'تابلت (Apple iPad) 📱' : 'موبايل (Apple iPhone) 📱';
    os = 'Apple iOS';
  } else if (/Android/i.test(ua)) {
    const isTablet = /tablet/i.test(ua) || (window.innerWidth >= 600 && window.innerHeight >= 850);
    deviceType = isTablet ? 'تابلت أندرويد 📱' : 'موبايل أندرويد (Samsung / Xiaomi / Oppo) 📱';
    const match = ua.match(/Android\s+([0-9.]+)/);
    os = match ? `Android ${match[1]}` : 'Android';
  } else if (/Windows/i.test(ua)) {
    deviceType = 'لابتوب / كمبيوتر (Windows) 💻';
    os = 'Windows PC';
  } else if (/Macintosh|Mac OS X/i.test(ua)) {
    deviceType = 'لابتوب / كمبيوتر (MacBook / iMac) 💻';
    os = 'Apple macOS';
  } else if (/Linux/i.test(ua)) {
    deviceType = 'كمبيوتر (Linux) 💻';
    os = 'Linux PC';
  }

  // Browser detection
  if (/Edg/i.test(ua)) {
    browser = 'Microsoft Edge';
  } else if (/Chrome/i.test(ua)) {
    browser = 'Google Chrome';
  } else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) {
    browser = 'Apple Safari';
  } else if (/Firefox/i.test(ua)) {
    browser = 'Mozilla Firefox';
  }

  const screenResolution = `${window.screen?.width || window.innerWidth} × ${window.screen?.height || window.innerHeight}`;

  return {
    deviceType,
    os,
    browser,
    screenResolution,
    fullDescription: `${deviceType} • ${os} • ${browser} • شاشة ${screenResolution}`
  };
}

/**
 * Fetches IP address and Location info without asking for user GPS permission
 */
export async function fetchIpLocation() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch('https://ipapi.co/json/', { signal: controller.signal });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const parts = [];
      if (data.city) parts.push(data.city);
      if (data.region) parts.push(data.region);
      if (data.country_name) parts.push(data.country_name);
      if (data.org) parts.push(`(${data.org})`);

      return {
        ip: data.ip || 'غير معروف',
        location: parts.join('، ') || 'مصر'
      };
    }
  } catch (e) {
    // Fallback 1: ipwho.is
    try {
      const controller2 = new AbortController();
      const timeout2 = setTimeout(() => controller2.abort(), 3500);
      const res2 = await fetch('https://ipwho.is/', { signal: controller2.signal });
      clearTimeout(timeout2);
      if (res2.ok) {
        const data2 = await res2.json();
        const parts = [];
        if (data2.city) parts.push(data2.city);
        if (data2.region) parts.push(data2.region);
        if (data2.country) parts.push(data2.country);
        if (data2.connection?.isp) parts.push(`(${data2.connection.isp})`);

        return {
          ip: data2.ip || 'غير معروف',
          location: parts.join('، ') || 'مصر'
        };
      }
    } catch (e2) {
      // Fallback 2: api.ipify.org
      try {
        const res3 = await fetch('https://api.ipify.org?format=json');
        if (res3.ok) {
          const data3 = await res3.json();
          return {
            ip: data3.ip || 'غير معروف',
            location: 'مصر (تم رصد الـ IP)'
          };
        }
      } catch (e3) {}
    }
  }

  return {
    ip: 'جاري الرصد...',
    location: 'مصر'
  };
}

/**
 * Records or updates the active visitor identity (Shery vs Tarek)
 */
export function setVisitorIdentity({ role, nickname, label, color }) {
  if (typeof window === 'undefined') return;
  try {
    const visitorObj = {
      role: role || 'shery', // 'shery' | 'tarek'
      nickname: nickname || '',
      label: label || (role === 'tarek' ? 'الباشمهندس طارق (شوشي)' : 'دكتورة شيرين (توتي)'),
      color: color || (role === 'tarek' ? 'red' : 'green')
    };
    sessionStorage.setItem(CURRENT_VISITOR_KEY, JSON.stringify(visitorObj));

    // Also update current session in log
    const sessionId = sessionStorage.getItem(CURRENT_SESSION_ID_KEY);
    if (sessionId) {
      const sessions = getSessionsLog();
      const idx = sessions.findIndex(s => s.id === sessionId);
      if (idx !== -1) {
        sessions[idx].visitorRole = visitorObj.role;
        sessions[idx].visitorLabel = visitorObj.label;
        sessions[idx].visitorColor = visitorObj.color;
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
      }
    }
  } catch (e) {
    console.error('setVisitorIdentity error:', e);
  }
}

export function getVisitorIdentity() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CURRENT_VISITOR_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Initializes the visit session tracking on site load.
 */
export function initSessionTracker() {
  if (typeof window === 'undefined') return;

  try {
    const now = Date.now();
    const sessionId = `sess-${now}-${Math.random().toString(36).substring(2, 7)}`;
    sessionStorage.setItem(CURRENT_SESSION_ID_KEY, sessionId);

    const deviceInfo = getDeviceInfo();
    const currentVisitor = getVisitorIdentity();

    const newSession = {
      id: sessionId,
      visitorRole: currentVisitor?.role || 'shery',
      visitorLabel: currentVisitor?.label || 'دكتورة شيرين (توتي)',
      visitorColor: currentVisitor?.color || 'green',
      openTimestamp: now,
      openTimeFormatted: formatArabicDate(now),
      lastActiveTimestamp: now,
      closeTimestamp: now,
      closeTimeFormatted: formatTimeOnly(now),
      durationMs: 0,
      durationFormatted: 'نشطة حالياً 🟢',
      isActive: true,
      deviceType: deviceInfo.deviceType,
      deviceDetails: deviceInfo.fullDescription,
      screenResolution: deviceInfo.screenResolution,
      ip: 'جاري الرصد...',
      location: 'مصر'
    };

    let sessions = getSessionsLog();
    // Keep last 150 sessions
    sessions = [newSession, ...sessions.slice(0, 149)];
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));

    // Asynchronously resolve IP and Location in background without blocking
    fetchIpLocation().then(ipData => {
      const latestSessions = getSessionsLog();
      const sIdx = latestSessions.findIndex(s => s.id === sessionId);
      if (sIdx !== -1) {
        latestSessions[sIdx].ip = ipData.ip;
        latestSessions[sIdx].location = ipData.location;
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(latestSessions));
      }
    });

    // Heartbeat update every 20 seconds
    const heartbeat = setInterval(() => {
      updateCurrentSessionCloseTime();
    }, 20000);

    const handleClose = () => {
      updateCurrentSessionCloseTime(true);
    };

    window.addEventListener('beforeunload', handleClose);
    window.addEventListener('pagehide', handleClose);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        updateCurrentSessionCloseTime(true);
      } else {
        updateCurrentSessionCloseTime(false);
      }
    });

    return () => {
      clearInterval(heartbeat);
      window.removeEventListener('beforeunload', handleClose);
      window.removeEventListener('pagehide', handleClose);
    };
  } catch (e) {
    console.error('Session tracking init error:', e);
  }
}

/**
 * Updates the current session with the latest timestamp and calculated duration
 */
export function updateCurrentSessionCloseTime(isEnding = false) {
  try {
    const sessionId = sessionStorage.getItem(CURRENT_SESSION_ID_KEY);
    if (!sessionId) return;

    const sessions = getSessionsLog();
    const index = sessions.findIndex(s => s.id === sessionId);
    if (index === -1) return;

    const now = Date.now();
    const current = sessions[index];
    const duration = now - current.openTimestamp;

    sessions[index] = {
      ...current,
      lastActiveTimestamp: now,
      closeTimestamp: now,
      closeTimeFormatted: formatTimeOnly(now),
      durationMs: duration,
      durationFormatted: isEnding ? formatDuration(duration) : `${formatDuration(duration)} (نشطة حالياً 🟢)`,
      isActive: !isEnding
    };

    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (e) {
    console.error('Session update error:', e);
  }
}

/**
 * Silently logs any question sent to the Chatbot
 */
export function logChatbotQuestion({ question, doctorName, lectureTitle, responseSnippet }) {
  if (!question || typeof window === 'undefined') return;

  try {
    const now = Date.now();
    const currentVisitor = getVisitorIdentity();
    const deviceInfo = getDeviceInfo();

    const newEntry = {
      id: `chat-${now}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: now,
      visitorRole: currentVisitor?.role || 'shery',
      visitorLabel: currentVisitor?.label || 'دكتورة شيرين (توتي)',
      visitorColor: currentVisitor?.color || 'green',
      dateFormatted: formatArabicDate(now),
      timeFormatted: formatTimeOnly(now),
      question: question.trim(),
      doctorName: doctorName || 'عام / بدون تحديد',
      lectureTitle: lectureTitle || 'المحادثة العامة',
      deviceType: deviceInfo.deviceType,
      responseSnippet: (responseSnippet || '').slice(0, 300)
    };

    let chatLog = getChatbotLog();
    // Keep last 300 questions
    chatLog = [newEntry, ...chatLog.slice(0, 299)];
    localStorage.setItem(CHATBOT_LOG_KEY, JSON.stringify(chatLog));
  } catch (e) {
    console.error('Chatbot log error:', e);
  }
}

/**
 * Retrieves the sessions history log
 */
export function getSessionsLog() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Retrieves the chatbot questions history log
 */
export function getChatbotLog() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CHATBOT_LOG_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Clear logs (Admin only)
 */
export function clearActivityLogs() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSIONS_KEY);
  localStorage.removeItem(CHATBOT_LOG_KEY);
}
