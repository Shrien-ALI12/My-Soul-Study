/**
 * Platform Smart Announcement Service
 * Syncs official system announcements between Eng. Tarek (Admin) and Dr. Shireen (Student).
 */

const SEEN_KEY = 'shery_seen_announcement_id_v1';
const CACHE_KEY = 'shery_cached_announcement_v1';

export async function fetchPlatformAnnouncement() {
  try {
    const res = await fetch('/api/telegram?action=getAnnouncement', {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(7000)
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.hasAnnouncement && data.announcement) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(data.announcement)); } catch {}
      return data.announcement;
    }
  } catch (err) {
    console.warn('Could not fetch latest announcement:', err);
  }

  // Fallback to cached announcement if offline
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) return JSON.parse(cached);
  } catch {}

  return null;
}

export async function publishAnnouncementToServer({ headline, message, badge, pin = '1617' }) {
  const res = await fetch('/api/telegram', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'publishAnnouncement',
      headline,
      message,
      badge,
      pin
    }),
    signal: AbortSignal.timeout(12000)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'فشل نشر الإشعار في المنصة؛ حاول مرة أخرى.');
  }

  try {
    if (data.announcement) localStorage.setItem(CACHE_KEY, JSON.stringify(data.announcement));
  } catch {}

  return data;
}

export function isAnnouncementSeen(id) {
  if (!id) return true;
  try {
    return localStorage.getItem(SEEN_KEY) === String(id);
  } catch {
    return false;
  }
}

export function markAnnouncementAsSeen(id) {
  if (!id) return;
  try {
    localStorage.setItem(SEEN_KEY, String(id));
  } catch {}
}
