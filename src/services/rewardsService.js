import { apiRequest } from './apiClient.js';
import { acceptCloudDocuments, ensureCloudSaved, refreshCloudData } from './cloudStore.js';

const KEY = 'shery_reward_earnings_outbox_v1';
let running;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = items => localStorage.setItem(KEY, JSON.stringify(items));
const changed = () => window.dispatchEvent(new Event('shery:rewards-changed'));

export function queueRewardPoints(points, source, context = {}) {
  if (!Number.isSafeInteger(points) || points <= 0) return;
  write([...read(), { id: crypto.randomUUID(), action: 'earn', points, source, context }]);
  void flushRewardPoints().catch(() => {});
}
export async function flushRewardPoints() {
  if (running) return running;
  running = (async () => {
    await ensureCloudSaved('progress');
    await ensureCloudSaved('rewards');
    while (read().length) {
      const event = read()[0];
      const result = await apiRequest('/api/rewards', event);
      acceptCloudDocuments(result.documents);
      write(read().filter(item => item.id !== event.id));
    }
    window.dispatchEvent(new CustomEvent('shery:reward-sync', { detail: '' }));
  })();
  try { await running; }
  catch (error) {
    window.dispatchEvent(new CustomEvent('shery:reward-sync', { detail: error.message }));
    throw error;
  } finally { running = null; }
}
let operation = Promise.resolve();
export function submitRewardAction(body) {
  const next = operation.catch(() => {}).then(async () => {
    await flushRewardPoints();
    try {
      const result = await apiRequest('/api/rewards', body, { signal: AbortSignal.timeout(45000) });
      acceptCloudDocuments(result.documents);
      changed();
      return result;
    } catch (error) {
      // A timeout may follow a committed claim. Refresh before offering a retry.
      await refreshCloudData();
      changed();
      throw error;
    }
  });
  operation = next;
  return next;
}
export function getRewardHistory() { return apiRequest('/api/rewards'); }
export async function retryRewardEmail(id) {
  const result = await apiRequest('/api/rewards', { action: 'retry-email', id }, { signal: AbortSignal.timeout(45000) });
  changed();
  return result;
}
window.addEventListener('online', () => void flushRewardPoints().catch(() => {}));
window.addEventListener('shery:cloud-ready', () => void flushRewardPoints().catch(() => {}));
