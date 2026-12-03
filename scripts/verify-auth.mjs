import assert from 'node:assert/strict';
import { setTimeout as tick } from 'node:timers/promises';

process.env.STUDY_SESSION_SECRET = 'isolated-auth-regression-secret';
process.env.DATABASE_URL = '';
process.env.STUDY_ADMIN_PIN = 'obsolete-admin';
process.env.STUDY_TAREK_CODE = 'obsolete-owner';
process.env.STUDY_SHERY_CODE = 'obsolete-student';
const { default: session } = await import('../api/session.js');
let requestId = 0;
async function server(method, body, cookie = '') {
  const output = { status: 200, headers: {} };
  const req = { method, url: '/api/session', body, headers: { host: 'localhost:4176', origin: 'http://localhost:4176', cookie, 'x-forwarded-for': 'auth-fixture-' + ++requestId } };
  const res = { setHeader: (name, value) => { output.headers[name] = value; }, status: status => { output.status = status; return res; }, json: body => { output.body = body; return res; } };
  await session(req, res); return output;
}
for (const [code, role, admin] of [['توتي', 'shery', false], ['1617', 'tarek', true], ['١٦١٧', 'tarek', true]]) {
  const result = await server('POST', { action: 'authorize', code });
  assert.equal(result.status, 200); assert.equal(result.body.visitor.role, role); assert.equal(result.body.adminAuthenticated, admin);
  const confirmed = await server('GET', {}, result.headers['Set-Cookie'].split(';')[0]);
  assert.equal(confirmed.body.sessionAuthenticated, true); assert.equal(confirmed.body.visitor.admin, admin);
}
for (const code of ['شوشي', 'obsolete-admin', 'obsolete-owner', 'obsolete-student', '', 'wrong']) assert.equal((await server('POST', { action: 'authorize', code })).status, 401);
assert.equal((await server('POST', { action: 'authorize', code: 'توتي', requireAdmin: true })).status, 401);
const student = await server('POST', { action: 'authorize', code: 'توتي' });
const elevated = await server('POST', { action: 'authorize', code: '1617', requireAdmin: true }, student.headers['Set-Cookie'].split(';')[0]);
assert.equal(elevated.body.visitor.role, 'tarek'); assert.equal(elevated.body.visitor.admin, true);
delete process.env.STUDY_SESSION_SECRET;
delete process.env.TELEGRAM_BOT_TOKEN;
process.env.STUDY_STORAGE_SECRET_ACCESS_KEY = 'isolated-storage-signing-fallback';
const fallback = await server('POST', { action: 'authorize', code: 'توتي' });
assert.equal(fallback.status, 200);
assert.equal((await server('GET', {}, fallback.headers['Set-Cookie'].split(';')[0])).body.sessionAuthenticated, true);
process.env.STUDY_SESSION_SECRET = 'isolated-auth-regression-secret';
delete process.env.STUDY_STORAGE_SECRET_ACCESS_KEY;
console.log('PASS: fixed codes, obsolete-code rejection, signed-cookie persistence and admin identity.');

function storage() { const data = new Map(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key) }; }
globalThis.localStorage = storage(); globalThis.sessionStorage = storage(); globalThis.window = new EventTarget();
let mode = 'normal', cookie = '', auditStatus = 200, rejected, successCount = 0, renewalCount = 0;
window.addEventListener('shery:session-ready', () => successCount++);
window.addEventListener('shery:auth-required', () => renewalCount++);
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (path, options = {}) => {
  if (path === '/api/protected-delayed') return new Promise(resolve => { rejected = resolve; });
  if (path === '/api/protected') return json({ error: 'unauthorized fixture' }, 401);
  if (mode === 'offline') throw Error('Offline');
  if (mode === 'unavailable') return json({ error: 'service unavailable fixture' }, 503);
  if (mode === 'html') return new Response('<html>Static fallback</html>', { headers: { 'Content-Type': 'text/html' } });
  if (path === '/api/audit') {
    const body = JSON.parse(options.body);
    return json(auditStatus === 200 ? { success: true, stored: true, accepted: body.events.map(event => event.id) } : { error: 'audit conflict fixture' }, auditStatus);
  }
  assert.equal(path, '/api/session');
  const result = await server(options.method || 'GET', options.body ? JSON.parse(options.body) : {}, cookie);
  if (result.headers['Set-Cookie'] && mode !== 'blocked-cookie') cookie = result.headers['Set-Cookie'].split(';')[0];
  if (result.body.sessionAuthenticated) {
    result.body.telemetryConfigured = true;
    if (result.body.loginDelivery) result.body.loginDelivery = { ...result.body.loginDelivery, delivered: true, stored: true };
  }
  assert.equal(options.cache, 'no-store', 'Session requests must bypass browser caches.');
  return json(result.body, result.status);
};
const client = await import('../src/services/auditService.js');
const { apiRequest } = await import('../src/services/apiClient.js');
for (const failingMode of ['offline', 'unavailable', 'html', 'blocked-cookie']) {
  mode = failingMode; cookie = '';
  for (const code of ['توتي', '1617']) await assert.rejects(client.authorizeVisitor(code));
  assert.equal(successCount, 0, failingMode + ' must not display successful entry.');
  assert.equal(renewalCount, 0, failingMode + ' must not start a login loop.');
}
mode = 'normal';
assert.equal((await client.authorizeVisitor('توتي')).visitor.role, 'shery');
assert.equal((await client.authorizeVisitor('1617')).visitor.admin, true);
assert.equal((await client.authorizeVisitor('1617', { requireAdmin: true })).visitor.role, 'tarek');
await assert.rejects(client.authorizeVisitor('شوشي'));
console.log('PASS: API outage, HTML fallback and blocked cookies stay errors; confirmed passwords succeed.');

const delayed = apiRequest('/api/protected-delayed');
await client.authorizeVisitor('توتي');
rejected(json({ error: 'old request rejected' }, 401));
await assert.rejects(delayed);
await tick(0);
assert.equal(renewalCount, 0, 'A stale rejection must not close a newer login.');
await assert.rejects(apiRequest('/api/protected'));
await tick(0);
assert.equal(renewalCount, 0, 'A rejected background request cannot close a valid cookie session.');
client.trackActivity('test', { action: 'audit-conflict-fixture' });
auditStatus = 409;
await client.flushAuditQueue({ force: true });
assert.equal(renewalCount, 0, 'Audit actor conflicts are not login expiry.');
assert.ok(client.getAuditDeliveryState().pending > 0);
auditStatus = 200;
await client.flushAuditQueue({ force: true });
cookie = '';
await Promise.allSettled([apiRequest('/api/protected'), apiRequest('/api/protected')]);
await tick(0);
assert.equal(renewalCount, 1, 'Confirmed session expiry requests login once.');
console.log('PASS: stale requests and audit conflicts cannot reopen the gate; real expiry is handled once.');
