import assert from 'node:assert/strict';
import { createApiTransport } from '../src/services/apiTransport.js';

let native = false;
let request;
const { apiFetch, resolveMediaUrl } = createApiTransport({ isNative: () => native, nativeRequest: options => request(options) });
const originalFetch = globalThis.fetch;
try {
  let called;
  native = false;
  globalThis.fetch = async (url, options) => {
    called = { url, options };
    return new Response('{"sessionAuthenticated":true}');
  };
  const webOptions = { credentials: 'same-origin', cache: 'no-store' };
  assert.equal((await apiFetch('/api/session', webOptions)).status, 200);
  assert.equal(called.url, '/api/session');
  assert.equal(called.options, webOptions);
  assert.equal(await resolveMediaUrl('/api/files?id=fixture'), '/api/files?id=fixture');

  native = true;
  globalThis.fetch = () => { throw Error('Native API requests must not use browser cross-origin fetch.'); };
  let requests = 0;
  request = async options => {
    requests++; called = options;
    return { status: 200, data: { sessionAuthenticated: true }, headers: { 'Content-Type': 'application/json', 'Set-Cookie': 'must-stay-native' } };
  };
  const response = await apiFetch('/api/session', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"action":"authorize"}',
  });
  assert.equal(called.url, 'https://my-soul-study.vercel.app/api/session');
  assert.equal(called.method, 'POST');
  assert.equal(called.data, '{"action":"authorize"}');
  assert.equal(called.disableRedirects, true);
  assert.deepEqual(await response.json(), { sessionAuthenticated: true });
  assert.equal(response.headers.get('set-cookie'), null, 'HttpOnly session cookies must not be exposed to callers.');
  const before = requests;
  for (const path of ['https://other.example/api/session', '//other.example/api/session', '/api/../admin']) {
    await assert.rejects(apiFetch(path));
  }
  assert.equal(requests, before, 'Reject foreign hosts before contacting the native bridge.');

  request = async () => ({ status: 401, data: { error: 'expired' }, headers: {} });
  assert.equal((await apiFetch('/api/session')).status, 401);
  request = async () => ({ status: 200, data: '<html>Wrong deployment</html>', headers: { 'Content-Type': 'text/html' } });
  await assert.rejects((await apiFetch('/api/session')).json());

  request = async options => {
    assert.equal(options.disableRedirects, true);
    return { status: 302, data: '', headers: { Location: 'https://media.example/audio?signature=fixture' } };
  };
  assert.equal(await resolveMediaUrl('/api/voice-notes?action=play&id=fixture'), 'https://media.example/audio?signature=fixture');
  assert.equal(await resolveMediaUrl('/api/files?id=fixture'), 'https://media.example/audio?signature=fixture');
  assert.equal(await resolveMediaUrl('https://drive.google.com/file/d/fixture/preview'), 'https://drive.google.com/file/d/fixture/preview');
  request = async () => ({ status: 302, data: '', headers: { location: 'http://insecure.example/file' } });
  await assert.rejects(resolveMediaUrl('/api/files?id=fixture'));

  const controller = new AbortController();
  let started = false;
  request = () => { started = true; return new Promise(() => {}); };
  controller.abort();
  await assert.rejects(apiFetch('/api/session', { signal: controller.signal }));
  assert.equal(started, false);
  const pendingController = new AbortController();
  const pending = apiFetch('/api/session', { signal: pendingController.signal });
  pendingController.abort();
  await assert.rejects(pending);
  console.log('PASS: browser same-origin behavior, native API routing, errors, redirect resolution, cookie isolation, and abort handling.');
} finally {
  globalThis.fetch = originalFetch;
}
