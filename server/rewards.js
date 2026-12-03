import { transaction, getPool } from './database.js';
import { appendAudit } from './audit.js';
import { fail } from './http.js';
import { INITIAL_REWARDS, mergeRewards, POINT_SOURCES, POINTS_CYCLE_MS } from '../src/data/rewardsData.js';
import { WHEEL_PRIZES } from '../src/data/entertainmentData.js';
import { sendRewardEmail, rewardMailConfigured } from './rewardEmail.js';
import { queuePush } from './push.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const publicClaim = row => ({ ...row.receipt, emailStatus: row.email_status });

export async function rewardAction(req, visitor, body) {
  if (!uuid.test(body.id || '')) fail('معرّف العملية غير صالح.');
  return transaction(async db => {
    // Same locks as study-data; fixed ordering for every rewards operation.
    for (const key of ['progress', 'rewards']) await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [key]);
    const rows = (await db.query("SELECT key,value,revision FROM study_documents WHERE key IN ('progress','rewards') FOR UPDATE")).rows;
    let progress = rows.find(row => row.key === 'progress')?.value || { points: 0, resetAt: Date.now() };
    const savedRewards = rows.find(row => row.key === 'rewards')?.value || [];
    let rewards = mergeRewards(savedRewards);
    if (Date.now() - progress.resetAt >= POINTS_CYCLE_MS) progress = { ...progress, points: 0, resetAt: Date.now() };
    const documents = async () => {
      const result = {};
      for (const [key, value] of [['progress', progress], ['rewards', rewards]]) {
        result[key] = (await db.query(`INSERT INTO study_documents(key,value) VALUES($1,$2::jsonb)
          ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value, revision=study_documents.revision+1,updated_at=now() RETURNING value,revision`, [key, JSON.stringify(value)])).rows[0];
      }
      return result;
    };
    if (body.action === 'earn') {
      const rule = Object.hasOwn(POINT_SOURCES, body.source) ? POINT_SOURCES[body.source] : null;
      if (!rule || !Number.isSafeInteger(body.points) || body.points <= 0 ||
        (rule.points ? body.points !== rule.points : (body.points > rule.max || body.points % rule.unit))) fail('مصدر النقاط أو عددها غير صالح.');
      const context = { title: String(body.context?.title || '').slice(0, 500), detail: String(body.context?.detail || '').slice(0, 1000) };
      const inserted = await db.query(`INSERT INTO reward_earnings(id,points,remaining,source,context,cycle_at) VALUES($1,$2,$2,$3,$4::jsonb,$5)
        ON CONFLICT DO NOTHING RETURNING id`, [body.id, body.points, body.source, JSON.stringify(context), progress.resetAt]);
      if (inserted.rowCount) {
        progress = { ...progress, points: progress.points + body.points };
        await appendAudit(db, req, visitor, { id: body.id, type: 'points', action: 'points_earned', details: { earned: body.points, reason: rule.label, ...context, reportedBy: 'client' } });
      }
      return { documents: await documents() };
    }
    if (body.action === 'reset' || body.action === 'cycle') {
      if (body.action === 'reset') {
        if (!visitor.admin) fail('دخول الإدارة مطلوب.', 403);
        progress = { ...progress, points: 0, resetAt: Date.now() };
        await appendAudit(db, req, visitor, { type: 'points', action: 'reset' });
      }
      return { documents: await documents() };
    }
    if (body.action !== 'claim' && body.action !== 'spin') fail('طلب غير معروف.');
    const prior = (await db.query('SELECT receipt,email_status FROM reward_claims WHERE id=$1', [body.id])).rows[0];
    if (prior) return { claim: publicClaim(prior), documents: await documents() };
    const pointsBefore = progress.points;
    let reward, cost, kind = 'points';
    if (body.action === 'spin') {
      if (Date.now() - (progress.lastSpinAt || 0) < POINTS_CYCLE_MS) fail('ليكي لفة هدايا واحدة كل 8 ساعات. جربي بعد انتهاء الوقت.', 409);
      const prize = WHEEL_PRIZES[Math.floor(Math.random() * WHEEL_PRIZES.length)];
      progress = { ...progress, lastSpinAt: Date.now() };
      if (prize.id === 3) {
        await db.query("INSERT INTO reward_earnings(id,points,remaining,source,context,cycle_at) VALUES($1,50,50,'wheel','{}'::jsonb,$2)", [body.id, progress.resetAt]);
        progress.points += 50;
        // Durable spin receipt also makes a timed-out request safe to retry.
      }
      reward = { id: `wheel-${body.id}`, title: prize.text, description: prize.id === 3 ? 'أضيفت 50 نقطة لرصيدك.' : 'هدية عجلة الحظ من طارق ليكي.' };
      cost = 0; kind = 'wheel';
    } else {
      reward = INITIAL_REWARDS.find(item => item.id === body.rewardId);
      if (!reward) fail('المكافأة غير موجودة.');
      cost = reward.pointsRequired;
      if (progress.points < cost) fail('رصيد النقاط مش كفاية للمكافأة دي.', 409);
    }
    let needed = cost;
    const activities = [];
    const earnings = await db.query('SELECT * FROM reward_earnings WHERE cycle_at=$1 AND remaining>0 ORDER BY created_at,id FOR UPDATE', [progress.resetAt]);
    for (const earning of earnings.rows) {
      if (!needed) break;
      const used = Math.min(needed, earning.remaining);
      activities.push({ label: POINT_SOURCES[earning.source]?.label || 'نقاط عجلة الحظ', points: used, context: earning.context, earnedAt: earning.created_at });
      await db.query('UPDATE reward_earnings SET remaining=remaining-$2 WHERE id=$1', [earning.id, used]);
      needed -= used;
    }
    if (needed) activities.push({ label: 'رصيد سابق قبل تفعيل سجل أسباب المكافآت', points: needed });
    if (!cost) activities.push({ label: 'هدية لفة عجلة الحظ المتاحة كل 8 ساعات', points: 0 });
    const ticketCode = `SH-${body.id.slice(0, 8).toUpperCase()}`;
    const receipt = { id: body.id, ticketCode, rewardId: reward.id, title: reward.title, description: reward.description, kind, cost,
      pointsBefore, pointsAfter: progress.points - cost, activities, claimedAt: new Date().toISOString(), actor: visitor.role };
    progress = { ...progress, points: receipt.pointsAfter };
    await db.query('INSERT INTO reward_claims(id,reward_id,receipt) VALUES($1,$2,$3::jsonb)', [body.id, reward.id, JSON.stringify(receipt)]);
    const claimedCounts = new Map((await db.query('SELECT reward_id, count(*)::int AS count FROM reward_claims GROUP BY reward_id')).rows.map(r => [r.reward_id, r.count]));
    rewards = rewards.map(item => {
      const count = Math.max(claimedCounts.get(item.id) || 0, Number(item.claimCount) || 0, item.claimed ? 1 : 0);
      return count > 0 ? { ...item, claimed: true, claimCount: count } : item;
    });
    await appendAudit(db, req, visitor, { id: body.id, type: 'points', action: 'reward_claimed', details: receipt });
    await queuePush(db, { id: `reward:${body.id}`, role: visitor.role === 'shery' ? 'tarek' : 'shery', kind: 'rewards',
      title: 'مكافأة جديدة في Toty 🎁', body: 'اتسجل استلام مكافأة جديدة. افتح التطبيق لمراجعتها.' });
    return { claim: { ...receipt, emailStatus: 'pending' }, documents: await documents() };
  });
}

export async function deliverRewardEmail(id, req, visitor, send = sendRewardEmail) {
  const db = getPool();
  const row = (await db.query(`UPDATE reward_claims SET email_status='sending',email_attempt_at=now()
    WHERE id=$1 AND (email_status IN ('pending','failed') OR (email_status='sending' AND email_attempt_at<now()-interval '5 minutes'))
    RETURNING receipt`, [id])).rows[0];
  if (!row) return (await db.query('SELECT email_status FROM reward_claims WHERE id=$1', [id])).rows[0]?.email_status;
  let messageId;
  try { messageId = await send(row.receipt); }
  catch {
    await db.query("UPDATE reward_claims SET email_status='failed' WHERE id=$1", [id]);
    return 'failed';
  }
  await db.query("UPDATE reward_claims SET email_status='sent',email_message_id=$2 WHERE id=$1", [id, messageId]);
  await appendAudit(db, req, visitor, { id: `reward-email-${id}`, type: 'email', action: 'email_sent', details: { subject: `تأكيد استلام ${row.receipt.title}`, claimId: id, messageId } }).catch(() => {});
  return 'sent';
}
export { rewardMailConfigured };
