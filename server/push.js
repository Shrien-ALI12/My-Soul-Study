import { waitUntil } from '@vercel/functions';
import { getPool, transaction } from './database.js';

export function pushCredentials() {
  try {
    const value = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || 'null');
    if (value?.project_id && value?.client_email && value?.private_key) return value;
  } catch { /* Never expose the credential in an error. */ }
  return null;
}
export const pushConfigured = () => Boolean(pushCredentials());

// Queue inside the content transaction so rolled-back changes never send alerts.
export async function queuePush(db, { id, role, title, body, kind }) {
  if (!pushConfigured()) return;
  await db.query(`INSERT INTO push_events(id,recipient_role,title,body,kind) VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(id) DO NOTHING`, [id, role, title, body, kind]);
}

let messaging;
async function sendFirebase(messages) {
  if (!messaging) {
    const [{ initializeApp, cert, getApps }, { getMessaging }] = await Promise.all([
      import('firebase-admin/app'), import('firebase-admin/messaging'),
    ]);
    const app = getApps().find(app => app.name === 'toty-push') || initializeApp({ credential: cert(pushCredentials()) }, 'toty-push');
    messaging = getMessaging(app);
  }
  return messaging.sendEach(messages);
}

export function firebaseMessage(row) {
  return {
    token: row.token,
    notification: { title: row.title, body: row.body },
    data: { kind: row.kind, eventId: row.event_id },
    android: {
      priority: 'high', ttl: 24 * 60 * 60 * 1000,
      collapseKey: `toty-${row.kind}`,
      notification: {
        channelId: 'toty-updates', icon: 'ic_stat_toty', color: '#f43f5e',
        tag: `toty-${row.kind}`, sound: 'default', visibility: 'private',
        notificationCount: Math.max(1, Number(row.unread) || 1),
      },
    },
  };
}

export async function flushPush({ send = sendFirebase } = {}) {
  if (!pushConfigured()) return { configured: false, sent: 0 };
  const claimed = await transaction(async db => {
    await db.query(`INSERT INTO push_deliveries(event_id,installation_id)
      SELECT e.id,d.installation_id FROM push_events e JOIN push_devices d ON d.actor_role=e.recipient_role
      WHERE d.enabled AND e.created_at>=d.created_at AND e.created_at>now()-interval '1 day'
      AND (e.kind<>'messages' OR EXISTS (SELECT 1 FROM direct_messages m WHERE e.id='message:'||m.id::text AND m.read_at IS NULL))
      ON CONFLICT DO NOTHING`);
    const rows = (await db.query(`SELECT p.event_id,p.installation_id,d.token,e.title,e.body,e.kind,
      (SELECT count(*)::int FROM direct_messages m WHERE m.sender_role<>d.actor_role AND m.read_at IS NULL) AS unread
      FROM push_deliveries p JOIN push_devices d USING(installation_id) JOIN push_events e ON e.id=p.event_id
      WHERE p.sent_at IS NULL AND p.attempts<5 AND (p.lease_until IS NULL OR p.lease_until<now())
      AND d.enabled AND d.actor_role=e.recipient_role AND e.created_at>now()-interval '1 day'
      AND (e.kind<>'messages' OR EXISTS (SELECT 1 FROM direct_messages m WHERE e.id='message:'||m.id::text AND m.read_at IS NULL))
      ORDER BY e.created_at LIMIT 20 FOR UPDATE OF p SKIP LOCKED`)).rows;
    for (const row of rows) await db.query(`UPDATE push_deliveries SET attempts=attempts+1,lease_until=now()+interval '2 minutes'
      WHERE event_id=$1 AND installation_id=$2`, [row.event_id, row.installation_id]);
    return rows;
  });
  if (!claimed.length) return { configured: true, sent: 0 };
  let result;
  try { result = await send(claimed.map(firebaseMessage)); }
  catch { return { configured: true, sent: 0, pending: claimed.length }; }
  let sent = 0;
  const db = getPool();
  for (const [index, row] of claimed.entries()) {
    const response = result.responses[index];
    if (response?.success) {
      await db.query(`UPDATE push_deliveries SET sent_at=now(),lease_until=NULL WHERE event_id=$1 AND installation_id=$2`, [row.event_id, row.installation_id]);
      sent++;
    } else if (['messaging/registration-token-not-registered', 'messaging/invalid-registration-token'].includes(response?.error?.code)) {
      // A rotated token must not be disabled because its previous value failed.
      await db.query('UPDATE push_devices SET enabled=false WHERE installation_id=$1 AND token=$2', [row.installation_id, row.token]);
    }
  }
  return { configured: true, sent, pending: claimed.length - sent };
}

export function dispatchPush() {
  if (pushConfigured()) waitUntil(flushPush().catch(() => {}));
}

export const validInstallationId = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
