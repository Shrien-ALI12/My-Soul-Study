import { trackActivity, notifyChatbotQuestion, notifySessionEnded, flushAuditQueue } from './auditService.js';
const SESSIONS_KEY = 'shery_study_sessions_log';
const CHATBOT_LOG_KEY = 'shery_study_chat_log';
const VISITOR_KEY = 'shery_current_visitor';
const CURRENT_KEY = 'shery_current_session_id';
let tracker = null;
let visitorMemory = null;
const date = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
const duration = ms => `${Math.floor(ms / 60000)} دقيقة و${Math.floor(ms / 1000) % 60} ثانية`;
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } };
function write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
export function getVisitorIdentity() { try { return JSON.parse(sessionStorage.getItem(VISITOR_KEY)) || visitorMemory; } catch { return visitorMemory; } }
export function setVisitorIdentity(visitor) { visitorMemory = visitor;try { sessionStorage.setItem(VISITOR_KEY, JSON.stringify(visitor)); } catch {} }
export function getSessionsLog() { return read(SESSIONS_KEY, []); }
export function getChatbotLog() { return read(CHATBOT_LOG_KEY, []); }
export function clearActivityLogs() { localStorage.removeItem(SESSIONS_KEY);localStorage.removeItem(CHATBOT_LOG_KEY); }
export function updateCurrentSessionCloseTime(isEnding = false) {
  if (!tracker) return;
  const now = Date.now();
  const sessions = getSessionsLog();
  const entry = sessions.find(item => item.id === tracker.id);
  if (!entry) return;
  Object.assign(entry, { lastActiveTimestamp: now, closeTimestamp: now, closeTimeFormatted: date(now), durationMs: now - entry.openTimestamp, durationFormatted: duration(now - entry.openTimestamp), isActive: !isEnding });
  write(SESSIONS_KEY, sessions);
}
export function initSessionTracker() {
  if (typeof window === 'undefined' || !getVisitorIdentity()) return () => {};
  if (tracker) return () => {};
  const visitor = getVisitorIdentity();
  const now = Date.now();
  const id = crypto.randomUUID();
  tracker = { id, started: now, visibleSince: document.visibilityState === 'visible' ? now : null, activeMs: 0, ended: false };
  try { sessionStorage.setItem(CURRENT_KEY, id); } catch {}
  const device = getDeviceInfo();
  const entry = { id, visitorRole: visitor.role, visitorLabel: visitor.label, visitorColor: visitor.color, openTimestamp: now, openTimeFormatted: date(now), lastActiveTimestamp: now, isActive: true, durationFormatted: 'نشطة حالياً', deviceType: device.deviceType, deviceDetails: device.fullDescription, screenResolution: device.screenResolution };
  write(SESSIONS_KEY, [entry, ...getSessionsLog()].slice(0, 200));
  trackActivity('session_start', { sessionId: id, visitor: visitor.label, device });
  const current = tracker;
  const accountVisible = () => { if(current.visibleSince !== null) { current.activeMs += Date.now() - current.visibleSince;current.visibleSince = null; } };
  const visibility = () => {
    if(current.ended)return;
    if(document.visibilityState === 'hidden') { accountVisible();trackActivity('session_pause', { sessionId: id, activeMs: current.activeMs });updateCurrentSessionCloseTime(true);void flushAuditQueue({ keepalive: true }); }
    else { current.visibleSince = Date.now();trackActivity('session_resume', { sessionId: id });updateCurrentSessionCloseTime();void flushAuditQueue(); }
  };
  const pagehide = () => {
    if(current.ended)return;current.ended = true;accountVisible();updateCurrentSessionCloseTime(true);
    notifySessionEnded({ sessionId: id, started: date(now), ended: date(Date.now()), elapsed: duration(Date.now()-now), visible: duration(current.activeMs) });
    void flushAuditQueue({ keepalive: true });
  };
  const pageshow = event => { if(event.persisted) { current.ended = false;current.visibleSince=Date.now();trackActivity('session_resume', { sessionId: id, restored: true }); } };
  const context = element => ({ section: element?.closest?.('[data-audit-section]')?.getAttribute('data-audit-section') || element?.closest?.('[role=dialog]')?.getAttribute('aria-label') || element?.closest?.('article')?.querySelector('h3')?.textContent || 'الصفحة الرئيسية', page: window.location.pathname });
  const action = event => {
    const element = event.target.closest?.('button,a,select,input[type=checkbox],input[type=radio],[role=button]');
    if(!element || element.closest('[data-telemetry-ignore]'))return;
    const text = element.getAttribute('aria-label') || element.getAttribute('title') || element.innerText || element.getAttribute('type') || element.tagName;
    // Record the action, never form values, credentials, image data or query strings.
    const href = element.tagName === 'A' ? element.getAttribute('href')?.split('?')[0] : undefined;
    trackActivity('action', { action: element.tagName === 'A' ? 'link_opened' : element.tagName === 'BUTTON' ? 'button_clicked' : 'control_clicked', label: text.trim().slice(0, 220), element: element.tagName.toLowerCase(), doctor: element.closest('article')?.querySelector('h3')?.textContent || undefined, href, ...context(element) });
  };
  const toggle = event => {
    const element = event.target;
    if (element.tagName !== 'DETAILS' || element.closest('[data-telemetry-ignore]')) return;
    trackActivity('action', { action: 'details_toggled', label: element.querySelector(':scope > summary')?.textContent?.trim().slice(0, 220), open: element.open, ...context(element) });
  };
  const change = event => {
    const element = event.target;
    if(element.closest?.('[data-telemetry-ignore]'))return;
    if(element.tagName === 'SELECT')trackActivity('action', { action: 'selection_changed', label: element.getAttribute('aria-label') || 'اختيار', selected: element.selectedOptions?.[0]?.textContent, ...context(element) });
    if(element.type === 'checkbox' || element.type === 'radio')trackActivity('action', { action: 'option_changed', label: element.closest('label')?.innerText?.slice(0,150), checked: element.checked, ...context(element) });
    if(element.type === 'file')trackActivity('action', { action: 'file_selected', files: [...(element.files || [])].map(file => ({ name: file.name, type: file.type, size: file.size })), ...context(element) });
  };
  let scrollTimer;
  const scrollMilestones = new Map();
  const scroll = event => {
    const element = event.target === document ? document.documentElement : event.target;
    if (element.closest?.('[data-telemetry-ignore]')) return;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      const available = element.scrollHeight - element.clientHeight;
      if (available <= 0) return;
      const percent = Math.min(100, Math.floor(((element.scrollTop || 0) / available * 100) / 25) * 25);
      const section = context(element).section;
      if (!percent || percent <= (scrollMilestones.get(section) || 0)) return;
      scrollMilestones.set(section, percent);
      trackActivity('action', { action: 'scroll', percent, ...context(element) });
    }, 1800);
  };
  const media = event => trackActivity('action', { action: 'media_' + event.type, position: event.target.currentTime, source: /^https?:/.test(event.target.currentSrc || '') ? event.target.currentSrc.split('?')[0] : 'ملف صوتي محلي' });
  const heartbeat = setInterval(() => { if(!current.ended && document.visibilityState === 'visible')updateCurrentSessionCloseTime();void flushAuditQueue(); }, 12000);
  const online = () => { void flushAuditQueue({ force: true }); };
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('click', action, true);
  document.addEventListener('change', change, true);document.addEventListener('scroll', scroll, true);
  document.addEventListener('toggle', toggle, true);
  for(const name of ['play','pause','ended'])document.addEventListener(name, media, true);
  window.addEventListener('pagehide', pagehide);window.addEventListener('pageshow', pageshow);window.addEventListener('online', online);
  void flushAuditQueue();
  return () => {
    clearInterval(heartbeat);clearTimeout(scrollTimer);document.removeEventListener('change', change, true);document.removeEventListener('scroll', scroll, true);document.removeEventListener('toggle', toggle, true);
    for(const name of ['play','pause','ended'])document.removeEventListener(name, media, true);
    document.removeEventListener('visibilitychange', visibility);document.removeEventListener('click', action, true);
    window.removeEventListener('pagehide', pagehide);window.removeEventListener('pageshow', pageshow);window.removeEventListener('online', online);
    if(tracker === current)tracker = null;
  };
}
export function logChatbotQuestion({ question, doctorName, lectureTitle, responseSnippet, response, exchangeId, askedAt, mode, attachment }) {
  if(!question)return;
  const now=Date.now(), visitor=getVisitorIdentity();
  const entry = { id: crypto.randomUUID(), action: 'chat_response', phase: 'response', exchangeId, askedAt, timestamp: now, dateFormatted: date(now), timeFormatted: date(now), visitorRole: visitor?.role || 'unknown', visitorLabel: visitor?.label || 'زائر', visitorColor: visitor?.color || 'green', question, doctorName: doctorName || 'عام', lectureTitle: lectureTitle || 'المحادثة العامة', response: response ?? responseSnippet ?? '', mode, attachment };
  write(CHATBOT_LOG_KEY, [entry, ...getChatbotLog()].slice(0,300));
  notifyChatbotQuestion(entry);
}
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
