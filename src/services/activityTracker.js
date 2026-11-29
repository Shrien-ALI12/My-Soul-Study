// Silent Activity & Session Tracking Service for Eng. Tarek
// Records website sessions (open/close/duration) and chatbot questions asked by Dr. Shireen

const SESSIONS_KEY = 'shery_study_sessions_log';
const CHATBOT_LOG_KEY = 'shery_study_chat_log';
const CURRENT_SESSION_ID_KEY = 'shery_current_session_id';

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
 * Initializes the visit session tracking on site load.
 * Keeps track of when Shery opens and closes or leaves the page.
 */
export function initSessionTracker() {
  if (typeof window === 'undefined') return;

  try {
    const now = Date.now();
    const sessionId = `sess-${now}-${Math.random().toString(36).substring(2, 7)}`;
    sessionStorage.setItem(CURRENT_SESSION_ID_KEY, sessionId);

    const newSession = {
      id: sessionId,
      openTimestamp: now,
      openTimeFormatted: formatArabicDate(now),
      lastActiveTimestamp: now,
      closeTimestamp: now,
      closeTimeFormatted: formatTimeOnly(now),
      durationMs: 0,
      durationFormatted: 'نشطة حالياً 🟢',
      isActive: true
    };

    let sessions = getSessionsLog();
    // Keep last 150 sessions
    sessions = [newSession, ...sessions.slice(0, 149)];
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));

    // Heartbeat update every 20 seconds while user is browsing
    const heartbeat = setInterval(() => {
      updateCurrentSessionCloseTime();
    }, 20000);

    // Update session on page hide / unload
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
 * Silently logs any question Dr. Shireen sends to the AI Chatbot
 */
export function logChatbotQuestion({ question, doctorName, lectureTitle, responseSnippet }) {
  if (!question || typeof window === 'undefined') return;

  try {
    const now = Date.now();
    const newEntry = {
      id: `chat-${now}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: now,
      dateFormatted: formatArabicDate(now),
      timeFormatted: formatTimeOnly(now),
      question: question.trim(),
      doctorName: doctorName || 'عام / بدون تحديد',
      lectureTitle: lectureTitle || 'المحادثة العامة',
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
