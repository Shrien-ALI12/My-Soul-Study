// Telegram is the only remote activity channel. Credentials stay on the server.
const CONFIG_KEY = 'shery_telegram_config_v2';
const QUEUE_KEY = 'shery_telegram_outbox_v2';
const LOG_KEY = 'shery_telegram_delivery_v2';
const defaults = { enabled: true, notifyLogin: true, notifyExams: true, notifyChat: true, notifySessionEnd: true, notifyActions: true };
let memoryQueue;
let inFlight = null;
const inFlightIds = new Set();
let retryAt = 0;
let flushTimer = null;
let lastAttemptAt = 0;
function scheduleFlush() {
  if (flushTimer || !queue().length) return;
  flushTimer = setTimeout(() => { flushTimer = null; void flushTelegramQueue(); }, Math.max(200, 1100 - (Date.now() - lastAttemptAt)));
}
let lastError = '';
let memoryOnly = false;
function read(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; } }
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { memoryOnly = true; return false; } }
export function getTelegramConfig() {
  try { localStorage.removeItem("shery_telegram_config_v1"); } catch {}
  const raw = read(CONFIG_KEY, {});
  const config = Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, typeof raw[key] === 'boolean' ? raw[key] : value]));
  if (raw.botToken || raw.chatId) save(CONFIG_KEY, config); // Remove legacy browser credentials.
  return config;
}
export function saveTelegramConfig(updates) { const value = { ...getTelegramConfig(), ...updates }; save(CONFIG_KEY, Object.fromEntries(Object.keys(defaults).map(key => [key, !!value[key]]))); }
function queue() { if (!memoryQueue) { const saved = read(QUEUE_KEY, []); memoryQueue = Array.isArray(saved) ? saved.filter(event => event && typeof event.id === "string") : []; } return memoryQueue; }
function persist() { save(QUEUE_KEY, queue()); }
function log(record) { save(LOG_KEY, [{ ...record, at: Date.now() }, ...read(LOG_KEY, [])].slice(0, 100)); }
export function getTelegramDeliveryState() { return { pending: queue().length, lastError, memoryOnly, retryAt, logs: read(LOG_KEY, []) }; }
const sensitive = /token|password|secret|apiKey|resendApiKey|pinInput|nicknameInput|authorization/i;
export function sanitizeDetails(value, key = '') {
  if (sensitive.test(key)) return '[محجوب]';
  if (typeof value === 'string' && /^(data:|blob:)/.test(value)) return '[ملف محلي؛ محتواه لا يُرسل مع سجل النشاط]';
  if (Array.isArray(value)) return value.map(item => sanitizeDetails(item));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitizeDetails(v, k)]));
  return value;
}
export function trackActivity(type, details = {}, options = {}) {
  if (typeof window === 'undefined') return;
  const config = getTelegramConfig();
  const flag = type === 'chat' ? 'notifyChat' : type.startsWith('exam') || type === 'essay_answer' ? 'notifyExams' : type === 'login' ? 'notifyLogin' : type === 'session_end' ? 'notifySessionEnd' : 'notifyActions';
  if (!config.enabled || !config[flag]) return;
  const event = { id: crypto.randomUUID(), type, at: Date.now(), details: sanitizeDetails(details) };
  const encoded = JSON.stringify(event.details);
  if (new TextEncoder().encode(encoded).length > 80000) {
    const characters = Array.from(encoded);
    for (let offset = 0; offset < characters.length; offset += 18000) queue().push({ ...event, id: crypto.randomUUID(), details: { reportId: event.id, part: Math.floor(offset / 18000) + 1, parts: Math.ceil(characters.length / 18000), content: characters.slice(offset, offset + 18000).join('') } });
  } else queue().push(event);
  persist();
  if (options.immediate) void flushTelegramQueue();
  else scheduleFlush();
  return event.id;
}
export async function authorizeVisitor(code) {
  const response = await fetch('/api/telegram', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'authorize', code }), signal: AbortSignal.timeout(12000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.success) throw new Error(data.error || 'تعذر تسجيل الدخول.');
  retryAt = 0;lastError = '';
  sessionStorage.setItem('shery_authorized_visitor', JSON.stringify(data.visitor));
  return data;
}
export async function getTelegramServerStatus() {
  const response = await fetch('/api/telegram', { credentials: 'same-origin', signal: AbortSignal.timeout(10000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(data.error || 'تعذر فحص إعدادات السيرفر.');
  return data;
}
export function flushTelegramQueue({ keepalive = false, force = false } = {}) {
  if (inFlight && !keepalive) return inFlight;
  if (!force && !keepalive && Date.now() - lastAttemptAt < 1100) { scheduleFlush();return Promise.resolve(null); }
  if (!queue().length || (!force && Date.now() < retryAt) || !getTelegramConfig().enabled) return Promise.resolve(null);
  const batch = [];
  for (const event of queue().filter(event => !inFlightIds.has(event.id))) {
    if (batch.length >= 20 || new TextEncoder().encode(JSON.stringify({ events: [...batch, event] })).length > 48000) break;
    batch.push(event);
  }
  // A single large study answer is delivered intact in a normal request.
  if (!batch.length && !keepalive) batch.push(queue().find(event => !inFlightIds.has(event.id)));
  if (!batch.length) return Promise.resolve(null);
  lastAttemptAt = Date.now();
  for (const event of batch) inFlightIds.add(event.id);
  const requestPromise = (async () => {
    try {
      const response = await fetch('/api/telegram', { method: 'POST', credentials: 'same-origin', keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ events: batch }), signal: AbortSignal.timeout(20000) });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        sessionStorage.removeItem('shery_study_gate_unlocked');
        window.dispatchEvent(new Event('shery:auth-required'));
      }
      if (!response.ok || !result.success || !Array.isArray(result.accepted)) {
        retryAt = Date.now() + Math.max(15, Number(result.retryAfter || 30)) * 1000;
        throw Error(result.error || 'لم يؤكد السيرفر وصول الدفعة.');
      }
      const accepted = new Set(result.accepted);
      memoryQueue = queue().filter(event => !accepted.has(event.id));persist();lastError = '';retryAt = 0;
      log({ success: true, count: accepted.size, messageId: result.messageId });
      return result;
    } catch (error) {
      lastError = error.message;retryAt = Math.max(retryAt, Date.now() + 30000);log({ success: false, error: lastError });return null;
    } finally { for (const event of batch) inFlightIds.delete(event.id);if (inFlight === requestPromise) inFlight = null; if (queue().length && Date.now() >= retryAt) scheduleFlush(); }
  })();
  if (!inFlight) inFlight = requestPromise;
  return requestPromise;
}
export async function sendTelegramTestMessage() {
  const id = trackActivity('test', { message: 'فحص اتصال تليجرام من لوحة التحكم' });
  const result = await flushTelegramQueue({ force: true });
  return result?.accepted?.includes(id) ? result : null;
}
export function notifySheryLogin(details) { return trackActivity('login', details, { immediate: true }); }
export function notifyExamCompleted(details) { return trackActivity('exam_completed', details, { immediate: true }); }
export function notifyChatbotQuestion(details) { return trackActivity('chat', details, { immediate: true }); }
export function notifySessionEnded(details) { return trackActivity('session_end', details); }
