import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { loadEnv } from 'vite';
import { describeAuditEvent, conversationText } from '../src/services/auditPresentation.js';

const env = loadEnv('test', process.cwd(), '');
if (!env.STUDY_TEST_BRANCH_ID || env.DATABASE_URL === loadEnv('development', process.cwd(), '').DATABASE_URL) throw Error('Use an isolated .env.test.local database.');
Object.assign(process.env, env);
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const [{ default: session }, { default: audit }, { getPool }] = await Promise.all([import('../api/session.js'), import('../api/audit.js'), import('../server/database.js')]);
const pool = getPool(), marker = randomUUID();
async function call(method, url, body, cookie = '', handler = audit) {
  const result = { status: 200, headers: {} };
  const req = { method, url, body, headers: { host: 'localhost:4176', origin: 'http://localhost:4176', cookie, 'x-forwarded-for': 'audit-test-' + marker } };
  const res = { setHeader: (key, value) => { result.headers[key] = value; }, status: status => { result.status = status; return res; }, json: body => { result.body = body; return res; } };
  await handler(req, res); return result;
}
async function login(code) {
  const result = await call('POST', '/api/session', { action: 'authorize', code }, '', session);
  assert.equal(result.status, 200); return result.headers['Set-Cookie'].split(';')[0];
}
const event = (id, details, at = Date.now()) => ({ id, type: 'chat', at, actorRole: 'shery', details });
async function ingest(events, cookie) {
  const result = await call('POST', '/api/audit', { events }, cookie);
  assert.equal(result.status, 200, result.body?.error); return result;
}
try {
  const owner = await login('1617'), student = await login('توتي');
  const question = 'سؤال كامل عن الكيرالية ' + marker;
  const response = 'شرح كامل بالعربي مع الصيغ الكيميائية C₆H₁₂O₆\n'.repeat(2500) + 'END-' + marker;
  const details = { action: 'chat_response', phase: 'response', exchangeId: marker, question, response, doctorName: 'دكتور الاختبار', lectureTitle: 'ملف الكيمياء', mode: 'academic' };
  await ingest([event(marker + '-question', { ...details, action: 'chat_question', phase: 'question', response: undefined }), event(marker + '-response', details)], student);
  const listed = await call('GET', '/api/audit?summary=1&type=chat&actor=shery&search=' + encodeURIComponent(question), {}, owner);
  assert.equal(listed.status, 200, listed.body?.error);
  assert.equal(listed.body.events.length, 1, 'An answered exchange should appear once.');
  const row = listed.body.events[0];
  assert.ok(row.details.responsePreview.length <= 240); assert.equal(row.details.response, undefined);
  assert.ok(JSON.stringify(listed.body).length < 6000, 'Lists must not transfer the entire long response.');
  const full = await call('GET', '/api/audit?id=' + row.sequence, {}, owner);
  assert.equal(full.status, 200); assert.equal(full.body.event.details.question, question); assert.equal(full.body.event.details.response, response);
  assert.equal((await call('GET', '/api/audit?id=' + row.sequence, {}, student)).status, 403);
  assert.equal((await call('GET', '/api/audit?ids=' + row.sequence, {}, owner)).body.events[0].details.response, response);
  assert.match(describeAuditEvent(full.body.event), /سؤال ورد كامل/);
  console.log('PASS: paired chat history, complete long answers, lightweight lists, search and admin-only detail/export.');

  const legacy = { question: 'سؤال قديم ' + marker, phase: 'response', responseSnippet: 'رد قديم كامل\n'.repeat(4000) };
  const encoded = JSON.stringify(legacy), split = Math.floor(encoded.length / 2), reportId = 'report-' + marker;
  await ingest([event('part1-' + marker, { reportId, part: 1, parts: 2, content: encoded.slice(0, split) }), event('part2-' + marker, { reportId, part: 2, parts: 2, content: encoded.slice(split) })], student);
  const old = await call('GET', '/api/audit?summary=1&type=chat&search=' + encodeURIComponent(legacy.question), {}, owner);
  assert.equal(old.status, 200); assert.equal(old.body.events.length, 1);
  const restored = await call('GET', '/api/audit?id=' + old.body.events[0].sequence, {}, owner);
  assert.equal(restored.body.event.details.responseSnippet, legacy.responseSnippet);
  assert.equal(conversationText(restored.body.event).response, legacy.responseSnippet);
  assert.match(describeAuditEvent({ type: 'action', action: 'action', details: { label: 'افتح الملف' } }), /افتح الملف/);
  assert.match(describeAuditEvent({ type: 'action', details: { action: 'selection_changed', label: 'الدكتور', selected: 'دكتور وجدي' } }), /دكتور وجدي/);
  console.log('PASS: historical fragmented replies are reconstructed; old and new action labels are readable.');

  const counts = async () => (await pool.query(`SELECT (SELECT count(*)::text FROM study_documents) AS documents,
    (SELECT count(*)::text FROM voice_notes) AS voices,(SELECT count(*)::text FROM study_files) AS files,
    (SELECT md5(COALESCE(string_agg(key||value::text,'' ORDER BY key),'')) FROM study_documents) AS content`)).rows[0];
  const originalData = await counts(), oldTime = Date.now() - 60000;
  const oldQueued = event('old-queue-' + marker, { phase: 'question', question: 'Old offline event' }, oldTime);
  await ingest([oldQueued], student);
  const countBefore = (await pool.query('SELECT count(*)::text AS count FROM audit_logs')).rows[0].count;
  assert.equal((await call('POST', '/api/audit', { action: 'clear', confirm: 'clear-all-audit-logs' }, student)).status, 403);
  assert.equal((await call('POST', '/api/audit', { action: 'clear' }, owner)).status, 400);
  assert.equal((await pool.query('SELECT count(*)::text AS count FROM audit_logs')).rows[0].count, countBefore);
  await assert.rejects(pool.query('DELETE FROM audit_logs WHERE event_id=$1', [oldQueued.id]), /append-only/);
  const clearRequestId = randomUUID();
  const cleared = await call('POST', '/api/audit', { action: 'clear', confirm: 'clear-all-audit-logs', requestId: clearRequestId }, owner);
  assert.equal(cleared.status, 200, cleared.body?.error); assert.ok(Number(cleared.body.deleted_count) > 0);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM audit_logs')).rows[0].count, 0);
  assert.deepEqual(await counts(), originalData, 'Clearing audit history cannot clear chat documents, study data or uploads.');
  await ingest([oldQueued, { ...event('legacy-after-clear-' + marker, { action: 'legacy_import', question: 'old archive', timestamp: oldTime }), type: 'legacy_chat' }], student);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM audit_logs')).rows[0].count, 0, 'Offline queues and archives cannot resurrect cleared history.');
  await delay(10);
  const fresh = event('new-after-clear-' + marker, { phase: 'response', question: 'New question', response: 'New response' });
  await ingest([fresh], student);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM audit_logs')).rows[0].count, 1);
  const repeated = await call('POST', '/api/audit', { action: 'clear', confirm: 'clear-all-audit-logs', requestId: clearRequestId }, owner);
  assert.equal(repeated.body.generation, cleared.body.generation);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM audit_logs')).rows[0].count, 1, 'Retrying a completed clear cannot delete newer activity.');
  await assert.rejects(pool.query('UPDATE audit_logs SET action=$1 WHERE event_id=$2', ['edited', fresh.id]), /append-only/);
  await assert.rejects(pool.query('DELETE FROM audit_logs WHERE event_id=$1', [fresh.id]), /append-only/);
  assert.equal((await call('GET', '/api/audit?id=' + row.sequence, {}, owner)).status, 404);
  console.log('PASS: confirmed admin clearing, unchanged study data/files, stale-queue protection and new activity after clearing.');

  const memoryStore = () => { const items = new Map(); return { getItem: name => items.get(name) ?? null, setItem: (name, value) => items.set(name, String(value)), removeItem: name => items.delete(name) }; };
  globalThis.localStorage = memoryStore(); globalThis.sessionStorage = memoryStore(); globalThis.window = new EventTarget();
  const { clearLocalAuditHistory, trackActivity, getAuditDeliveryState } = await import('../src/services/auditService.js');
  const cutoff = Date.now() - 5000;
  localStorage.setItem('shery_audit_outbox_v1', JSON.stringify([{ id: 'old', at: cutoff - 1 }, { id: 'new', at: cutoff + 1 }]));
  localStorage.setItem('shery_study_chat_log', JSON.stringify([{ id: 'old', timestamp: cutoff - 1 }, { id: 'new', timestamp: cutoff + 1 }]));
  localStorage.setItem('shery_chat_history_v1', 'original chat must remain');
  clearLocalAuditHistory(new Date(cutoff).toISOString());
  assert.equal(getAuditDeliveryState().pending, 1);
  assert.equal(JSON.parse(localStorage.getItem('shery_study_chat_log'))[0].id, 'new');
  assert.equal(localStorage.getItem('shery_chat_history_v1'), 'original chat must remain');
  trackActivity('chat', { phase: 'response', question, response });
  const queued = JSON.parse(localStorage.getItem('shery_audit_outbox_v1'));
  assert.equal(queued.filter(item => item.type === 'chat').length, 1, 'A long chat answer should stay a complete exchange.');
  assert.equal(queued.find(item => item.type === 'chat').details.response, response);
  console.log('PASS: local cleanup preserves newer events and original chats; long replies stay intact in the outbox.');
} finally { await pool.end(); }
