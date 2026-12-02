import assert from 'node:assert/strict';
import telegram from '../api/telegram.js';
import email from '../api/send-email.js';

// All provider requests are mocked. Never send real Telegram/email messages here.
process.env.TELEGRAM_BOT_TOKEN = 'mock-server-token';
process.env.TELEGRAM_CHAT_ID = 'mock-chat';
process.env.STUDY_ADMIN_PIN = 'mock-admin-pin';
process.env.STUDY_SESSION_SECRET = 'mock-stable-session-secret';
process.env.NODE_ENV = 'test';
for (const key of ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'RESEND_API_KEY', 'RESEND_FROM_EMAIL']) delete process.env[key];
const calls = [];
const ok = () => ({ ok: true, status: 200, json: async () => ({ ok: true, result: { message_id: 9 }, id: 'mock-email-id' }) });
const failed = () => ({ ok: false, status: 502, json: async () => ({ ok: false, description: 'Mock provider failure' }) });
let provider = async () => ok();
globalThis.fetch = async (url, options) => { calls.push({ url, options });return provider(url, options); };
function request(method, body, cookie = '', extras = {}) {
  return { method, body, url: '/api/telegram', headers: { host: 'study.test', origin: 'https://study.test', cookie, ...extras }, socket: { remoteAddress: '127.0.0.1' } };
}
async function run(handler, req) {
  const result = { code: 200, headers: {} };
  const res = { setHeader: (key, value) => { result.headers[key] = value; }, status: code => { result.code = code;return res; }, json: body => { result.body = body;return res; } };
  await handler(req, res);return result;
}
const auth = await run(telegram, request('POST', { action: 'authorize', code: '  توتى  ', loginEventId: 'gate-login' }));
assert.equal(auth.code, 200);
assert.equal(auth.body.visitor.role, 'shery');
assert.equal(auth.body.loginDelivery.delivered, true);
assert.equal(auth.body.loginDelivery.eventId, 'gate-login');
assert.ok(auth.headers['Set-Cookie'].includes('HttpOnly; SameSite=Lax'));
const visitorCookie = auth.headers['Set-Cookie'].split(';')[0];
const event = { id: 'event-1', at: Date.now(), type: 'chat', actorRole: 'shery', details: { question: 'x < y & z', responseSnippet: 'a > b: full answer', doctor: 'محاسن' } };
let before = calls.length;
assert.equal((await run(telegram, request('POST', { events: [{ ...event, id: 'gate-login', type: 'login' }] }, visitorCookie))).body.messageId, 9);
assert.equal(calls.length, before, 'The browser retry uses the server login receipt instead of sending twice');
const admin = await run(telegram, request('POST', { action: 'authorize', code: 'mock-admin-pin', requireAdmin: true }, visitorCookie));
const adminCookie = admin.headers['Set-Cookie'].split(';')[0];
assert.equal(admin.body.visitor.role, 'shery', 'Opening admin tools must not silently change the study visitor to Tarek');
assert.equal(calls.length, before, 'Admin elevation does not send a Shery login');
const tarek = await run(telegram, request('POST', { action: 'authorize', code: 'شوشي' }));
const tarekCookie = tarek.headers['Set-Cookie'].split(';')[0];
assert.equal(calls.length, before, 'Owner login stays silent');
const skipped = await run(telegram, request('POST', { events: [{ ...event, actorRole: 'tarek' }] }, tarekCookie));
assert.equal(skipped.body.skipped, true);
assert.equal(calls.length, before);
assert.equal((await run(telegram, request('POST', { events: [event] }, tarekCookie))).code, 409, 'Never acknowledge Shery events under the owner session');
assert.equal((await run(telegram, request('POST', { events: [event] }))).code, 401, 'Anonymous requests must not be mislabeled Shery');
assert.equal((await run(telegram, request('POST', {}, visitorCookie, { origin: 'https://evil.test' }))).code, 403);
assert.equal((await run(telegram, request('POST', { action: 'authorize', code: 'wrong' }))).code, 401);
const deniedAdmin = await run(telegram, request('POST', { action: 'authorize', code: 'wrong', requireAdmin: true }));
assert.equal(deniedAdmin.code, 401);assert.ok(!deniedAdmin.body.error.includes('1617'));

