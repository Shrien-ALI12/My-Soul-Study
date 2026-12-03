// Import a local service-account file without printing credentials or tokens.
import { readFileSync, writeFileSync } from 'node:fs';
import { createPrivateKey } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { initializeApp, cert, deleteApp } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const filename = process.argv[2];
if (!filename) throw Error('Provide the local path to the Firebase service-account JSON file.');
let account;
try { account = JSON.parse(readFileSync(filename, 'utf8')); }
catch { throw Error('The local service-account file could not be read as JSON.'); }
const android = JSON.parse(readFileSync('android/app/google-services.json', 'utf8'));
if (account.type !== 'service_account' || account.project_id !== android.project_info.project_id ||
  !/^[\w.\-]+@[\w.\-]+\.iam\.gserviceaccount\.com$/.test(account.client_email || '')) {
  throw Error('The service account must belong to the Firebase project used by this Android app.');
}
let privateKey;
try {
  const key = createPrivateKey(account.private_key);
  if (key.asymmetricKeyType !== 'rsa') throw Error();
  privateKey = key.export({ type: 'pkcs8', format: 'pem' }).toString();
} catch { throw Error('The service account does not contain a valid RSA private key.'); }
const credentials = { type: 'service_account', project_id: account.project_id, client_email: account.client_email, private_key: privateKey };
const encoded = JSON.stringify(credentials);
if (encoded.includes("'")) throw Error('The credential could not be safely serialized for the local environment.');
const original = readFileSync('.env.local', 'utf8');
const entry = `FIREBASE_SERVICE_ACCOUNT_JSON='${encoded}'`;
const definition = /^\s*FIREBASE_SERVICE_ACCOUNT_JSON\s*=\s*(?:'[^']*'|"(?:\\.|[^"\\])*"|[^\r\n]*)[ \t]*$/gm;
const updated = definition.test(original) ? original.replace(definition, () => entry) : `${original.trimEnd()}\n\n# Server-only Firebase Cloud Messaging credential. Never bundle in the APK.\n${entry}\n`;
writeFileSync('.env.local', updated, { mode: 0o600 });
try {
  const stored = JSON.parse(loadEnv('development', root, '').FIREBASE_SERVICE_ACCOUNT_JSON || 'null');
  if (stored?.private_key !== privateKey || stored?.project_id !== credentials.project_id) throw Error();
} catch {
  writeFileSync('.env.local', original, { mode: 0o600 });
  throw Error('Environment serialization verification failed; the original file was restored.');
}
console.log('PASS: matching Firebase service-account credential saved in ignored .env.local.');

const app = initializeApp({ credential: cert(credentials) }, 'toty-setup-verification');
try {
  // validateOnly=true: validates permissions and payload without delivering a notification.
  await getMessaging(app).send({
    topic: 'toty-setup-verification',
    notification: { title: 'Toty setup verification', body: 'Validation only; no notification is delivered.' },
    android: { priority: 'high', notification: { channelId: 'toty-updates' } },
  }, true);
  console.log('PASS: Firebase accepted a validation-only FCM request. No notification was sent.');
} catch (error) {
  const code = /^[\w/\-]+$/.test(error.code || '') ? error.code : 'unknown';
  console.error(`FCM validation failed (${code}). No credential or token was printed.`);
  process.exitCode = 1;
} finally { await deleteApp(app); }
