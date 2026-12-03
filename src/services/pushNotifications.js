import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { apiRequest } from './apiClient.js';
import { getInstallationId } from './cloudStore.js';

export const nativePushAvailable = () => Capacitor.getPlatform() === 'android' && import.meta.env?.VITE_TOTY_PUSH_ENABLED === 'true';
let initialized = false, listenersReady = false, registering = false;
let role = '', token = '', bound = '', lastCheck = 0;

async function bindToken() {
  if (!role || !token) return;
  const identity = `${role}:${token}`;
  if (bound === identity) return;
  await apiRequest('/api/push', { action: 'register', installationId: getInstallationId(), token });
  bound = identity;
}

async function register() {
  if (!role || registering || Date.now() - lastCheck < 30000) return;
  registering = true; lastCheck = Date.now();
  try {
    const status = await apiRequest('/api/push');
    if (!status.configured) return;
    let permission = await PushNotifications.checkPermissions();
    if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') permission = await PushNotifications.requestPermissions();
    if (permission.receive !== 'granted') {
      await apiRequest('/api/push', { action: 'disable', installationId: getInstallationId() }).catch(() => {});
      return;
    }
    if (token) await bindToken();
    else await PushNotifications.register();
  } catch { /* Retried on resume/online; never interrupt study or login. */ }
  finally { registering = false; }
}

export async function clearPushKind(kind) {
  if (!nativePushAvailable()) return;
  try {
    const { notifications } = await PushNotifications.getDeliveredNotifications();
    const selected = notifications.filter(notification => notification.tag === `toty-${kind}`);
    if (selected.length) await PushNotifications.removeDeliveredNotifications({ notifications: selected });
  } catch { /* Unsupported launchers still retain their normal notifications. */ }
}

export function initializePushNotifications() {
  if (initialized || !nativePushAvailable()) return;
  initialized = true;
  void (async () => {
    await PushNotifications.addListener('registration', result => {
      token = result.value;
      void bindToken().catch(() => { bound = ''; });
    });
    await PushNotifications.addListener('registrationError', () => { token = ''; bound = ''; });
    await PushNotifications.addListener('pushNotificationReceived', () => {
      window.dispatchEvent(new Event('focus'));
    });
    await PushNotifications.addListener('pushNotificationActionPerformed', action => {
      const kind = action.notification?.data?.kind;
      if (!['messages','announcement','voices','rewards'].includes(kind)) return;
      sessionStorage.setItem('toty_pending_notification', kind);
      window.dispatchEvent(new Event('shery:notification-open'));
    });
    listenersReady = true;
    void register();
  })().catch(() => {});
  window.addEventListener('shery:cloud-ready', event => {
    const next = event.detail?.role;
    if (!['tarek','shery'].includes(next)) return;
    if (role !== next) { role = next; bound = ''; lastCheck = 0; }
    if (listenersReady) void register();
  });
  window.addEventListener('shery:auth-required', () => { role = ''; bound = ''; });
  window.addEventListener('shery:resume', () => { if (listenersReady) void register(); });
  window.addEventListener('online', () => { if (listenersReady) { lastCheck = 0; void register(); } });
}
