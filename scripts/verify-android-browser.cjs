// Isolated browser smoke test. All API traffic is blocked; no production data.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const chromeLog = fsSync.openSync('tmp/android-browser-chrome.log', 'w');
// Serve only built assets: this smoke test needs no API/config loading or DB.
const builtRoot = path.resolve('dist');
const server = http.createServer(async (request, response) => {
  try {
    const pathname = new URL(request.url, 'http://127.0.0.1').pathname;
    if (pathname.startsWith('/api/')) { response.writeHead(503); response.end(); return; }
    const file = path.resolve(builtRoot, '.' + decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(builtRoot + path.sep)) { response.writeHead(403); response.end(); return; }
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png' };
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    response.end(await fs.readFile(file));
  } catch { if (!response.headersSent) response.writeHead(404); response.end(); }
});
server.listen(4184, '127.0.0.1');
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9358', `--user-data-dir=${path.resolve('tmp/android-browser-profile-' + Date.now())}`, 'about:blank',
], { windowsHide: true, stdio: ['ignore', chromeLog, chromeLog] });
let socket, sequence = 0;
const pending = new Map(), errors = [];
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(Error('Timeout: ' + method)); }, 10000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function until(check, label) {
  for (let i = 0; i < 400; i++) { if (await check()) return; await delay(100); }
  throw Error('Timeout: ' + label);
}
async function click(label) {
  assert.ok(await evaluate(`(() => {const b=[...document.querySelectorAll('button')].find(e=>e.getClientRects().length&&(e.textContent.includes(${JSON.stringify(label)})||e.title===${JSON.stringify(label)})); b?.click();return !!b;})()`), 'Missing button: ' + label);
  await delay(100);
}
const timerText = () => evaluate(`document.querySelector('[aria-label="تايمر التركيز والرواقان"] .font-mono')?.textContent.trim()`);
async function back() {
  const handled = await evaluate(`!window.dispatchEvent(new Event('shery:android-back',{cancelable:true}))`);
  assert.equal(handled, true);
  await delay(100);
}
(async () => {
  try {
    let target;
    await until(async () => {
      try {
        if (!target) target = await (await fetch('http://127.0.0.1:9358/json/new?about:blank', { method: 'PUT', signal: AbortSignal.timeout(500) })).json();
        return (await fetch('http://127.0.0.1:4184/', { signal: AbortSignal.timeout(500) })).ok;
      } catch { return false; }
    }, 'local browser/server');
    socket = new WebSocket(target.webSocketDebuggerUrl);
    socket.addEventListener('message', event => {
      const data = JSON.parse(event.data);
      if (data.id) {
        const job = pending.get(data.id); pending.delete(data.id);
        data.error ? job?.reject(Error(JSON.stringify(data.error))) : job?.resolve(data.result);
      } else if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.exception?.description || data.params.exceptionDetails.text);
    });
    await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }));
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
    await cdp('Network.setBlockedURLs', { urls: ['*/api/*', 'https://drive.google.com/*', 'https://docs.google.com/*', 'https://generativelanguage.googleapis.com/*'] });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
      localStorage.clear();sessionStorage.clear();
      localStorage.setItem('shery_welcome_letter_seen','true');
      sessionStorage.setItem('shery_study_gate_unlocked','true');
      window.__realNow=Date.now; window.__clockOffset=0; Date.now=()=>window.__realNow()+window.__clockOffset;
    ` });
    await cdp('Page.navigate', { url: 'http://127.0.0.1:4184/' });
    await until(() => evaluate(`!!document.querySelector('article')`), 'home');
    await evaluate(`document.querySelector('[aria-label="فتح قائمة الأدوات"]').click()`);
    await click('تايمر التركيز');
    await until(async () => (await timerText()) === '25:00', 'initial timer');
    await click('ابدأي المذاكرة');
    await evaluate(`window.__clockOffset=12000;window.dispatchEvent(new Event('shery:resume'))`);
    await delay(100);
    const resumed = await timerText();
    assert.match(resumed, /^24:4[78]$/, 'Timer must account for elapsed background time.');
    await click('إيقاف مؤقت');
    const paused = await timerText();
    await evaluate(`window.__clockOffset+=60000;window.dispatchEvent(new Event('shery:resume'))`);
    await delay(100);
    assert.equal(await timerText(), paused, 'Paused timer must not advance.');
    await click('إعادة التايمر');
    assert.equal(await timerText(), '25:00');
    await click('ابدأي المذاكرة');
    await evaluate(`window.__clockOffset+=1501000;document.dispatchEvent(new Event('visibilitychange'))`);
    await until(() => evaluate(`document.querySelector('[aria-label="تايمر التركيز والرواقان"]').textContent.includes('خلصتي الجلسة')`), 'completed timer');
    assert.equal(await timerText(), '00:00');
    await back();
    assert.equal(await evaluate(`!!document.querySelector('[aria-label="تايمر التركيز والرواقان"]')`), false);
    await evaluate(`document.querySelector('article button').click()`);
    await delay(100);
    await back();
    assert.ok(await evaluate(`!!document.querySelector('article')`), 'Android back returns from a course to home.');
    assert.equal(await evaluate(`document.documentElement.scrollWidth > innerWidth + 2`), false, 'No horizontal overflow at phone width.');
    assert.deepEqual(errors, []);
    const screenshot = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await fs.writeFile('tmp/android-browser-home.png', Buffer.from(screenshot.data, 'base64'));
    console.log('PASS: phone layout, background elapsed time, pause/reset/completion, modal back and course back.');
  } catch (error) {
    console.error((await fs.readFile('tmp/android-browser-chrome.log', 'utf8')).slice(-1800));
    throw error;
  } finally {
    socket?.close(); browser.kill(); server.close(); server.closeAllConnections();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
