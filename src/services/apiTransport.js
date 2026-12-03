import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { STUDY_SITE_URL } from './mobileConfig.js';

// Native HTTP uses Android's persistent cookie jar, including HttpOnly cookies.
// Browser requests retain the existing same-origin session and origin checks.
export function createApiTransport({
  isNative = () => Capacitor.isNativePlatform(),
  nativeRequest = options => CapacitorHttp.request(options),
} = {}) {
  async function apiFetch(path, options = {}) {
    if (!isNative()) return fetch(path, options);
    const url = new URL(path, STUDY_SITE_URL);
    if (url.origin !== STUDY_SITE_URL || !url.pathname.startsWith('/api/')) {
      throw Error('عنوان خدمة التطبيق غير صالح.');
    }
    const { signal } = options;
    signal?.throwIfAborted();
    const headers = Object.fromEntries(new Headers(options.headers).entries());
    headers['Cache-Control'] = 'no-cache';
    const request = nativeRequest({
      url: url.href,
      method: options.method || 'GET',
      headers,
      ...(options.body !== undefined ? { data: options.body } : {}),
      responseType: 'text',
      disableRedirects: true,
      connectTimeout: 20000,
      readTimeout: 45000,
    });
    // The bridge cannot cancel an in-flight native request. Stop awaiting it and
    // ignore its response on abort; writes retain their existing idempotency IDs.
    let onAbort;
    try {
      const result = await (signal ? Promise.race([
        request,
        new Promise((_, reject) => {
          onAbort = () => reject(signal.reason || new DOMException('Aborted', 'AbortError'));
          signal.addEventListener('abort', onAbort, { once: true });
          if (signal.aborted) onAbort();
        }),
      ]) : request);
      const responseHeaders = new Headers();
      for (const [name, value] of Object.entries(result.headers || {})) {
        if (!/^set-cookie2?$/i.test(name)) responseHeaders.set(name, String(value));
      }
      const body = [204, 205, 304].includes(result.status) ? null :
        typeof result.data === 'string' ? result.data : JSON.stringify(result.data ?? null);
      return new Response(body, { status: result.status, headers: responseHeaders });
    } finally {
      if (onAbort) signal.removeEventListener('abort', onAbort);
    }
  }

  async function resolveMediaUrl(value) {
    if (!value || !isNative() || !isPrivateMediaUrl(value)) return value;
    // Resolve the authenticated redirect without downloading a whole PDF/audio
    // through the JavaScript bridge. The media element uses its expiring URL.
    const response = await apiFetch(new URL(value, STUDY_SITE_URL).href);
    const location = response.headers.get('location');
    if (response.status !== 302 || !location) throw Error('تعذر فتح الملف. راجع الاتصال وسجل الدخول مرة أخرى.');
    const target = new URL(location, STUDY_SITE_URL);
    if (target.protocol !== 'https:' || target.username || target.password) throw Error('رابط الملف غير صالح.');
    return target.href;
  }
  return { apiFetch, resolveMediaUrl };
}

export const { apiFetch, resolveMediaUrl } = createApiTransport();

export function isPrivateMediaUrl(value) {
  try {
    const url = new URL(value, STUDY_SITE_URL);
    return url.origin === STUDY_SITE_URL &&
      (url.pathname === '/api/files' || (url.pathname === '/api/voice-notes' && url.searchParams.get('action') === 'play'));
  } catch { return false; }
}
