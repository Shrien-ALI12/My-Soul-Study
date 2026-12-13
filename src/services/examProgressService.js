const STORAGE_KEY = 'shery_active_exam_session_v1';
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

function stripHeavyImages(submissions) {
  if (!submissions || typeof submissions !== 'object') return {};
  return Object.fromEntries(
    Object.entries(submissions).map(([key, item]) => [
      key,
      item && typeof item === 'object'
        ? { text: item.text || '', imageBase64: null, imageMime: item.imageMime || 'image/jpeg', imageName: '', ...(item.reviewed !== undefined ? { reviewed: Boolean(item.reviewed) } : {}) }
        : item
    ])
  );
}

export function loadActiveExamSession() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.doctorId || parsed.examState !== 'running') {
      return null;
    }
    if (parsed.updatedAt && Date.now() - Number(parsed.updatedAt) > MAX_AGE_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveExamSession(session) {
  if (typeof window === 'undefined' || !session?.doctorId) return false;
  const payload = { ...session, updatedAt: Date.now() };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    // Retry without large base64 essay images if storage quota is tight.
    try {
      const compact = payload.essayState
        ? {
            ...payload,
            essayState: {
              ...payload.essayState,
              userSubmissions: stripHeavyImages(payload.essayState.userSubmissions)
            }
          }
        : payload;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

export function updateActiveExamEssayProgress(doctorId, essayState) {
  const existing = loadActiveExamSession();
  if (!existing || (doctorId && existing.doctorId !== doctorId)) return false;
  return saveActiveExamSession({
    ...existing,
    essayState: {
      currentIndex: Number.isInteger(essayState?.currentIndex) ? essayState.currentIndex : 0,
      inputMode: essayState?.inputMode === 'text' ? 'text' : 'camera',
      userSubmissions: essayState?.userSubmissions || {},
      evaluations: essayState?.evaluations || {}
    }
  });
}

export function clearActiveExamSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted modes.
  }
}
