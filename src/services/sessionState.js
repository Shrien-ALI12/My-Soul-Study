import { apiFetch } from './apiTransport.js';

let revision = 0;
let authorizing = false;
let renewal;

export const sessionRevision = () => revision;
export const isCurrentSession = expected => expected === revision && !authorizing;
export function beginAuthorization() { authorizing = true; return ++revision; }
export function finishAuthorization(attempt) {
  if (attempt !== revision) return false;
  authorizing = false;
  revision++;
  return true;
}
export async function readServerSession() {
  let response;
  try {
    response = await apiFetch('/api/session', { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(10000) });
  } catch { throw Error('تعذر الاتصال بخدمة الدخول. راجع الاتصال وحاول مرة أخرى.'); }
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.sessionAuthenticated !== 'boolean' || (data.sessionAuthenticated && (!data.visitor?.id || !['tarek', 'shery'].includes(data.visitor.role)))) {
    throw Error(data?.error || 'خدمة الدخول غير متاحة حالياً. حاول مرة أخرى بعد قليل.');
  }
  return data;
}
export function requireFreshLogin(expected) {
  if (!isCurrentSession(expected)) return false;
  revision++;
  try { sessionStorage.removeItem('shery_study_gate_unlocked'); } catch {}
  window.dispatchEvent(new Event('shery:auth-required'));
  return true;
}
export function checkRejectedSession(expected) {
  if (!isCurrentSession(expected)) return Promise.resolve();
  if (renewal?.revision === expected) return renewal.promise;
  const promise = readServerSession().then(status => {
    if (!status.sessionAuthenticated) requireFreshLogin(expected);
  }).catch(() => { /* An unavailable API must not repeatedly reopen the gate. */ });
  renewal = { revision: expected, promise };
  void promise.finally(() => { if (renewal?.promise === promise) renewal = undefined; });
  return promise;
}
