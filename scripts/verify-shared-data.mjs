import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnv } from 'vite';
import { mergeChanges, mergeImported } from '../src/services/dataMerge.js';

const env = loadEnv('test', process.cwd(), '');
if (!env.STUDY_TEST_BRANCH_ID || env.DATABASE_URL === loadEnv('development', process.cwd(), '').DATABASE_URL) throw Error('An isolated .env.test.local verification branch is required.');
Object.assign(process.env, env);
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const [{ default: session }, { default: audit }, { default: documents }, { default: voices }, { default: files }, { getPool }, { storageClient, bucketName }, { DeleteObjectCommand }] = await Promise.all([
  import('../api/session.js'), import('../api/audit.js'), import('../api/study-data.js'), import('../api/voice-notes.js'), import('../api/files.js'),
  import('../server/database.js'), import('../server/storage.js'), import('@aws-sdk/client-s3')
]);
const pool = getPool(), suffix = randomUUID(), objects = [];
const fetchNetwork = globalThis.fetch;
globalThis.fetch = (url, options) => {
  assert.ok(!String(url).includes('api.telegram.org'), 'No Telegram transport may run.');
  return fetchNetwork(url, options);
};
const host = 'localhost:4176';
async function request(handler, method, url, body, cookie = '', extraHeaders = {}) {
  const req = { method, url, body: body || {}, headers: { host, origin: 'http://' + host, cookie, 'user-agent': 'verification-browser', ...extraHeaders }, socket: { remoteAddress: 'test-' + suffix } };
  const result = { status: 200, headers: {} };
  const res = { setHeader: (key, value) => { result.headers[key] = value; }, status: code => { result.status = code; return res; }, json: value => { result.body = value; return res; }, end: () => res };
  await handler(req, res); return result;
}
async function login(code, requireAdmin = false) {
  const result = await request(session, 'POST', '/api/session', { action: 'authorize', code, requireAdmin });
  assert.equal(result.status, 200, result.body?.error);
  return result.headers['Set-Cookie'].split(';')[0];
}
try {
  const owner = await login('1617', true), student = await login('توتي');
  assert.equal((await request(audit, 'GET', '/api/audit', null, student)).status, 403);
  assert.equal((await request(documents, 'GET', '/api/study-data?key=notes')).status, 401);
  assert.equal((await request(documents, 'GET', '/api/study-data?key=notes', null, owner, { origin: 'https://other.example' })).status, 403);
  assert.equal((await request(documents, 'POST', '/api/study-data', { action: 'save', key: 'courses', value: [], revision: 0 }, student)).status, 403);
  const initialNotes = await request(documents, 'GET', '/api/study-data?key=notes', null, owner);
  assert.equal(initialNotes.status, 200, initialNotes.body?.error);
  const existing = initialNotes.body.document;
  const baseline = existing?.value || [];
  const note = { id: 'note-' + suffix, title: 'Cross-device fixture' };
  let saved = await request(documents, 'POST', '/api/study-data', { action: 'save', key: 'notes', value: [...baseline, note], revision: existing?.revision || 0 }, owner);
  assert.equal(saved.status, 200, saved.body?.error);
  const revision = saved.body.document.revision;
  assert.ok((await request(documents, 'GET', '/api/study-data?key=notes', null, student)).body.document.value.some(item => item.id === note.id));
  const concurrent = await Promise.all(['a', 'b'].map(value => request(documents, 'POST', '/api/study-data', { action: 'save', key: 'notes', revision, value: [...baseline, { ...note, title: value }] }, student)));
  assert.deepEqual(concurrent.map(result => result.status).sort(), [200, 409], 'Concurrent writes cannot silently overwrite each other.');
  const current = (await request(documents, 'GET', '/api/study-data?key=notes', null, owner)).body.document;
  const removed = await request(documents, 'POST', '/api/study-data', { action: 'save', key: 'notes', revision: current.revision, value: current.value.filter(item => item.id !== note.id) }, student);
  assert.equal(removed.status, 200);
  const imported = await request(documents, 'POST', '/api/study-data', { action: 'migrate', key: 'notes', importId: 'test-' + suffix, value: [note, { id: 'import-' + suffix, title: 'Legacy phone note' }] }, owner);
  assert.equal(imported.status, 200);
  assert.ok(!imported.body.document.value.some(item => item.id === note.id), 'Deleted notes must not return from a stale phone.');
  assert.ok(imported.body.document.value.some(item => item.id === 'import-' + suffix));
  const again = await request(documents, 'POST', '/api/study-data', { action: 'migrate', key: 'notes', importId: 'test-' + suffix, value: [note] }, owner);
  assert.equal(again.body.document.revision, imported.body.document.revision, 'Legacy imports are idempotent.');
  console.log('PASS: authorization, shared reads, concurrent updates, legacy import receipts and deletion tombstones.');

  const event = { id: 'audit-' + suffix, type: 'test', at: Date.now(), actorRole: 'shery', source: 'server', details: { action: 'fixture-' + suffix, secret: 'must-not-persist', nested: { password: 'hidden' }, audioUrl: 'data:audio/mp3;base64,AAAA', url: 'https://example.com/file?token=hidden' } };
  for (const result of await Promise.all([1, 2].map(() => request(audit, 'POST', '/api/audit', { events: [event] }, student)))) assert.equal(result.status, 200);
  assert.equal((await pool.query('SELECT count(*)::int AS total FROM audit_logs WHERE event_id=$1', [event.id])).rows[0].total, 1);
  const stored = (await pool.query('SELECT actor_role,source,details FROM audit_logs WHERE event_id=$1', [event.id])).rows[0];
  assert.equal(stored.actor_role, 'shery'); assert.equal(stored.source, 'client');
  assert.ok(!JSON.stringify(stored.details).includes('must-not-persist'));
  assert.equal(stored.details.url, 'https://example.com/file');
  await assert.rejects(pool.query('UPDATE audit_logs SET action=$1 WHERE event_id=$2', ['tampered', event.id]), /append-only/);
  await assert.rejects(pool.query('DELETE FROM audit_logs WHERE event_id=$1', [event.id]), /append-only/);
  const firstPage = (await request(audit, 'GET', '/api/audit?limit=2', null, owner)).body;
  assert.equal(firstPage.events.length, 2); assert.ok(firstPage.nextCursor);
  const nextPage = (await request(audit, 'GET', '/api/audit?limit=2&cursor=' + firstPage.nextCursor, null, owner)).body;
  assert.ok(nextPage.events.every(item => !firstPage.events.some(prior => prior.sequence === item.sequence)));
  assert.equal((await request(audit, 'POST', '/api/audit', { events: [{ ...event, actorRole: 'tarek' }] }, student)).status, 409);
  console.log('PASS: durable deduplication, server-derived actor/source, secret redaction, immutable logs and cursor pagination.');

  const audio = Buffer.alloc(8044); audio.write('RIFF'); audio.writeUInt32LE(8036, 4); audio.write('WAVEfmt ', 8); audio.writeUInt32LE(16, 16); audio.writeUInt16LE(1, 20); audio.writeUInt16LE(1, 22); audio.writeUInt32LE(8000, 24); audio.writeUInt32LE(8000, 28); audio.writeUInt16LE(1, 32); audio.writeUInt16LE(8, 34); audio.write('data', 36); audio.writeUInt32LE(8000, 40); audio.fill(128, 44);
  const voice = { id: 'vn-' + suffix, title: 'Voice upload fixture', durationSeconds: 1, durationText: '0:01' };
  assert.equal((await request(voices, 'POST', '/api/voice-notes', { action: 'prepare', note: voice, size: audio.length, contentType: 'audio/wav' }, student)).status, 403);
  const prepared = await request(voices, 'POST', '/api/voice-notes', { action: 'prepare', note: voice, size: audio.length, contentType: 'audio/wav' }, owner);
  assert.equal(prepared.status, 200, prepared.body?.error); objects.push('voice/' + prepared.body.uploadId);
  const uploaded = await fetch(prepared.body.url, { method: 'PUT', body: audio, headers: { 'Content-Type': 'audio/wav' } });
  assert.ok(uploaded.ok, 'Signed audio upload must succeed.');
  const completed = await request(voices, 'POST', '/api/voice-notes', { action: 'complete', uploadId: prepared.body.uploadId, note: voice }, owner);
  assert.equal(completed.status, 200, completed.body?.error);
  assert.ok((await request(voices, 'GET', '/api/voice-notes', null, student)).body.notes.some(item => item.id === voice.id));
  const play = await request(voices, 'GET', completed.body.note.audioUrl, null, student);
  assert.equal(play.status, 302);
  const played = await fetch(play.headers.Location); assert.equal((await played.arrayBuffer()).byteLength, audio.length);
  assert.equal((await fetch(play.headers.Location.split('?')[0])).status, 403, 'Audio bucket must remain private.');
  assert.equal((await request(voices, 'POST', '/api/voice-notes', { action: 'complete', uploadId: prepared.body.uploadId, note: voice }, owner)).status, 200);
  assert.equal((await pool.query("SELECT count(*)::int AS total FROM audit_logs WHERE action='voice_note_published' AND details->>'noteId'=$1", [voice.id])).rows[0].total, 1);
  await request(voices, 'POST', '/api/voice-notes', { action: 'delete', id: voice.id }, owner);
  assert.equal((await request(voices, 'GET', completed.body.note.audioUrl, null, student)).status, 404);
  assert.equal((await request(voices, 'POST', '/api/voice-notes', { action: 'prepare', note: voice, size: audio.length, contentType: 'audio/wav' }, owner)).body.skipped, true);
  console.log('PASS: actual private audio upload, confirmed publication, second-session playback and idempotent delete/import.');

  const fileId = randomUUID(), png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jSQkAAAAASUVORK5CYII=', 'base64');
  const file = await request(files, 'POST', '/api/files', { action: 'prepare', id: fileId, contentType: 'image/png', size: png.length }, student);
  assert.equal(file.status, 200, file.body?.error); objects.push('files/' + fileId);
  assert.ok((await fetch(file.body.url, { method: 'PUT', body: png, headers: { 'Content-Type': 'image/png' } })).ok);
  assert.equal((await request(files, 'POST', '/api/files', { action: 'complete', id: fileId }, student)).status, 200);
  assert.equal((await request(files, 'GET', '/api/files?id=' + fileId, null, owner)).status, 302);
  console.log('PASS: shared image attachments use private file storage.');

  assert.deepEqual(mergeChanges([{ id: 'a', x: 1 }], [{ id: 'a', x: 2 }], [{ id: 'a', x: 1 }, { id: 'b', x: 3 }]), [{ id: 'a', x: 2 }, { id: 'b', x: 3 }]);
  assert.deepEqual(mergeChanges([{ id: 1, text: 'old' }], [], [{ id: 1, text: 'old' }, { id: 2, text: 'new' }]), [{ id: 2, text: 'new' }]);
  assert.equal(mergeImported({ value: 'server' }, { value: 'old-phone' }).value, 'server');
  const store = () => { const values = new Map(); return { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) }; };
  globalThis.localStorage = store(); globalThis.sessionStorage = store(); globalThis.window = new EventTarget();
  let offline = false, cookie = student;
  globalThis.fetch = async (url, options = {}) => {
    if (offline) return new Response(JSON.stringify({ error: 'offline fixture' }), { status: 503 });
    const handler = String(url).includes('/api/audit') ? audit : session;
    const result = await request(handler, options.method || 'GET', url, options.body ? JSON.parse(options.body) : null, cookie);
    if (result.headers['Set-Cookie']) cookie = result.headers['Set-Cookie'].split(';')[0];
    return new Response(JSON.stringify(result.body), { status: result.status, headers: { 'Content-Type': 'application/json' } });
  };
  const client = await import('../src/services/auditService.js?fixture=' + suffix);
  await client.authorizeVisitor('توتي');
  offline = true;
  const pendingId = client.trackActivity('test', { action: 'offline-' + suffix });
  await client.flushAuditQueue({ force: true });
  assert.ok(client.getAuditDeliveryState().pending > 0, 'Failed writes stay in the browser outbox.');
  const reloaded = await import('../src/services/auditService.js?reload=' + suffix);
  offline = false;
  const delivered = await reloaded.flushAuditQueue({ force: true });
  assert.ok(delivered.accepted.includes(pendingId));
  assert.equal(reloaded.getAuditDeliveryState().pending, 0);
  let migratedLinks = 0;
  globalThis.fetch = async (url, options = {}) => {
    const body = options.body ? JSON.parse(options.body) : {};
    if (body.action === 'link') { migratedLinks++; return new Response(JSON.stringify({ success: true, note: body.note })); }
    return new Response(JSON.stringify({ notes: [] }));
  };
  const voiceClient = await import('../src/services/voiceNotesService.js?fixture=' + suffix);
  await voiceClient.importLegacyVoiceNotes();
  localStorage.setItem('shery_study_voice_notes_v1', JSON.stringify([{ id: 'later-legacy', title: 'Recording added after empty import', audioUrl: 'https://example.com/test.mp3' }]));
  await voiceClient.importLegacyVoiceNotes();
  assert.equal(migratedLinks, 1, 'An empty migration cannot permanently prevent later imports.');
  console.log('PASS: merge preservation and browser audit outbox survive failure and reload.');
} finally {
  globalThis.fetch = fetchNetwork;
  for (const key of objects) await storageClient().send(new DeleteObjectCommand({ Bucket: bucketName(), Key: key })).catch(() => {});
  await pool.end();
}
