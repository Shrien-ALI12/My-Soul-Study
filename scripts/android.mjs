import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const windows = process.platform === 'win32';
const env = { ...process.env, CAP_TELEMETRY_DISABLED: '1', CI: 'true' };
// Keep CLI preferences and build caches inside this checkout.
env.APPDATA = path.join(root, 'tmp', 'appdata');
env.XDG_CONFIG_HOME = path.join(root, 'tmp', 'config');
env.GRADLE_USER_HOME ||= path.join(root, 'tmp', 'gradle');
for (const directory of [env.APPDATA, env.XDG_CONFIG_HOME, env.GRADLE_USER_HOME]) mkdirSync(directory, { recursive: true });

function run(command, args, cwd = root) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit', windowsHide: true });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`${path.basename(command)} failed (${result.status}).`);
}
const action = process.argv[2] || 'sync';
if (!['sync', 'apk'].includes(action)) throw Error('Use: node scripts/android.mjs sync|apk');

// Only enable registration when this APK contains a real matching Firebase app.
env.VITE_TOTY_PUSH_ENABLED = 'false';
if (existsSync('android/app/google-services.json')) {
  const googleConfig = JSON.parse(readFileSync('android/app/google-services.json', 'utf8'));
  const appId = JSON.parse(readFileSync('capacitor.config.json', 'utf8')).appId;
  const androidClient = googleConfig.client?.find(client => client.client_info?.android_client_info?.package_name === appId);
  if (!googleConfig.project_info?.project_id || !/^\d+$/.test(googleConfig.project_info?.project_number || '') ||
    !androidClient?.client_info?.mobilesdk_app_id || !androidClient?.api_key?.[0]?.current_key) {
    throw Error('google-services.json must contain the Firebase Android app matching capacitor.config.json.');
  }
  env.VITE_TOTY_PUSH_ENABLED = 'true';
}
console.log(env.VITE_TOTY_PUSH_ENABLED === 'true' ? 'Firebase client configured.' : 'Firebase is not configured in this APK; notification activation is pending.');
// Build from the current source before copying assets into the APK.
run(process.execPath, ['node_modules/vite/bin/vite.js', 'build']);
run(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', 'sync', 'android']);
if (action === 'sync') process.exit(0);

const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT ||
  (existsSync(path.join(root, 'tmp', 'android-sdk')) ? path.join(root, 'tmp', 'android-sdk') : '');
if (sdk) {
  env.ANDROID_HOME = sdk;
  writeFileSync('android/local.properties', `sdk.dir=${sdk.replaceAll('\\', '/').replaceAll(':', '\\:')}\n`);
} else if (!existsSync('android/local.properties')) {
  throw Error('Install the Android SDK and set ANDROID_HOME before building the APK.');
}
const javaHome = env.JAVA_HOME;
if (!javaHome) throw Error('Set JAVA_HOME to a JDK supported by the Gradle wrapper (Java 21 or newer).');
const keytool = path.join(javaHome, 'bin', windows ? 'keytool.exe' : 'keytool');
if (!existsSync(keytool)) throw Error('JAVA_HOME must point to a complete JDK with keytool.');

const signingDirectory = path.join(root, 'android', 'signing');
const keyPath = path.join(signingDirectory, 'shery-release.jks');
const propertiesPath = path.join(root, 'android', 'signing.properties');
if (!existsSync(keyPath)) {
  if (existsSync(propertiesPath)) throw Error('Restore the existing signing keystore before building an update.');
  mkdirSync(signingDirectory, { recursive: true });
  const password = randomBytes(32).toString('hex');
  env.SHERY_SIGNING_PASSWORD = password;
  run(keytool, ['-genkeypair', '-noprompt', '-keystore', keyPath, '-storetype', 'JKS',
    '-alias', 'shery', '-keyalg', 'RSA', '-keysize', '3072', '-validity', '10000',
    '-storepass:env', 'SHERY_SIGNING_PASSWORD', '-keypass:env', 'SHERY_SIGNING_PASSWORD',
    '-dname', 'CN=Shery Study Hub, OU=Private Android App, O=Tarek and Shery, C=EG']);
  delete env.SHERY_SIGNING_PASSWORD;
  writeFileSync(propertiesPath, `storeFile=signing/shery-release.jks\nstorePassword=${password}\nkeyAlias=shery\nkeyPassword=${password}\n`, { mode: 0o600 });
} else if (!existsSync(propertiesPath)) {
  throw Error('Restore android/signing.properties for the existing signing key.');
}

run(path.join(javaHome, 'bin', windows ? 'java.exe' : 'java'), [
  '-classpath', path.join(root, 'android', 'gradle', 'wrapper', 'gradle-wrapper.jar'),
  'org.gradle.wrapper.GradleWrapperMain', '--no-daemon', '--console=plain', 'assembleRelease',
], path.join(root, 'android'));
mkdirSync('artifacts', { recursive: true });
const version = readFileSync('android/app/build.gradle', 'utf8').match(/versionName\s+"([\d.]+)"/)?.[1];
if (!version) throw Error('Android versionName must be set before packaging.');
const output = `artifacts/toty-${version}.apk`;
copyFileSync('android/app/build/outputs/apk/release/app-release.apk', output);
const hash = createHash('sha256').update(readFileSync(output)).digest('hex');
writeFileSync(`${output}.sha256`, `${hash}  ${path.basename(output)}\n`);
console.log(`Signed APK: ${path.resolve(output)}`);
