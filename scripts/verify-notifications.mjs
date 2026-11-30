import assert from 'node:assert/strict';
import telegram from '../api/telegram.js';
import email from '../api/send-email.js';

// No real Telegram or email requests are made by this regression suite.
process.env.TELEGRAM_BOT_TOKEN = 'mock-server-token';
process.env.TELEGRAM_CHAT_ID = 'mock-chat';
process.env.STUDY_ADMIN_PIN = 'mock-admin-pin';
process.env.NODE_ENV = 'test';
delete process.env.RESEND_API_KEY;
delete process.env.RESEND_FROM_EMAIL;
const calls = [];
globalThis.fetch = async (url, options) => {
  calls.push({ url, options });
  return { ok: true, status: 200, json: async () => ({ ok: true, result: { message_id: 9 }, id: 'mock-email-id' }) };
};
function request(method, body, cookie = '', extras = {}) {
  return { method, body, headers: { host: 'study.test', origin: 'https://study.test', cookie, ...extras }, socket: { remoteAddress: '127.0.0.1' } };
}
async function run(handler, req) {
  const result = { code: 200, headers: {} };
  const res = { setHeader: (key, value) => { result.headers[key] = value; }, status: code => { result.code = code;return res; }, json: body => { result.body = body;return res; } };
  await handler(req, res);return result;
}
const auth = await run(telegram, request('POST', { action: 'authorize', code: 'توتي' }));
assert.equal(auth.code, 200);
assert.ok(auth.headers['Set-Cookie'].includes('HttpOnly; SameSite=Strict'));
const visitorCookie = auth.headers['Set-Cookie'].split(';')[0];
const admin = await run(telegram, request('POST', { action: 'authorize', code: 'mock-admin-pin' }, visitorCookie));
const adminCookie = admin.headers['Set-Cookie'].split(';')[0];
assert.equal(admin.body.visitor.role, 'shery', 'Admin tools must not change the current study visitor');
assert.equal((await run(telegram, request('GET', {}, visitorCookie))).code, 401);
assert.equal((await run(telegram, request('GET', {}, adminCookie))).body.configured, true);
assert.equal((await run(telegram, request('POST', {}, visitorCookie, { origin: 'https://evil.test' }))).code, 403);
assert.equal((await run(telegram, request('POST', { events: [] }))).code, 401);
const event = { id: 'test-event-1', at: Date.now(), type: 'chat', details: { question: 'x < y & z', answer: 'a > b' } };
const delivered = await run(telegram, request('POST', { events: [event], botToken: 'attacker-token', chatId: 'attacker-chat' }, visitorCookie));
assert.equal(delivered.body.success, true);
assert.ok(calls[0].url.includes('mock-server-token'));
const payload = JSON.parse(calls[0].options.body);
assert.equal(payload.chat_id, 'mock-chat');
assert.equal(payload.parse_mode, undefined, 'Chemical symbols and arbitrary text must not become Telegram markup');
assert.ok(payload.text.includes('x < y & z'));
assert.equal((await run(telegram, request('POST', { events: [event] }, visitorCookie))).body.success, true);
assert.equal(calls.length, 1, 'An acknowledged event must not be dispatched twice');
const next = { ...event, id: 'test-event-2' };
await run(telegram, request('POST', { events: [event, next] }, visitorCookie));
assert.equal(calls.length, 2, 'Mixed retries only send previously unseen events');
const long = { ...event, id: 'long', details: { fullAnswer: 'أ'.repeat(18000) } };
await run(telegram, request('POST', { events: [long] }, visitorCookie));
assert.ok(calls.at(-1).url.endsWith('/sendDocument'));
const attachment = JSON.parse(await calls.at(-1).options.body.get('document').text());
assert.equal(attachment.events[0].details.fullAnswer.length, 18000);
assert.equal((await run(telegram, request('POST', { events: [{ ...event, id: 'bad', type: 'arbitrary' }] }, visitorCookie))).code, 400);
assert.equal((await run(telegram, request('POST', { events: [{ ...event, id: 'test', type: 'test' }] }, visitorCookie))).code, 403);
assert.equal((await run(email, request('POST', { subject: 'Test', text: 'Text' }, visitorCookie))).code, 403);
assert.equal((await run(email, request('POST', { subject: 'Test', text: 'Text' }, adminCookie))).code, 503, 'Missing email setup must never claim successful delivery');
process.env.RESEND_API_KEY = 'mock-email-key';
process.env.RESEND_FROM_EMAIL = 'system@verified.test';
process.env.STUDY_EMAIL_TO = 'shery@recipient.test';
const sentEmail = await run(email, request('POST', { subject: 'Test', text: 'Full message', to: 'attacker@test.invalid', resendApiKey: 'attacker-key' }, adminCookie));
assert.equal(sentEmail.body.success, true);
const emailRequest = calls.at(-1);
assert.equal(emailRequest.options.headers.Authorization, 'Bearer mock-email-key');
assert.deepEqual(JSON.parse(emailRequest.options.body).to, ['shery@recipient.test']);
assert.ok(JSON.parse(emailRequest.options.body).from.includes('system@verified.test'));

// Browser outbox: persist failed events, retry, deduplicate concurrent flushes.
const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) };
globalThis.sessionStorage = { ...globalThis.localStorage };
globalThis.window = new EventTarget();
const service = await import('../src/services/telegramService.js');
let fail = true, browserRequests = 0;
globalThis.fetch = async (_url, options) => {
  browserRequests++;
  if (fail) return { ok: false, status: 502, json: async () => ({ error: 'mock network failure' }) };
  const body = JSON.parse(options.body);
  return { ok: true, status: 200, json: async () => ({ success: true, accepted: body.events.map(e => e.id), messageId: 10 }) };
};
service.trackActivity('action', { label: 'ملف', apiKey: 'secret', nested: { password: 'secret' } });
const saved = JSON.parse(storage.get('shery_telegram_outbox_v2'))[0];
assert.equal(saved.details.apiKey, '[محجوب]');
assert.equal(saved.details.nested.password, '[محجوب]');
await service.flushTelegramQueue({ force: true });
assert.equal(service.getTelegramDeliveryState().pending, 1);
fail = false;
await Promise.all([service.flushTelegramQueue({ force: true }), service.flushTelegramQueue({ force: true })]);
assert.equal(service.getTelegramDeliveryState().pending, 0);
assert.equal(browserRequests, 2);
service.trackActivity('chat', { answer: 'أ'.repeat(100000) });
const fragments = JSON.parse(storage.get('shery_telegram_outbox_v2'));
assert.ok(fragments.length > 1);
const rebuilt = JSON.parse(fragments.map(part => part.details.content).join(''));
assert.equal(rebuilt.answer.length, 100000, 'Large reports are fragmented without losing text');
assert.ok(fragments.every(part => new TextEncoder().encode(JSON.stringify(part)).length < 80000));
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
console.log('PASS: authenticated server-only credentials, origin checks, role protection, event deduplication, intact long reports, real email acknowledgements, secret redaction and persistent retry queue. No external messages sent.');