const delivered = await run(telegram, request('POST', { events: [event], botToken: 'attacker-token', chatId: 'attacker-chat' }, visitorCookie));
assert.equal(delivered.body.messageId, 9);
let payload = JSON.parse(calls.at(-1).options.body);
assert.ok(calls.at(-1).url.includes('mock-server-token'));
assert.equal(payload.chat_id, 'mock-chat');
assert.equal(payload.parse_mode, undefined);
for (const value of ['x < y & z', 'a > b: full answer', 'محاسن']) assert.ok(payload.text.includes(value));
before = calls.length;
await run(telegram, request('POST', { events: [event] }, visitorCookie));
assert.equal(calls.length, before, 'Confirmed events are deduplicated');
await run(telegram, request('POST', { events: [event, { ...event, id: 'event-2' }] }, visitorCookie));
assert.equal(calls.length, before + 1, 'Mixed retries send only unseen events');
for (const type of ['action', 'file_view', 'note', 'points', 'session_start', 'session_end', 'exam_answer', 'exam_completed', 'essay_answer']) {
  await run(telegram, request('POST', { events: [{ ...event, id: 'detail-' + type, type, details: { label: 'تفاصيل لا تضيع', elapsed: '12 دقيقة', nested: { content: 'المحتوى الكامل' } } }] }, visitorCookie));
  payload = JSON.parse(calls.at(-1).options.body);
  for (const text of ['تفاصيل لا تضيع', '12 دقيقة', 'المحتوى الكامل']) assert.ok(payload.text.includes(text), type + ' details preserved');
}
const long = { ...event, id: 'long-answer', details: { responseSnippet: 'أ'.repeat(18000) } };
await run(telegram, request('POST', { events: [long] }, visitorCookie));
assert.ok(calls.at(-1).url.endsWith('/sendDocument'));
assert.equal(JSON.parse(await calls.at(-1).options.body.get('document').text()).events[0].details.responseSnippet.length, 18000);

// A failing authorize must preserve access AND explicitly request browser retry.
provider = async () => failed();
const failedLogin = await run(telegram, request('POST', { action: 'authorize', code: 'توتي', loginEventId: 'failed-gate-login' }));
assert.equal(failedLogin.code, 200);assert.equal(failedLogin.body.loginDelivery.delivered, false);
provider = async () => ok();
assert.equal((await run(telegram, request('POST', { events: [{ ...event, type: 'login', id: 'failed-gate-login' }] }, visitorCookie))).body.messageId, 9);

// Duplicate/concurrent failures must not become false successes on retry.
let resolveProvider;
provider = () => new Promise(resolve => { resolveProvider = resolve; });
const concurrentEvent = { ...event, id: 'concurrent-failure' };
let completed = 0;
before = calls.length;
const first = run(telegram, request('POST', { events: [concurrentEvent] }, visitorCookie)).then(value => { completed++;return value; });
const second = run(telegram, request('POST', { events: [concurrentEvent] }, visitorCookie)).then(value => { completed++;return value; });
await new Promise(resolve => setTimeout(resolve, 0));
assert.equal(completed, 0, 'A duplicate cannot be acknowledged before the provider completes');
assert.equal(calls.length, before + 1);
resolveProvider(failed());
for (const result of await Promise.all([first, second])) assert.equal(result.code, 502);
provider = async () => ok();
assert.equal((await run(telegram, request('POST', { events: [concurrentEvent] }, visitorCookie))).body.messageId, 9);
assert.equal(calls.length, before + 2, 'A rejected receipt is removed and the message really retried');
// Even a 200/ok provider reply without a message ID cannot confirm delivery.
provider = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, result: {} }) });
assert.equal((await run(telegram, request('POST', { events: [{ ...event, id: 'missing-message-id' }] }, visitorCookie))).code, 502);
provider = async () => ok();

// Announcement feature and email delivery remain compatible, with no real sends.
const published = await run(telegram, request('POST', { action: 'publishAnnouncement', headline: 'x < y', message: 'A & B', badge: '<تعليمات>' }, adminCookie));
assert.equal(published.body.success, true);
payload = JSON.parse(calls.at(-2).options.body);
assert.ok(payload.text.includes('x &lt; y'));assert.ok(payload.text.includes('A &amp; B'));
assert.equal((await run(email, request('POST', { subject: 'Test', text: 'Text' }, adminCookie))).code, 503);
process.env.RESEND_API_KEY = 'mock-email-key';process.env.RESEND_FROM_EMAIL = 'system@verified.test';process.env.STUDY_EMAIL_TO = 'shery@recipient.test';
const sentEmail = await run(email, request('POST', { subject: 'Test', text: 'Full message', to: 'attacker@test.invalid' }, adminCookie));
assert.equal(sentEmail.body.success, true);
assert.deepEqual(JSON.parse(calls.at(-1).options.body).to, ['shery@recipient.test']);

