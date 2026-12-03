import { sessionRevision, checkRejectedSession } from './sessionState.js';
import { apiFetch } from './apiTransport.js';

export async function apiRequest(path, body, options = {}) {
  const revision = sessionRevision();
  let response;
  try {
    response = await apiFetch(path, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(20000),
      ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}), ...options });
  } catch { throw Error('الاتصال بالسيرفر اتقطع. تغييراتك لسه على الجهاز؛ اتصل وحاول المزامنة تاني.'); }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) void checkRejectedSession(revision);
  if (!response.ok) throw Object.assign(new Error(data.error || 'تعذر مزامنة البيانات. حاول مرة أخرى.'), { status: response.status, data });
  return data;
}
