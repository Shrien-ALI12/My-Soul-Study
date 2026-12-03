import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnv } from 'vite';
const env = loadEnv('test', process.cwd(), '');
if (!env.STUDY_TEST_BRANCH_ID || env.DATABASE_URL === loadEnv('development', process.cwd(), '').DATABASE_URL) throw Error('Isolated test database required');
Object.assign(process.env, env);
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
for (const name of ['GMAIL_USER','GMAIL_APP_PASSWORD','RESEND_API_KEY','RESEND_FROM_EMAIL']) delete process.env[name];
const [{ getPool }, { default: session }, { default: api }, { deliverDirectMessageEmail }, { sendDirectMessageEmail }] = await Promise.all([
  import('../server/database.js'), import('../api/session.js'), import('../api/messages.js'), import('../server/directMessages.js'), import('../server/directMessageEmail.js')
]);
const db = getPool(), ids = [];
async function request(handler, method, url, body, cookie = '', origin = 'http://localhost:4181') {
  const req = { method, url, body, headers: { cookie, origin, host: 'localhost:4181' } };
  const result = { status: 200, headers: {} };
  const res = { setHeader: (key, value) => result.headers[key] = value, status: code => { result.status = code; return res; }, json: value => result.body = value };
  await handler(req, res); return result;
}
const call = (method, body, cookie, query = '') => request(api, method, '/api/messages' + query, body, cookie);
const newId = () => { const id = randomUUID(); ids.push(id); return id; };
try {
  const studentLogin = await request(session, 'POST', '/api/session', { action: 'authorize', code: 'توتي' });
  const ownerLogin = await request(session, 'POST', '/api/session', { action: 'authorize', code: '1617', requireAdmin: true });
  const student = studentLogin.headers['Set-Cookie'].split(';')[0], owner = ownerLogin.headers['Set-Cookie'].split(';')[0];
  assert.equal((await call('GET')).status, 401);
  assert.equal((await request(api, 'GET', '/api/messages', null, student, 'https://other.example')).status, 403);
  const id = newId(), text = 'رسالة اختبار خاصة <script>unsafe</script>\nسطر ثاني ' + id;
  const payload = { action: 'send', id, text, senderRole: 'tarek' };
  const sent = await call('POST', payload, student);
  assert.equal(sent.status, 200, sent.body?.error); assert.equal(sent.body.message.sender_role, 'shery');
  assert.equal(sent.body.message.body, text); assert.equal(sent.body.message.email_status, 'failed');
  const duplicate = await call('POST', payload, student);
  assert.equal(duplicate.status, 200); assert.equal(duplicate.body.message.sequence, sent.body.message.sequence);
  assert.equal((await db.query('SELECT count(*)::int AS count FROM direct_messages WHERE id=$1', [id])).rows[0].count, 1);
  assert.equal((await call('POST', { ...payload, text: 'different' }, student)).status, 409);
  assert.equal((await call('POST', payload, owner)).status, 409);
  for (const invalid of ['', ' '.repeat(3), 'x'.repeat(4001)]) assert.equal((await call('POST', { action: 'send', id: newId(), text: invalid }, student)).status, 400);
  const summary = await call('GET', null, owner, '?summary=1');
  assert.equal(summary.status, 200); assert.ok(summary.body.unread >= 1); assert.equal(summary.body.messages, undefined);
  assert.equal((await call('POST', { action: 'read', through: 'not-a-sequence' }, owner)).status, 400);
  assert.equal((await call('POST', { action: 'read', through: '9999999999999999999' }, owner)).status, 400);
  await call('POST', { action: 'read', through: sent.body.message.sequence }, student);
  assert.equal((await db.query('SELECT read_at FROM direct_messages WHERE id=$1', [id])).rows[0].read_at, null, 'Sender cannot mark their own message read');
  const read = await call('POST', { action: 'read', through: sent.body.message.sequence }, owner);
  assert.equal(read.status, 200); assert.ok(read.body.count >= 1);
  const states = await call('GET', null, student, '?after=' + sent.body.message.sequence);
  assert.ok(states.body.states.find(message => message.id === id).read_at);
  const replyId = newId();
  const reply = await call('POST', { action: 'send', id: replyId, text: 'رد طارق للاختبار' }, owner);
  assert.equal(reply.status, 200); assert.equal(reply.body.message.sender_role, 'tarek'); assert.equal(reply.body.message.email_status, 'failed');
  const incoming = await call('GET', null, student, '?after=' + sent.body.message.sequence);
  assert.ok(incoming.body.messages.some(message => message.id === replyId));
  let deliveries = 0;
  const req = { headers: { host: 'localhost:4181' } }, visitor = { id: 'verification-owner', role: 'tarek', admin: true };
  await Promise.all([1,2].map(() => deliverDirectMessageEmail(id, req, visitor, async () => { deliveries++; await new Promise(resolve => setTimeout(resolve, 100)); return 'fake-message-id'; })));
  assert.equal(deliveries, 1);
  await deliverDirectMessageEmail(id, req, visitor, async () => { deliveries++; }); assert.equal(deliveries, 1);
  let replyDeliveries = 0;
  const deliveredReply = await deliverDirectMessageEmail(replyId, req, visitor, async message => {
    replyDeliveries++; assert.equal(message.sender_role, 'tarek'); return 'fake-reply-email';
  });
  assert.equal(deliveredReply.email_status, 'sent');
  await deliverDirectMessageEmail(replyId, req, visitor, async () => { replyDeliveries++; }); assert.equal(replyDeliveries, 1);
  assert.equal((await call('POST', { action: 'retry-email', id: replyId }, student)).body.message.email_status, 'sent');
  assert.equal((await call('POST', { action: 'retry-email', id }, student)).body.message.email_status, 'sent');
  const audit = await db.query('SELECT actor_role,details FROM audit_logs WHERE event_id=$1', ['direct-' + id]);
  assert.equal(audit.rows[0].actor_role, 'shery'); assert.equal(audit.rows[0].details.message, text);
  for (let i = 0; i < 45; i++) await db.query("INSERT INTO direct_messages(id,sender_role,body,email_status) VALUES($1,'tarek',$2,'not_needed')", [newId(), 'Pagination fixture ' + i]);
  const recent = await call('GET', null, owner);
  assert.equal(recent.body.messages.length, 40); assert.ok(recent.body.before);
  const older = await call('GET', null, owner, '?before=' + recent.body.before);
  assert.ok(older.body.messages.length >= 5);
  assert.ok(older.body.messages.every(message => !recent.body.messages.some(latest => latest.id === message.id)));
  const { default: nodemailer } = await import('nodemailer');
  const original = nodemailer.createTransport;
  let mail;
  try {
    process.env.GMAIL_USER = 'sender@example.com'; process.env.GMAIL_APP_PASSWORD = 'fake-password'; process.env.STUDY_MESSAGE_EMAIL_TO = 'owner@example.com'; process.env.STUDY_EMAIL_TO = 'student@example.com';
    nodemailer.createTransport = () => ({ sendMail: async message => { mail = message; return { accepted: ['owner@example.com'], rejected: [], messageId: 'fake-smtp' }; } });
    assert.equal(await sendDirectMessageEmail(sent.body.message), 'fake-smtp');
    assert.equal(mail.to, 'owner@example.com'); assert.ok(mail.text.includes(text));
    assert.ok(mail.html.includes('&lt;script&gt;')); assert.ok(!mail.html.includes('<script>'));
    assert.ok(mail.text.includes('?messages=open')); assert.ok(mail.messageId.includes(id));
    await sendDirectMessageEmail(reply.body.message);
    assert.equal(mail.to, 'student@example.com'); assert.ok(mail.subject.includes('طارق'));
    assert.ok(mail.text.includes('رد طارق للاختبار')); assert.ok(mail.html.includes('رسالة من طارق'));
  } finally { nodemailer.createTransport = original; }
  console.log('PASS: authenticated conversation, cookie-derived sender, deduplicated email for both participants, correct recipient and sender name in each direction, durable mail failures, read receipts, pagination and audit records. No real email sent.');
} finally {
  await db.query('DELETE FROM direct_messages WHERE id=ANY($1::uuid[])', [ids]);
  await db.end();
}
