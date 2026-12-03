// Durable audit outbox. Only confirmed database writes leave the queue.
import { apiFetch } from './apiTransport.js';
import { beginAuthorization, finishAuthorization, sessionRevision, isCurrentSession, readServerSession, checkRejectedSession, requireFreshLogin } from './sessionState.js';
const QUEUE_KEY = 'shery_audit_outbox_v1';
const LOG_KEY = 'shery_audit_delivery_v1';
const AUTH_STATE_KEY = 'shery_notification_auth_v1';
const defaults = { enabled: true, notifyLogin: true, notifyExams: true, notifyChat: true, notifySessionEnd: true, notifyActions: true };
let memoryQueue;
let authorizedVisitor;
let inFlight = null;
const inFlightIds = new Set();
let retryAt = 0;
let flushTimer = null;
let lastAttemptAt = 0;
let authState;
let authProbe = null;
let nextAuthProbeAt = 0;
function getAuthState() { if (authState) return authState;try { return sessionStorage.getItem(AUTH_STATE_KEY); } catch { return null; } }
function setAuthState(value) { authState = value;try { sessionStorage.setItem(AUTH_STATE_KEY, value); } catch {} }
function scheduleFlush() {
  if (flushTimer || !eligibleEvents().length) return;
  flushTimer = setTimeout(() => { flushTimer = null; void flushAuditQueue(); }, Math.max(200, 1100 - (Date.now() - lastAttemptAt)));
}
let lastError = '';
let memoryOnly = false;
function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } }
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { memoryOnly = true; return false; } }
export function getAuditConfig() { return defaults; }
function queue() { if (!memoryQueue) { const saved = [...read(QUEUE_KEY, []), ...read('shery_telegram_outbox_v2', [])]; memoryQueue = [...new Map(saved.filter(event => event && typeof event.id === 'string').map(event => [event.id, event])).values()]; } return memoryQueue; }
function persist() { if (save(QUEUE_KEY, queue())) { try { localStorage.removeItem('shery_telegram_outbox_v2'); } catch {} } }
function log(record) { save(LOG_KEY, [{ ...record, at: Date.now() }, ...read(LOG_KEY, [])].slice(0, 100)); }
export function getAuditDeliveryState() { return { pending: queue().length, lastError, memoryOnly, retryAt, logs: read(LOG_KEY, []) }; }
export function clearLocalAuditHistory(clearedBefore) {
  const cutoff = new Date(clearedBefore).getTime();
  if (!Number.isFinite(cutoff) || cutoff <= 0) return;
  memoryQueue = queue().filter(event => event.at > cutoff);
  persist();
  for (const key of [LOG_KEY, 'shery_telegram_delivery_v2', 'shery_study_sessions_log', 'shery_study_chat_log']) {
    const recent = read(key, []).filter(entry => {
      const original = entry.at ?? entry.timestamp ?? entry.openTimestamp;
      return (typeof original === 'number' ? original : Date.parse(original)) > cutoff;
    });
    try { if (recent.length) save(key, recent); else localStorage.removeItem(key); } catch {}
  }
  lastError = '';
}
const sensitive = /token|password|secret|api.?key|pin|nickname|authorization|cookie|credential/i;
export function sanitizeDetails(value, key = '') {
  if (sensitive.test(key)) return '[محجوب]';
  if (typeof value === 'string' && /^(data:|blob:)/.test(value)) return '[ملف محلي؛ محتواه لا يُرسل مع سجل النشاط]';
  if (Array.isArray(value)) return value.map(item => sanitizeDetails(item));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitizeDetails(v, k)]));
  return value;
}
function currentVisitor() {
  if (authorizedVisitor) return authorizedVisitor;
  try {
    return JSON.parse(sessionStorage.getItem('shery_authorized_visitor') || 'null') ||
      JSON.parse(sessionStorage.getItem('shery_current_visitor') || 'null');
  } catch { return null; }
}
function eligibleEvents() {
  const role = currentVisitor()?.role;
  return queue().filter(event => !event.actorRole || !role || event.actorRole === role);
}
export function trackActivity(type, details = {}, options = {}) {
  if (typeof window === 'undefined') return;
  const config = getAuditConfig();
  const flag = type === 'chat' ? 'notifyChat' : type.startsWith('exam') || type === 'essay_answer' ? 'notifyExams' : type === 'login' ? 'notifyLogin' : type === 'session_end' ? 'notifySessionEnd' : 'notifyActions';
  if (!config.enabled || !config[flag]) return;
  const event = { id: options.id || crypto.randomUUID(), type, at: Number.isFinite(options.at) ? options.at : Date.now(), actorRole: currentVisitor()?.role, details: sanitizeDetails(details) };
  if (queue().some(item => item.id === event.id)) return event.id;
  const encoded = JSON.stringify(event.details);
  if (new TextEncoder().encode(encoded).length > (type === 'chat' ? 900000 : 80000)) {
    const characters = Array.from(encoded);
    for (let offset = 0; offset < characters.length; offset += 18000) queue().push({ ...event, id: crypto.randomUUID(), details: { reportId: event.id, part: Math.floor(offset / 18000) + 1, parts: Math.ceil(characters.length / 18000), content: characters.slice(offset, offset + 18000).join(''), phase: details.phase, exchangeId: details.exchangeId, questionPreview: details.question?.slice(0, 160), responsePreview: (details.response || details.responseSnippet)?.slice(0, 160) } });
  } else queue().push(event);
  persist();
  if (options.immediate) void flushAuditQueue();
  else scheduleFlush();
  return event.id;
}
function rememberVisitor(data) {
  retryAt = 0;lastError = '';
  const pending = data.sessionAuthenticated === false || data.telemetryConfigured === false;
  setAuthState(pending ? 'pending' : 'ready');
  nextAuthProbeAt = 0;
  authorizedVisitor = data.visitor;
  try {
    sessionStorage.setItem('shery_authorized_visitor', JSON.stringify(data.visitor));
    sessionStorage.setItem('shery_current_visitor', JSON.stringify({ ...data.visitor, label: data.visitor.role === 'tarek' ? 'الباشمهندس طارق' : 'دكتورة شيرين', color: data.visitor.role === 'tarek' ? 'red' : 'green' }));
  } catch {}
  if (pending) lastError = 'المذاكرة متاحة؛ سجلات النشاط في الانتظار لحين تجهيز الربط والاتصال بالسيرفر.';
  if (data.sessionAuthenticated) window.dispatchEvent(new CustomEvent('shery:session-ready', { detail: data.visitor }));
  return data;
}
export async function authorizeVisitor(code, { requireAdmin = false, deviceInfo = null } = {}) {
  const attempt = beginAuthorization();
  const loginEventId = crypto.randomUUID();
  const completeEntry = data => {
    rememberVisitor(data);
    if (data.visitor?.role) {
      if (data.loginDelivery?.delivered && data.loginDelivery.stored) {
        log({ success: true, count: 1, stored: true });
      } else {
        trackActivity(requireAdmin ? 'admin_login' : 'login', { role: data.visitor.role, deviceInfo, location: data.location, recovered: true }, { immediate: true, id: data.loginDelivery?.eventId || loginEventId });
      }
    }
    return data;
  };
  let response;
  try {
    response = await apiFetch('/api/session', { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'authorize', code, requireAdmin, deviceInfo, loginEventId }), signal: AbortSignal.timeout(20000) });
  } catch {
    finishAuthorization(attempt);
    throw new Error('تعذر الاتصال للتحقق من الدخول؛ راجع الاتصال وحاول مرة أخرى.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success || data.sessionAuthenticated !== true || !data.visitor?.id || !['shery', 'tarek'].includes(data.visitor.role) || (requireAdmin && data.adminAuthenticated !== true)) {
    finishAuthorization(attempt);
    throw new Error(data.error || (response.status === 401 ? 'كلمة السر غير صحيحة.' : 'خدمة الدخول غير متاحة حالياً. حاول مرة أخرى بعد قليل.'));
  }
  let confirmed;
  try { confirmed = await readServerSession(); }
  catch (error) { finishAuthorization(attempt); throw error; }
  if (!confirmed.sessionAuthenticated || confirmed.visitor?.id !== data.visitor.id || confirmed.visitor.role !== data.visitor.role || (requireAdmin && !confirmed.visitor.admin)) {
    finishAuthorization(attempt);
    throw Error('المتصفح ما قدرش يثبت جلسة الدخول. افتح الموقع من رابطه الأصلي واسمح بملفات تعريف الارتباط، وبعدها حاول تاني.');
  }
  if (!finishAuthorization(attempt)) throw Error('فيه محاولة دخول أحدث؛ انتظر نتيجتها.');
  return completeEntry({ ...data, visitor: confirmed.visitor });
}
export async function getAuditServerStatus() {
  return readServerSession();
}
async function resumeAuditSession(force) {
  if (authProbe) return authProbe;
  if (!force && Date.now() < nextAuthProbeAt) return null;
  nextAuthProbeAt = Date.now() + 30000;
  const revision = sessionRevision();
  authProbe = (async () => {
    try {
      const data = await readServerSession();
      if (!isCurrentSession(revision)) return null;
      if (data.telemetryConfigured) {
        if (data.sessionAuthenticated) {
          if (data.visitor) { authorizedVisitor = data.visitor;try { sessionStorage.setItem('shery_authorized_visitor', JSON.stringify(data.visitor)); } catch {} }
          setAuthState('ready');lastError = '';return flushAuditQueue({ force: true });
        }
        requireFreshLogin(revision);
      }
    } catch { /* Study access remains available while the API is unavailable. */ }
    finally { authProbe = null; }
    return null;
  })();
  return authProbe;
}
export function flushAuditQueue({ keepalive = false, force = false } = {}) {
  if (!eligibleEvents().length) return Promise.resolve(null);
  if (getAuthState() === 'pending') return keepalive ? Promise.resolve(null) : resumeAuditSession(force);
  if (inFlight && !keepalive) return inFlight;
  if (!force && !keepalive && Date.now() - lastAttemptAt < 1100) { scheduleFlush();return Promise.resolve(null); }
  if (!queue().length || (!force && Date.now() < retryAt) || !getAuditConfig().enabled) return Promise.resolve(null);
  const batch = [];
  for (const event of eligibleEvents().filter(event => !inFlightIds.has(event.id))) {
    if (batch.length >= 20 || new TextEncoder().encode(JSON.stringify({ events: [...batch, event] })).length > 48000) break;
    batch.push(event);
  }
  // A single large study answer is delivered intact in a normal request.
  if (!batch.length && !keepalive) batch.push(eligibleEvents().find(event => !inFlightIds.has(event.id)));
  if (!batch.length) return Promise.resolve(null);
  lastAttemptAt = Date.now();
  const revision = sessionRevision();
  for (const event of batch) inFlightIds.add(event.id);
  const requestPromise = (async () => {
    try {
      const response = await apiFetch('/api/audit', { method: 'POST', credentials: 'same-origin', keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ events: batch }), signal: AbortSignal.timeout(20000) });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 && isCurrentSession(revision)) {
        setAuthState('pending');
        void checkRejectedSession(revision);
      }
      if (!response.ok || !result.success || !Array.isArray(result.accepted) || !result.stored) {
        retryAt = Date.now() + Math.max(15, Number(result.retryAfter || 30)) * 1000;
        throw Error(result.error || 'لم يؤكد السيرفر وصول الدفعة.');
      }
      const accepted = new Set(result.accepted);
      if (result.history?.cleared_before) clearLocalAuditHistory(result.history.cleared_before);
      const migrated = batch.filter(event => accepted.has(event.id) && event.id.startsWith('legacy-')).map(event => event.id);
      if (migrated.length) save('shery_audit_imported_ids_v1', [...new Set([...read('shery_audit_imported_ids_v1', []), ...migrated])]);
      memoryQueue = queue().filter(event => !accepted.has(event.id));persist();lastError = '';retryAt = 0;
      log({ success: true, skipped: !!result.skipped, count: accepted.size, stored: result.stored });
      return result;
    } catch (error) {
      if (!isCurrentSession(revision)) return null;
      lastError = error.message;retryAt = Math.max(retryAt, Date.now() + 30000);log({ success: false, error: lastError });return null;
    } finally { for (const event of batch) inFlightIds.delete(event.id);if (inFlight === requestPromise) inFlight = null; if (eligibleEvents().length && Date.now() >= retryAt) scheduleFlush(); }
  })();
  if (!inFlight) inFlight = requestPromise;
  return requestPromise;
}
export async function sendAuditTestEvent() {
  const id = trackActivity('test', { message: 'فحص حفظ سجل النشاط في الداتا بيز' });
  const result = await flushAuditQueue({ force: true });
  return result?.accepted?.includes(id) ? result : null;
}
export function notifySheryLogin(details) { return trackActivity('login', details, { immediate: true }); }
export function notifyExamCompleted(details) { return trackActivity('exam_completed', details, { immediate: true }); }
export function notifyChatbotQuestion(details) { return trackActivity('chat', details, { immediate: true, id: details.exchangeId ? `${details.exchangeId}-response` : undefined }); }
export function notifySessionEnded(details) { return trackActivity('session_end', details); }

export function migrateLocalActivity() {
  const confirmed = new Set(read('shery_audit_imported_ids_v1', []));
  for (const [key, type] of [['shery_study_sessions_log', 'legacy_session'], ['shery_study_chat_log', 'legacy_chat'], ['shery_email_sent_logs_v2', 'action']]) {
    for (const entry of read(key, [])) {
      const actorRole = entry.visitorRole || currentVisitor()?.role;
      const id = ('legacy-' + type + '-' + entry.id).replace(/[^\w-]/g, '-').slice(0, 100);
      if (!entry.id || confirmed.has(id) || (actorRole && actorRole !== currentVisitor()?.role)) continue;
      const originalAt = typeof (entry.timestamp ?? entry.openTimestamp) === 'number' ? (entry.timestamp ?? entry.openTimestamp) : Date.parse(entry.timestamp);
      trackActivity(type, { ...entry, action: 'legacy_import', legacyType: key }, { id, at: Number.isFinite(originalAt) ? originalAt : 0 });
    }
  }
}
