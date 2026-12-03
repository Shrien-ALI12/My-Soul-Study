import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnv } from 'vite';

const env = loadEnv('test', process.cwd(), '');
if (!env.STUDY_TEST_BRANCH_ID || env.DATABASE_URL === loadEnv('development', process.cwd(), '').DATABASE_URL) throw Error('Use the isolated test database.');
Object.assign(process.env, env);
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
const [{ getPool, transaction }, { default: api }, push, { issueSession }, { saveDirectMessage }] = await Promise.all([
  import('../server/database.js'), import('../api/push.js'), import('../server/push.js'), import('../server/auth.js'), import('../server/directMessages.js'),
]);
const db = getPool(), marker = randomUUID(), devices = [randomUUID(), randomUUID()], events = [], messages = [];
const pending = [];
globalThis[Symbol.for('@vercel/request-context')] = { get: () => ({ waitUntil: promise => pending.push(promise) }) };
const cookies = role => {
  let value;
  issueSession({ setHeader: (_, cookie) => { value = cookie.split(';')[0]; } }, { id: randomUUID(), role, admin: role === 'tarek' });
  return value;
};
async function request(method, body, role, origin = 'http://localhost:4189') {
  const result = { status: 200 };
  const res = { setHeader() {}, status(value) { result.status = value; return this; }, json(body) { result.body = body; } };
  await api({ method, url: '/api/push', headers: { cookie: role ? cookies(role) : '', origin, host: 'localhost:4189' }, body }, res);
  await Promise.all(pending.splice(0));
  return result;
}
try {
  assert.equal((await request('GET')).status, 401);
  assert.equal((await request('GET', null, 'shery', 'https://other.example')).status, 403);
  assert.deepEqual((await request('GET', null, 'shery')).body, { configured: false });
  const token = `fixture-${marker}-registration-token`;
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({ project_id: 'toty-isolated-fixture', client_email: 'fixture@example.invalid', private_key: 'invalid-test-key-never-used-for-network' });
  for (const [index, role] of ['tarek','shery'].entries()) {
    assert.equal((await request('POST', { action: 'register', installationId: devices[index], token: token + index, role: role === 'shery' ? 'tarek' : 'shery' }, role)).status, 200);
  }
  const owners = (await db.query('SELECT actor_role FROM push_devices WHERE installation_id=ANY($1::uuid[]) ORDER BY actor_role', [devices])).rows.map(row => row.actor_role);
  assert.deepEqual(owners, ['shery','tarek'], 'Roles must come from signed cookies.');
  await db.query("UPDATE push_devices SET created_at=now()-interval '1 minute' WHERE installation_id=ANY($1::uuid[])", [devices]);
  assert.equal((await request('POST', { action: 'register', installationId: 'bad-id', token }, 'shery')).status, 400);
  assert.equal((await request('POST', { action: 'register', installationId: devices[1], token: '' }, 'shery')).status, 400);

  const rollbackId = `rollback:${marker}`;
  await assert.rejects(transaction(async connection => {
    await push.queuePush(connection, { id: rollbackId, role: 'tarek', title: 'fixture', body: 'fixture', kind: 'messages' });
    throw Error('rollback fixture');
  }));
  assert.equal((await db.query('SELECT 1 FROM push_events WHERE id=$1', [rollbackId])).rowCount, 0);

  const messageId = randomUUID(); messages.push(messageId); events.push(`message:${messageId}`);
  const req = { headers: { host: 'localhost:4189' } }, visitor = { id: randomUUID(), role: 'shery' };
  await saveDirectMessage(req, visitor, { id: messageId, text: 'Private fixture content that must not be sent to Firebase ' + marker });
  await saveDirectMessage(req, visitor, { id: messageId, text: 'Private fixture content that must not be sent to Firebase ' + marker });
  assert.equal((await db.query('SELECT 1 FROM push_events WHERE id=$1', [events[0]])).rowCount, 1, 'Duplicate sends must not duplicate push events.');
  const announcementId = `announcement:${marker}`; events.push(announcementId);
  await transaction(connection => push.queuePush(connection, { id: announcementId, role: 'shery', title: 'fixture announcement', body: 'fixture generic body', kind: 'announcement' }));
  const batches = [];
  const send = async batch => {
    batches.push(...batch);
    await new Promise(resolve => setTimeout(resolve, 30));
    return { responses: batch.map(() => ({ success: true })) };
  };
  const results = await Promise.all([push.flushPush({ send }), push.flushPush({ send })]);
  assert.equal(results.reduce((count, result) => count + result.sent, 0), 2);
  assert.equal(batches.length, 2, 'Concurrent workers must lease each delivery once.');
  assert.equal(batches.find(row => row.data.kind === 'messages').token, token + '0');
  assert.equal(batches.find(row => row.data.kind === 'announcement').token, token + '1');
  assert.ok(batches.every(row => row.android.priority === 'high' && row.android.notification.notificationCount >= 1));
  assert.ok(!JSON.stringify(batches).includes('Private fixture content'));
  await push.flushPush({ send }); assert.equal(batches.length, 2, 'Successful deliveries must not be retried.');

  const failedId = `failure:${marker}`; events.push(failedId);
  await transaction(connection => push.queuePush(connection, { id: failedId, role: 'shery', title: 'failure', body: 'fixture', kind: 'voices' }));
  await push.flushPush({ send: async batch => ({ responses: batch.map(() => ({ success: false, error: { code: 'messaging/registration-token-not-registered' } })) }) });
  assert.equal((await db.query('SELECT enabled FROM push_devices WHERE installation_id=$1', [devices[1]])).rows[0].enabled, false);
  console.log('PASS: signed device registration, origin checks, transaction rollback, message deduplication, recipient isolation, concurrent delivery leases, payload privacy, notification count and stale-token cleanup. No actual notification sent.');
} finally {
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  await Promise.all(pending.splice(0));
  await db.query('DELETE FROM push_events WHERE id=ANY($1::text[])', [events]);
  await db.query('DELETE FROM push_devices WHERE installation_id=ANY($1::uuid[])', [devices]);
  await db.query('DELETE FROM direct_messages WHERE id=ANY($1::uuid[])', [messages]);
  await db.end();
  delete globalThis[Symbol.for('@vercel/request-context')];
}
