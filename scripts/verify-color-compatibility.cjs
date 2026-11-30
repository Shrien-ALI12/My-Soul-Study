// Run after `npm run build` and `npm run preview -- --port 4186`.
// The legacy pass removes modern color support and @property from the built CSS.
// This checks graceful degradation; it is not a substitute for a physical iPhone.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');

const browser = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9356', `--user-data-dir=${path.resolve('tmp/color-compat-profile')}`, 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
const reports = [], errors = [], pending = new Map();
let ws, sequence = 0;
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(Error(`Timeout: ${method}`)); }, 12000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function until(fn, label) {
  for (let i = 0; i < 100; i++) { if (await fn()) return; await delay(100); }
  throw Error(`Timeout: ${label}`);
}
async function click(text) {
  assert.ok(await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width && e.textContent.includes(${JSON.stringify(text)})); b?.click(); return !!b; })()`), `Missing button: ${text}`);
  await delay(100);
}
async function close() {
  await evaluate(`(() => { const scope = document.querySelector('[aria-modal="true"]') || document; const b = [...scope.querySelectorAll('button')].find(e => /إغلاق|^اغلاق/.test(e.getAttribute('aria-label') || e.title)); if (!b) throw Error('Missing close button'); b.click(); })()`);
  await delay(100);
}
async function audit(label) {
  await delay(350);
  const report = await evaluate(`(${function () {
    const gradients = [], failures = [];
    for (const e of document.querySelectorAll('[class*="bg-gradient-to-"]')) {
      if (!e.getClientRects().length || e.closest('svg')) continue;
      const s = getComputedStyle(e);
      gradients.push(e.className);
      if (s.backgroundImage === 'none') failures.push({ kind: 'missing-gradient', classes: e.className });
      if (s.getPropertyValue('--tw-gradient-position').includes(' in ')) failures.push({ kind: 'modern-interpolation', classes: e.className });
      if (e.classList.contains('text-white') && s.backgroundColor === 'rgba(0, 0, 0, 0)') failures.push({ kind: 'missing-solid-fallback', classes: e.className });
    }
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    function rgba(color) { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].map((v, i) => i === 3 ? v / 255 : v); }
    const blend = (a, b) => a.slice(0, 3).map((v, i) => v * a[3] + b[i] * (1 - a[3])).concat(1);
    const lum = rgb => rgb.slice(0, 3).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
    let checked = 0;
    const scope = document.querySelector('[aria-modal="true"]') || document.body;
    for (const e of scope.querySelectorAll('*')) {
      const text = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ');
      if (!/[\p{L}\p{N}]/u.test(text) || !e.getClientRects().length || e.closest('svg, script, style, [disabled]') || e.classList.contains('bg-clip-text')) continue;
      const s = getComputedStyle(e), fg = rgba(s.color);
      if (s.visibility === 'hidden' || fg[3] === 0) continue;
      let opacity = 1, chain = [];
      for (let p = e; p; p = p.parentElement) { chain.unshift(p); opacity *= Number(getComputedStyle(p).opacity); }
      if (opacity < .9) continue;
      let backgrounds = [[255, 255, 255, 1]];
      for (const p of chain) {
        const ps = getComputedStyle(p);
        backgrounds = backgrounds.map(bg => blend(rgba(ps.backgroundColor), bg));
        if (ps.backgroundImage !== 'none' && !p.classList.contains('bg-clip-text')) {
          const via = !!ps.getPropertyValue('--tw-gradient-via-stops').trim();
          const stops = (via ? ['from', 'via', 'to'] : ['from', 'to']).map(k => ps.getPropertyValue('--tw-gradient-' + k).trim()).filter(v => v && v !== 'initial');
          if (stops.length) backgrounds = backgrounds.flatMap(bg => stops.map(stop => blend(rgba(stop), bg))).slice(-27);
        }
      }
      const score = Math.min(...backgrounds.map(bg => ratio(blend(fg, bg), bg)));
      const limit = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && Number(s.fontWeight) >= 700) ? 3 : 4.5;
      checked++;
      if (score + .04 < limit) failures.push({ kind: 'contrast', text: text.slice(0, 80), score: +score.toFixed(2), limit });
    }
    return { gradients: gradients.length, checked, failures, overflow: document.documentElement.scrollWidth > innerWidth + 2 };
  }.toString()})()`);
  reports.push({ label, ...report });
  assert.ok(!report.overflow, `${label}: page overflow`);
  assert.deepEqual(report.failures, [], `${label}: color regression`);
}
async function emulateLegacyColors() {
  return evaluate(`(${function () {
    let removed = 0;
    const modern = /(?:oklch|oklab|\blab|\blch|color-mix|color|rgb)\((?:from\b|[^)]*)/;
    const unsupported = value => /(?:oklch|oklab|\blab|\blch|color-mix)\(|color\(display-p3|rgb\(from|\bin (?:oklab|srgb)\b/.test(value);
    function serialize(rule) {
      if (rule.constructor.name === 'CSSPropertyRule') { removed++; return ''; }
      if (rule.constructor.name === 'CSSSupportsRule') {
        // Tailwind's WebKit branch initializes properties on older Safari.
        if (rule.conditionText.includes('-webkit-hyphens')) return [...rule.cssRules].map(serialize).join('\n');
        if (modern.test(rule.conditionText)) { removed++; return ''; }
      }
      if (rule.cssRules && !rule.style) return rule.cssText.slice(0, rule.cssText.indexOf('{') + 1) + [...rule.cssRules].map(serialize).join('\n') + '}';
      if (!rule.style) return rule.cssText;
      const style = rule.style;
      for (const name of [...style]) {
        if (!unsupported(style.getPropertyValue(name))) continue;
        removed++;
        // Unsupported syntax is still accepted as custom-property tokens.
        if (name.startsWith('--')) style.setProperty(name, 'unsupported-legacy-color');
        else style.removeProperty(name);
      }
      return rule.cssText;
    }
    const sheets = [...document.styleSheets].filter(s => s.href?.startsWith(location.origin));
    for (const sheet of sheets) {
      const css = [...sheet.cssRules].map(serialize).join('\n');
      const node = document.createElement('style'); node.textContent = css;
      sheet.ownerNode.remove(); document.head.append(node);
    }
    return removed;
  }.toString()})()`);
}

(async () => {
  await fs.mkdir('tmp', { recursive: true });
  let target;
  await until(async () => { try { target = await (await fetch('http://127.0.0.1:9356/json/new?about:blank', { method: 'PUT', signal: AbortSignal.timeout(500) })).json(); return true; } catch { return false; } }, 'browser');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.addEventListener('message', event => {
    const d = JSON.parse(event.data);
    if (d.id) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p?.reject(Error(JSON.stringify(d.error))) : p?.resolve(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
    if (d.method === 'Fetch.requestPaused') void cdp('Fetch.failRequest', { requestId: d.params.requestId, errorReason: 'BlockedByClient' });
  });
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  await cdp('Page.enable'); await cdp('Runtime.enable');
  // Keep browser checks local and never send telemetry, login, email or AI calls.
  await cdp('Fetch.enable', { patterns: [
    { urlPattern: '*://*/api/*' }, { urlPattern: '*://api.telegram.org/*' },
    { urlPattern: '*://generativelanguage.googleapis.com/*' }, { urlPattern: '*://drive.google.com/*' }, { urlPattern: '*://docs.google.com/*' }
  ] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `sessionStorage.setItem('shery_study_gate_unlocked','true');localStorage.setItem('shery_welcome_letter_seen','true');localStorage.setItem('shery_theme','light');` });
  for (const legacy of [false, true]) {
    await cdp('Page.navigate', { url: process.env.TEST_URL || 'http://127.0.0.1:4186/' });
    await until(() => evaluate(`!!document.querySelector('article')`), 'home');
    if (legacy) assert.ok(await emulateLegacyColors() > 0, 'Legacy pass must remove modern features');
    for (const theme of ['light', 'dark']) {
      if (await evaluate(`document.documentElement.dataset.theme`) !== theme) await evaluate(`document.querySelector('[aria-label="تبديل الوضع الليلي والنهاري"]').click()`);
      for (const width of [320, 375, 390, 768, 1440]) {
        await cdp('Emulation.setDeviceMetricsOverride', { width, height: 812, deviceScaleFactor: 1, mobile: true });
        await audit(`${legacy ? 'legacy' : 'modern'} ${theme} home ${width}`);
      }
      await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
      await evaluate(`window.scrollTo(0, [...document.querySelectorAll('h3')].find(e=>e.textContent.includes('Stereochemistry 1')).getBoundingClientRect().top + scrollY - 110)`);
      const screenshot = await cdp('Page.captureScreenshot', { format: 'png' });
      await fs.writeFile(`tmp/colors-${legacy ? 'legacy' : 'modern'}-${theme}.png`, Buffer.from(screenshot.data, 'base64'));
      for (const name of ['جواب طارق', 'الجدول', 'زرار الدلع', 'الكشكول', 'صوت طارق', 'تايمر التركيز', 'فرفشة وألعاب', 'لوحة التحكم']) {
        await evaluate(`document.querySelector('[aria-label="فتح قائمة الأدوات"]').click()`);
        await click(name); await audit(`${legacy ? 'legacy' : 'modern'} ${theme} ${name}`); await close();
      }
      await evaluate(`document.querySelector('.chat-trigger').click()`); await audit(`${legacy ? 'legacy' : 'modern'} ${theme} chat`); await close();
      await click('مذاكرة المحاضرة'); await audit(`${legacy ? 'legacy' : 'modern'} ${theme} lecture`);
      await click('قاعة امتحانات'); await audit(`${legacy ? 'legacy' : 'modern'} ${theme} exam`); await close();
      await evaluate(`document.querySelector('[aria-label="الصفحة الرئيسية لمنصة شيري"]').click()`);
    }
  }
  assert.deepEqual(errors, [], 'Runtime exceptions');
  console.log(JSON.stringify({ screens: reports.length, textChecks: reports.reduce((n, r) => n + r.checked, 0), gradientChecks: reports.reduce((n, r) => n + r.gradients, 0), failures: 0 }, null, 2));
})().catch(async error => {
  console.error(error); process.exitCode = 1;
  if (ws?.readyState === 1) console.error(await evaluate(`({url:location.href,text:document.body.innerText.slice(0,600)})`), errors);
}).finally(async () => {
  await fs.writeFile('tmp/color-compatibility-audit.json', JSON.stringify(reports, null, 2));
  if (ws?.readyState === 1) { try { await cdp('Browser.close'); } catch {} }
  ws?.close(); browser.kill();
});
