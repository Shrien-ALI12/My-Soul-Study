import { useEffect, useRef, useSyncExternalStore } from 'react';
import { mergeChanges } from './dataMerge.js';
import { apiRequest } from './apiClient.js';
import { externalizeFiles } from './filesService.js';
export { apiRequest } from './apiClient.js';

const entries = new Map();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let started = false;
let admin = false;
const safeRead = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const safeWrite = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
let installationId;
export function getInstallationId() {
  if (!installationId) {
    installationId = safeRead('shery_installation_id_v1') || crypto.randomUUID();
    safeWrite('shery_installation_id_v1', installationId);
  }
  return installationId;
}
function changed(entry) {
  entry.display = entry.restore(entry.value);
  entry.memoryOnly = !safeWrite(entry.cacheKey, { value: entry.value, base: entry.base, revision: entry.revision, pending: entry.pending, migrated: entry.migrated, legacyValue: entry.legacyValue });
  for (const listener of entry.listeners) listener();
  window.dispatchEvent(new Event('shery:sync-status'));
}
export function getCloudStatus() {
  const values = [...entries.values()];
  return { active: started, pending: values.filter(entry => entry.pending).length, loading: values.some(entry => entry.inFlight),
    migrations: values.filter(entry => entry.legacyValue !== undefined && !entry.migrated).length,
    memoryOnly: values.some(entry => entry.memoryOnly), errors: [...new Set(values.map(entry => entry.error).filter(Boolean))] };
}
async function synchronize(entry) {
  if (!started) return;
  if (entry.inFlight) return entry.inFlight;
  const request = (async () => {
    entry.error = '';
    try {
      let { document } = await apiRequest(`/api/study-data?key=${encodeURIComponent(entry.key)}`);
      if (!entry.migrated && entry.legacyValue !== undefined && (!entry.adminOnly || admin)) {
        const imported = await apiRequest('/api/study-data', { action: 'migrate', key: entry.key, importId: getInstallationId(), value: await externalizeFiles(entry.legacyValue) });
        document = imported.document;
        entry.migrated = true;
        entry.legacyValue = undefined;
      }
      if (document && document.revision < entry.revision) return;
      const remote = document?.value ?? entry.initial;
      entry.value = entry.pending ? mergeChanges(entry.base, entry.value, remote) : remote;
      entry.base = remote;
      entry.revision = document?.revision || 0;
      entry.hydrated = true;
      changed(entry);
      for (let attempt = 0; entry.pending && attempt < 4; attempt++) {
        const submitted = entry.value;
        try {
          const result = await apiRequest('/api/study-data', { action: 'save', key: entry.key, value: await externalizeFiles(submitted), revision: entry.revision });
          const next = mergeChanges(submitted, entry.value, result.document.value);
          entry.base = result.document.value;
          entry.value = next;
          entry.revision = result.document.revision;
          entry.pending = !same(next, entry.base);
          changed(entry);
        } catch (error) {
          if (error.status !== 409) throw error;
          const latest = error.data.document;
          entry.value = mergeChanges(entry.base, entry.value, latest?.value ?? entry.initial);
          entry.base = latest?.value ?? entry.initial;
          entry.revision = latest?.revision || 0;
          changed(entry);
        }
      }
      if (entry.pending) entry.error = 'فيه تعديل من جهاز تاني. تغييراتك محفوظة محلياً؛ اضغط إعادة المزامنة.';
    } catch (error) { entry.error = error.message; }
    finally { entry.inFlight = null; changed(entry); }
  })();
  entry.inFlight = request;
  window.dispatchEvent(new Event('shery:sync-status'));
  return request;
}
export function startCloudSync(visitor = {}) {
  started = true;
  admin = Boolean(visitor.admin);
  window.dispatchEvent(new CustomEvent('shery:cloud-ready', { detail: visitor }));
  return refreshCloudData();
}
export function refreshCloudData() { return Promise.allSettled([...entries.values()].filter(entry => admin || !entry.key.startsWith('email-')).map(synchronize)); }
export async function ensureCloudSaved(key) {
  const entry = entries.get(key);
  if (!started || !entry) throw Error('سجل الدخول واتصل بالسيرفر قبل نشر المحتوى.');
  for (let attempt = 0; attempt < 3; attempt++) {
    await synchronize(entry);
    if (entry.error) throw Error(entry.error);
    if (!entry.pending) return;
  }
  throw Error('التغييرات محفوظة محلياً، ولسه في انتظار تأكيد الحفظ على السيرفر.');
}
// Rewards are committed atomically by their API, then published to these caches.
export function acceptCloudDocuments(documents) {
  for (const [key, document] of Object.entries(documents || {})) {
    const entry = entries.get(key);
    if (!entry || document.revision < entry.revision) continue;
    entry.value = document.value;
    entry.base = document.value;
    entry.revision = document.revision;
    entry.pending = false;
    entry.hydrated = true;
    entry.error = '';
    changed(entry);
  }
}
export function useCloudState(key, initializer, options = {}) {
  const entryRef = useRef(null);
  if (!entryRef.current) {
    let entry = entries.get(key);
    if (!entry) {
      const serialize = options.serialize || (value => value), restore = options.restore || (value => value);
      const initial = serialize(typeof initializer === 'function' ? initializer() : initializer);
      const cacheKey = `shery_cloud_${key}_v1`, cache = safeRead(cacheKey);
      const legacyPresent = (options.legacyKeys || []).some(name => { try { return localStorage.getItem(name) !== null; } catch { return false; } });
      entry = { key, cacheKey, serialize, restore, initial, value: cache?.value ?? initial, base: cache?.base ?? initial, revision: cache?.revision || 0,
        pending: Boolean(cache?.pending), migrated: Boolean(cache?.migrated), legacyValue: cache?.migrated ? undefined : cache?.legacyValue ?? (legacyPresent ? initial : undefined), adminOnly: Boolean(options.adminOnly), listeners: new Set(), error: '', inFlight: null };
      entry.display = restore(entry.value);
      entries.set(key, entry);
    }
    entryRef.current = entry;
  }
  const entry = entryRef.current;
  const value = useSyncExternalStore(listener => { entry.listeners.add(listener); return () => entry.listeners.delete(listener); }, () => entry.display);
  useEffect(() => { if (started) void synchronize(entry); }, [entry]);
  const setValue = update => {
    entry.value = entry.serialize(typeof update === 'function' ? update(entry.display) : update);
    entry.pending = true;
    changed(entry);
    clearTimeout(entry.timer);
    entry.timer = setTimeout(() => void synchronize(entry), 400);
  };
  return [value, setValue, { hydrated: Boolean(entry.hydrated) }];
}

