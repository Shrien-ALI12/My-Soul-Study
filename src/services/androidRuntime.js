import { Capacitor, SystemBars } from '@capacitor/core';
import { App } from '@capacitor/app';
import { initializePushNotifications } from './pushNotifications.js';

export function initializeAndroid() {
  if (Capacitor.getPlatform() !== 'android') return;
  document.documentElement.classList.add('native-android');
  initializePushNotifications();
  const updateBars = () => {
    void SystemBars.setStyle({ style: document.documentElement.dataset.theme === 'dark' ? 'LIGHT' : 'DARK' }).catch(() => {});
  };
  updateBars();
  const themeObserver = new MutationObserver(updateBars);
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  void App.addListener('backButton', () => {
    const back = new Event('shery:android-back', { cancelable: true });
    if (window.dispatchEvent(back)) void App.minimizeApp();
  });
  void App.addListener('appStateChange', ({ isActive }) => {
    window.dispatchEvent(new Event(isActive ? 'focus' : 'blur'));
    if (isActive) window.dispatchEvent(new Event('shery:resume'));
  });
}
