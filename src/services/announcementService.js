import { apiRequest } from './cloudStore.js';
import { clearPushKind } from './pushNotifications.js';
const SEEN_KEY = 'shery_seen_announcement_id_v1';
const CACHE_KEY = 'shery_cached_announcement_v1';

export async function fetchPlatformAnnouncement() {
  try {
    const { document } = await apiRequest('/api/study-data?key=announcement');
    const announcement = document?.value || null;
    try { if (announcement) localStorage.setItem(CACHE_KEY, JSON.stringify(announcement)); else localStorage.removeItem(CACHE_KEY); } catch {}
    return announcement;
  } catch {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch { return null; }
  }
}
export async function publishAnnouncementToServer({ headline, message, badge }) {
  const { document } = await apiRequest('/api/study-data?key=announcement');
  const announcement = { id: `ann-${crypto.randomUUID()}`, headline, message, badge, at: Date.now() };
  const result = await apiRequest('/api/study-data', { action: 'save', key: 'announcement', value: announcement, revision: document?.revision || 0 });
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(announcement)); } catch {}
  return { ...result, announcement };
}
export function isAnnouncementSeen(id) { try { return !id || localStorage.getItem(SEEN_KEY) === String(id); } catch { return false; } }
export function markAnnouncementAsSeen(id) { try { if (id) localStorage.setItem(SEEN_KEY, String(id)); } catch {} void clearPushKind('announcement'); }