// Persistent browser outbox, role changes, fallback entry and login recovery.
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
globalThis.sessionStorage = { ...globalThis.localStorage };
globalThis.window = new EventTarget();
const service = await import('../src/services/telegramService.js');
let fail = true, browserRequests = 0, role = 'shery', loginDelivered = true;
const browserApi = async (_url, options) => {
  const body = JSON.parse(options.body);
  if (body.action === 'authorize') return { ok: true, status: 200, json: async () => ({ success: true, sessionAuthenticated: true, telemetryConfigured: true, adminAuthenticated: !!body.requireAdmin, visitor: { id: 'browser-actor', role }, loginDelivery: { delivered: loginDelivered, eventId: body.loginEventId, messageId: loginDelivered ? 10 : undefined } }) };
  if (body.action === 'sessionStatus') return { ok: true, status: 200, json: async () => ({ telemetryConfigured: true, sessionAuthenticated: true, visitor: { id: 'browser-actor', role } }) };
  browserRequests++;
  if (fail) return { ok: false, status: 502, json: async () => ({ error: 'mock network failure' }) };
  return { ok: true, status: 200, json: async () => ({ success: true, accepted: body.events.map(e => e.id), messageId: 10 }) };
};
globalThis.fetch = browserApi;
await service.authorizeVisitor('توتي');
assert.equal(service.getTelegramDeliveryState().pending, 0, 'An already delivered server login is not queued again');
service.trackActivity('action', { label: 'ملف', apiKey: 'secret', nested: { password: 'secret' } });
const saved = JSON.parse(storage.get('shery_telegram_outbox_v2'))[0];
assert.equal(saved.details.apiKey, '[محجوب]');assert.equal(saved.details.nested.password, '[محجوب]');
await service.flushTelegramQueue({ force: true });assert.equal(service.getTelegramDeliveryState().pending, 1);
role = 'tarek';await service.authorizeVisitor('شوشي');
assert.equal(service.getTelegramDeliveryState().pending, 1, 'Owner entry must not delete Shery pending activity');
service.trackActivity('action', { label: 'owner activity' });
const heldRequests = browserRequests;
await service.flushTelegramQueue({ force: true });
assert.equal(browserRequests, heldRequests, 'Shery events wait while the owner is signed in');
role = 'shery';await service.authorizeVisitor('توتي');
fail = false;
await Promise.all([service.flushTelegramQueue({ force: true }), service.flushTelegramQueue({ force: true })]);
assert.equal(service.getTelegramDeliveryState().pending, 0);
assert.equal(browserRequests, heldRequests + 1);
loginDelivered = false;fail = true;
await service.authorizeVisitor('توتي', { deviceInfo: { deviceType: 'Test phone' } });
await service.flushTelegramQueue({ force: true });
const pendingLogin = JSON.parse(storage.get('shery_telegram_outbox_v2'));
assert.ok(pendingLogin.some(e => e.type === 'login' && e.details.deviceInfo.deviceType === 'Test phone'));
fail = false;await service.flushTelegramQueue({ force: true });
assert.equal(service.getTelegramDeliveryState().pending, 0);
loginDelivered = true;
// A stale Tarek marker must not suppress the freshly authorized Shery identity.
storage.set('shery_current_visitor', JSON.stringify({ role: 'tarek' }));
assert.ok(service.trackActivity('action', { label: 'Shery after owner' }));
await service.flushTelegramQueue({ force: true });
// A success flag without an actual Telegram acknowledgement must retain the event.
service.trackActivity('action', { label: 'missing receipt' });
globalThis.fetch = async (_url, options) => ({ ok: true, status: 200, json: async () => ({ success: true, accepted: JSON.parse(options.body).events.map(e => e.id) }) });
await service.flushTelegramQueue({ force: true });assert.equal(service.getTelegramDeliveryState().pending, 1);
globalThis.fetch = browserApi;await service.flushTelegramQueue({ force: true });
service.trackActivity('chat', { answer: 'أ'.repeat(100000) });
const fragments = JSON.parse(storage.get('shery_telegram_outbox_v2'));
assert.ok(fragments.length > 1);
assert.equal(JSON.parse(fragments.map(part => part.details.content).join('')).answer.length, 100000);
while (service.getTelegramDeliveryState().pending) await service.flushTelegramQueue({ force: true });

