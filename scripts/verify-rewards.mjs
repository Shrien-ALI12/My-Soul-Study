import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnv } from 'vite';
const env = loadEnv('test', process.cwd(), '');
if (!env.STUDY_TEST_BRANCH_ID || env.DATABASE_URL === loadEnv('development', process.cwd(), '').DATABASE_URL) throw Error('Isolated test database required');
Object.assign(process.env, env);
delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
for (const key of ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'RESEND_API_KEY', 'RESEND_FROM_EMAIL']) delete process.env[key];
const [{ getPool }, { default: session }, { default: api }, { default: documents }, { rewardAction, deliverRewardEmail }] = await Promise.all([
  import('../server/database.js'), import('../api/session.js'), import('../api/rewards.js'), import('../api/study-data.js'), import('../server/rewards.js')
]);
const db = getPool();
async function request(handler, method, body, cookie = '', origin = 'http://localhost:4176') {
  const req = { method, body, url: '/api/rewards', headers: { cookie, origin, host: 'localhost:4176' } };
  const result = { status: 200, headers: {} };
  const res = { setHeader: (key, value) => result.headers[key] = value, status: code => { result.status = code; return res; }, json: value => result.body = value };
  await handler(req, res); return result;
}
const original = (await db.query("SELECT * FROM study_documents WHERE key IN ('progress','rewards')")).rows;
const ids = [];
const reset = async points => {
  await db.query("INSERT INTO study_documents(key,value) VALUES('progress',$1::jsonb) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,revision=study_documents.revision+1", [JSON.stringify({ points, resetAt: Date.now() })]);
  await db.query("INSERT INTO study_documents(key,value) VALUES('rewards','[]'::jsonb) ON CONFLICT(key) DO UPDATE SET value='[]'::jsonb,revision=study_documents.revision+1");
};
try {
  assert.equal(Number((await db.query('SELECT count(*) FROM reward_claims')).rows[0].count), 0, 'Run on a clean rewards verification branch');
  const login = await request(session, 'POST', { action: 'authorize', code: 'توتي' });
  const cookie = login.headers['Set-Cookie'].split(';')[0];
  assert.equal((await request(api, 'GET', null)).status, 401);
  assert.equal((await request(api, 'GET', null, cookie, 'https://other.example')).status, 403);
  await reset(100);
  const earn = { action: 'earn', id: randomUUID(), source: 'memory', points: 50, context: { title: 'Memory fixture', detail: 'Completed all pairs' } };
  ids.push(earn.id);
  for (let index = 0; index < 2; index++) {
    const response = await request(api, 'POST', earn, cookie);
    assert.equal(response.status, 200, response.body?.error);
    assert.equal(response.body.documents.progress.value.points, 150);
  }
  assert.equal((await request(api, 'POST', { ...earn, id: randomUUID(), points: 50000 }, cookie)).status, 400);
  assert.equal((await request(api, 'POST', { ...earn, id: randomUUID(), source: '__proto__' }, cookie)).status, 400);
  const claimId = randomUUID(); ids.push(claimId);
  const claimed = await request(api, 'POST', { action: 'claim', id: claimId, rewardId: 'rew-6', cost: 0 }, cookie);
  assert.equal(claimed.status, 200, claimed.body?.error);
  assert.equal(claimed.body.claim.cost, 150, 'Server owns tripled price');
  assert.ok(claimed.body.claim.ticketCode?.startsWith('SH-'), 'Ticket code generated');
  assert.equal(claimed.body.documents.progress.value.points, 0);
  assert.equal(claimed.body.claim.activities[0].context.title, 'Memory fixture');
  assert.equal(claimed.body.claim.emailStatus, 'failed', 'Mail failure cannot report sent or roll back claim');
  assert.equal((await request(documents, 'POST', { action: 'save', key: 'progress', revision: claimed.body.documents.progress.revision, value: { points: 999, resetAt: Date.now() } }, cookie)).status, 400, 'Old clients cannot refund a committed spend');
  const retry = await request(api, 'POST', { action: 'claim', id: claimId, rewardId: 'rew-6' }, cookie);
  assert.equal(retry.status, 200); assert.equal(retry.body.documents.progress.value.points, 0);
  // Insufficient balance rejects a second claim of rew-6
  assert.equal((await request(api, 'POST', { action: 'claim', id: randomUUID(), rewardId: 'rew-6' }, cookie)).status, 409);
  assert.equal((await request(api, 'POST', { action: 'claim', id: randomUUID(), rewardId: 'rew-1' }, cookie)).status, 409);
  // Sufficient balance ALLOWS claiming the same reward (rew-6) again!
  await reset(150);
  const secondClaimId = randomUUID(); ids.push(secondClaimId);
  const secondClaim = await request(api, 'POST', { action: 'claim', id: secondClaimId, rewardId: 'rew-6' }, cookie);
  assert.equal(secondClaim.status, 200, 'Same reward can be claimed again when points are sufficient');
  assert.equal(secondClaim.body.documents.progress.value.points, 0);
  assert.equal(secondClaim.body.documents.rewards.value.find(item => item.id === 'rew-6').claimCount, 2);
  let sends = 0;
  const req = { headers: { host: 'localhost:4176' } }, visitor = { id: 'fixture-session', role: 'shery' };
  assert.equal(await deliverRewardEmail(claimId, req, visitor, async receipt => { sends++; assert.equal(receipt.cost, 150); return 'fake-message'; }), 'sent');
  await deliverRewardEmail(claimId, req, visitor, async () => { sends++; });
  assert.equal(sends, 1, 'An acknowledged delivery cannot be resent');
  await reset(300);
  const concurrent = await Promise.all([1, 2].map(() => { const id = randomUUID(); ids.push(id); return request(api, 'POST', { action: 'claim', id, rewardId: 'rew-7' }, cookie); }));
  assert.deepEqual(concurrent.map(result => result.status).sort(), [200, 409]);
  const stored = (await db.query("SELECT value,revision FROM study_documents WHERE key='rewards'")).rows[0];
  const staleSave = await request(documents, 'POST', { action: 'save', key: 'rewards', revision: stored.revision, value: [] }, cookie);
  assert.equal(staleSave.status, 200); assert.equal(staleSave.body.document.value.find(item => item.id === 'rew-7').claimed, true);
  assert.equal(staleSave.body.document.value.find(item => item.id === 'rew-6').claimCount, 2);
  await reset(100);
  const spinId = randomUUID(); ids.push(spinId);
  const spin = await request(api, 'POST', { action: 'spin', id: spinId }, cookie);
  assert.equal(spin.status, 200); assert.equal(spin.body.claim.kind, 'wheel');
  const spinRetry = await request(api, 'POST', { action: 'spin', id: spinId }, cookie);
  assert.equal(spinRetry.status, 200); assert.equal(spinRetry.body.claim.title, spin.body.claim.title);
  assert.equal((await request(api, 'POST', { action: 'spin', id: randomUUID() }, cookie)).status, 409);
  await db.query("UPDATE study_documents SET value=jsonb_set(value,'{resetAt}',to_jsonb($1::bigint)) WHERE key='progress'", [Date.now() - 9 * 3600000]);
  const expired = await request(api, 'POST', { action: 'claim', id: randomUUID(), rewardId: 'rew-8' }, cookie);
  assert.equal(expired.status, 409, 'Expired points cannot be spent');
  const history = await request(api, 'GET', null, cookie);
  assert.equal(history.status, 200); assert.ok(history.body.claims.some(item => item.id === claimId && item.emailStatus === 'sent'));
  const { default: nodemailer } = await import('nodemailer');
  const { sendRewardEmail } = await import('../server/rewardEmail.js');
  const transport = nodemailer.createTransport, network = globalThis.fetch;
  let message;
  try {
    process.env.GMAIL_USER = 'sender@example.com'; process.env.GMAIL_APP_PASSWORD = 'fake-password';
    process.env.STUDY_EMAIL_TO = 'student@example.com'; process.env.STUDY_EMAIL_CC = 'owner@example.com';
    nodemailer.createTransport = () => ({ sendMail: async value => { message = value; return { messageId: 'fake-delivery', accepted: ['student@example.com', 'owner@example.com'], rejected: [] }; } });
    await sendRewardEmail({ ...claimed.body.claim, title: '<script>unsafe</script>' });
    assert.equal(message.to, 'student@example.com'); assert.equal(message.cc, 'owner@example.com');
    assert.ok(message.text.includes('Memory fixture')); assert.ok(message.text.includes('Completed all pairs'));
    assert.ok(message.html.includes('&lt;script&gt;')); assert.ok(!message.html.includes('<script>'));
    delete process.env.GMAIL_USER; delete process.env.GMAIL_APP_PASSWORD;
    process.env.RESEND_API_KEY = 'fake-api-key'; process.env.RESEND_FROM_EMAIL = 'sender@example.com';
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'https://api.resend.com/emails');
      assert.equal(options.headers['Idempotency-Key'], 'reward-' + claimId);
      assert.deepEqual(JSON.parse(options.body).cc, ['owner@example.com']);
      return new Response(JSON.stringify({ id: 'fake-resend' }), { status: 200 });
    };
    assert.equal(await sendRewardEmail(claimed.body.claim), 'fake-resend');
  } finally {
    nodemailer.createTransport = transport; globalThis.fetch = network;
    for (const key of ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'RESEND_API_KEY', 'RESEND_FROM_EMAIL']) delete process.env[key];
  }
  console.log('PASS: authenticated claims, authoritative prices, earning deduplication, activity receipts, concurrent redemption, durable email retry, wheel cooldown and expired balances. No real email sent.');
} finally {
  await db.query('DELETE FROM reward_claims WHERE id=ANY($1::uuid[])', [ids]);
  await db.query('DELETE FROM reward_earnings WHERE id=ANY($1::uuid[])', [ids]);
  for (const key of ['progress', 'rewards']) {
    const row = original.find(item => item.key === key);
    if (row) await db.query('UPDATE study_documents SET value=$2::jsonb,revision=revision+1,tombstones=$3::jsonb WHERE key=$1', [key, JSON.stringify(row.value), JSON.stringify(row.tombstones)]);
    else await db.query('DELETE FROM study_documents WHERE key=$1', [key]);
  }
  await db.end();
}