// Lifecycle: duplicate initialization must not attach duplicate listeners,
// backgrounding is a pause, and pagehide only records one close event.
class Surface {
  listeners = new Map();
  addEventListener(name, fn) { if (!this.listeners.has(name)) this.listeners.set(name, new Set());this.listeners.get(name).add(fn); }
  removeEventListener(name, fn) { this.listeners.get(name)?.delete(fn); }
  emit(name) { for (const fn of this.listeners.get(name) || []) fn({ type: name }); }
  get listenerCount() { return [...this.listeners.values()].reduce((n, value) => n + value.size, 0); }
}
const page = new Surface(), browser = new Surface();
page.visibilityState = 'visible';
browser.innerWidth = 1000;browser.innerHeight = 800;browser.screen = { width: 1000, height: 800 };
globalThis.window = browser;globalThis.document = page;
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Windows Chrome' } });
const originalInterval = globalThis.setInterval, originalClear = globalThis.clearInterval;
let intervals = 0;
globalThis.setInterval = () => ++intervals;
globalThis.clearInterval = () => --intervals;
const captured = [];
globalThis.fetch = async (_url, options) => {
  const body = JSON.parse(options.body);captured.push(...body.events);
  return { ok: true, status: 200, json: async () => ({ success: true, accepted: body.events.map(e => e.id), messageId: 11 }) };
};
const tracker = await import('../src/services/activityTracker.js');
tracker.setVisitorIdentity({ role: 'shery', label: 'Shery', color: 'green' });
const cleanup = tracker.initSessionTracker();tracker.initSessionTracker();
assert.equal(intervals, 1);
assert.equal(tracker.getSessionsLog().length, 1);
page.visibilityState = 'hidden';page.emit('visibilitychange');
browser.emit('pagehide');browser.emit('pagehide');
await new Promise(resolve => setTimeout(resolve, 0));
while (service.getTelegramDeliveryState().pending) await service.flushTelegramQueue({ force: true });
assert.equal(captured.filter(event => event.type === 'session_end').length, 1);
assert.equal(captured.filter(event => event.type === 'session_pause').length, 1);
cleanup();assert.equal(page.listenerCount, 0);assert.equal(browser.listenerCount, 0);assert.equal(intervals, 0);
globalThis.setInterval = originalInterval;globalThis.clearInterval = originalClear;

// Offline entry is study access, never a fabricated authenticated session.
globalThis.window = new EventTarget();
globalThis.fetch = async () => { throw Error('Offline'); };
const localEntry = await service.authorizeVisitor('توتي');
assert.equal(localEntry.sessionAuthenticated, false);
assert.equal(service.getTelegramDeliveryState().pending, 1, 'Offline login remains queued');
await assert.rejects(() => service.authorizeVisitor('شوشي', { requireAdmin: true }));
await assert.rejects(() => service.authorizeVisitor('wrong'));
let telemetrySends = 0;
globalThis.fetch = async (_url, options) => {
  const body = JSON.parse(options.body);
  if (body.action === 'sessionStatus') return { ok: true, status: 200, json: async () => ({ telemetryConfigured: false, sessionAuthenticated: false }) };
  telemetrySends++;throw Error('No sends expected without session');
};
await service.flushTelegramQueue({ force: true });assert.equal(telemetrySends, 0);
globalThis.fetch = browserApi;
await service.flushTelegramQueue({ force: true });assert.equal(service.getTelegramDeliveryState().pending, 0);
globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ error: 'Wrong code' }) });
await assert.rejects(() => service.authorizeVisitor('توتي'), /Wrong code/);
console.log('PASS: confirmed login and retry, concurrent failed receipts, full activity/answers, Shery-only delivery, preserved roles/outbox, offline recovery, lifecycle, redaction, announcements and email compatibility. No external messages sent.');
