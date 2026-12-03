// Local browser regression. Uses a separate profile and never calls an AI API.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9348', `--user-data-dir=${path.resolve('tmp/theme-browser-profile')}`, 'about:blank'
], { windowsHide: true, stdio: 'ignore' });
let ws, sequence = 0;
const pending = new Map(), errors = [], reports = [];
async function until(fn, label) {
  for (let i = 0; i < 100; i++) { if (await fn()) return; await delay(100); }
  throw Error(`Timeout: ${label}`);
}
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(Error(`Timeout: ${method}`)); }, 12000);
    pending.set(id, { resolve: v => { clearTimeout(timer); resolve(v); }, reject: e => { clearTimeout(timer); reject(e); } });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function click(text, exact = false) {
  assert.ok(await evaluate(`(() => { const b = [...document.querySelectorAll('button')].find(e => e.getBoundingClientRect().width && ${exact ? 'e.textContent.trim() ===' : 'e.textContent.includes('} ${JSON.stringify(text)}${exact ? '' : ')'}); b?.click(); return !!b; })()`), `Missing button: ${text}`);
  await delay(100);
}
async function setValue(selector, value) {
  await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); const p = e instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : e instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(p, 'value').set.call(e, ${JSON.stringify(value)}); e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); })()`);
  await delay(70);
}
async function viewport(width, height = 900) { await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false }); await delay(70); }
async function close() {
  await evaluate(`(() => { const scope = document.querySelector('[aria-modal="true"]') || document; const b = [...scope.querySelectorAll('button')].find(e => /إغلاق|^اغلاق/.test(e.getAttribute('aria-label') || e.title)); if(!b) throw Error('No close button'); b.click(); })()`);
  await delay(70);
}
async function menu(text) {
  await evaluate(`document.querySelector('[aria-label="فتح قائمة الأدوات"]')?.click()`); await click(text);
}
async function screenshot(name) {
  const image = await cdp('Page.captureScreenshot', { format: 'png' });
  await fs.writeFile(path.resolve('tmp', name + '.png'), Buffer.from(image.data, 'base64'));
}
async function audit(label, selector = '[aria-modal="true"]') {
  // Measure settled states instead of intermediate transition colors.
  await delay(350);
  const report = await evaluate(`(${function (selector) {
    const scope = document.querySelector(selector) || document.body;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    function rgba(color) { ctx.clearRect(0,0,1,1);ctx.fillStyle = color || 'transparent';ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].map((v,i)=>i===3?v/255:v); }
    const blend = (a,b) => a.slice(0,3).map((v,i)=>v*a[3]+b[i]*(1-a[3])).concat(1);
    function backgrounds(el) {
      const chain=[];for(let p=el;p;p=p.parentElement)chain.unshift(p);
      let values=[[255,255,255,1]];
      for(const p of chain){ const s=getComputedStyle(p), color=rgba(s.backgroundColor);values=values.map(v=>blend(color,v));
        if(s.backgroundImage!=='none' && !p.classList.contains('bg-clip-text')){
          const hasVia = !!s.getPropertyValue('--tw-gradient-via-stops').trim();
          const stops=(hasVia?['from','via','to']:['from','to']).map(k=>s.getPropertyValue('--tw-gradient-'+k).trim()).filter(v=>v && !v.includes('initial'));
          if(stops.length) values=values.flatMap(bg=>stops.map(color=>blend(rgba(color),bg))).slice(-27);
        }
      }return values;
    }
    const lum = rgb => rgb.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
    const ratio = (a,b) => (Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
    const failures=[];let checked=0;
    for(const e of scope.querySelectorAll('*')) {
      if(e.closest('svg') || ['SCRIPT','STYLE','OPTION'].includes(e.tagName)) continue;
      const text=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ');
      if(!/[\p{L}\p{N}]/u.test(text) || !e.getClientRects().length) continue;
      const s=getComputedStyle(e);if(s.visibility==='hidden' || e.closest('[disabled]'))continue;
      if(e.closest('.backface-hidden.hidden') || e.classList.contains('bg-clip-text'))continue;
      let opacity=1;for(let p=e;p;p=p.parentElement)opacity*=Number(getComputedStyle(p).opacity);
      if(opacity<.9)continue;
      const fg=rgba(s.color);if(fg[3]===0)continue;
      const score=Math.min(...backgrounds(e).map(bg=>ratio(blend(fg,bg),bg)));
      const limit=parseFloat(s.fontSize)>=24 || (parseFloat(s.fontSize)>=18.66 && Number(s.fontWeight)>=700)?3:4.5;
      checked++;if(score+.04<limit)failures.push({text:text.slice(0,90),score:+score.toFixed(2),limit,classes:e.className,fg:s.color,backgrounds:backgrounds(e).slice(0,5)});
    }
    return {checked,failures,overflow:document.documentElement.scrollWidth>innerWidth+2};
  }.toString()})(${JSON.stringify(selector)})`);
  assert.ok(!report.overflow, `${label}: horizontal page overflow`);
  reports.push({ label, ...report });
}
async function home() { await evaluate(`document.querySelector('[aria-label="الصفحة الرئيسية لمنصة شيري"]').click()`); await delay(80); }
async function doctor(name) { await evaluate(`(() => {const a=[...document.querySelectorAll('article')].find(e=>e.querySelector('h3')?.textContent.includes(${JSON.stringify(name)}));if(!a)throw Error('Doctor missing');a.querySelector('button').click();})()`); await delay(80); }
(async () => {
  browser.on('error', error => errors.push(error.message));
  let target;
  await until(async () => { try { target = await (await fetch('http://127.0.0.1:9348/json/new?about:blank', { method: 'PUT', signal: AbortSignal.timeout(500) })).json(); return true; } catch { return false; } }, 'browser');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.addEventListener('message', event => { const d=JSON.parse(event.data);if(d.id){const p=pending.get(d.id);pending.delete(d.id);d.error?p?.reject(Error(JSON.stringify(d.error))):p?.resolve(d.result);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text); });
  await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  await cdp('Network.setBlockedURLs', { urls: ['https://drive.google.com/*','https://docs.google.com/*','https://generativelanguage.googleapis.com/*'] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('shery_welcome_letter_seen','true');sessionStorage.setItem('shery_study_gate_unlocked','true');` });
  await cdp('Page.navigate', { url: 'http://127.0.0.1:4174/' });
  await until(() => evaluate(`!!document.querySelector('article')`), 'home');
  for (const theme of ['light','dark']) {
    if(await evaluate(`document.documentElement.dataset.theme`)!==theme) await click('نهاري');
    assert.equal(await evaluate(`document.documentElement.dataset.theme`), theme);
    for(const width of [320,375,768,1440,1920]){await viewport(width);await audit(theme+' home '+width,'body');}
    await viewport(1440);await screenshot('theme-'+theme+'-home');
    for(const name of ['جواب طارق','الجدول','زرار الدلع','الكشكول','صوت طارق','تايمر التركيز','فرفشة وألعاب','لوحة التحكم']) {
      await menu(name);await audit(theme+' '+name);
      if(name==='جواب طارق'){await click('افتحي جواب');await audit(theme+' opened letter');}
      if(name==='الكشكول'){await click('ملاحظة جديدة');await audit(theme+' notebook form');}
      if(name==='فرفشة وألعاب')for(const tab of ['فوازير ذكاء','شيري ضد طارق','عجلة الحظ','كروت الذاكرة']){await click(tab);await audit(theme+' '+tab);}
      if(name==='لوحة التحكم'){
        if(await evaluate(`!!document.querySelector('input[type=password]')`)){
          const source = await fs.readFile('src/components/AdminDashboard.jsx','utf8');
          const pin = source.match(/const ADMIN_PIN\s*=\s*["']([^"']+)["']/)?.[1];
          assert.ok(pin, 'Local admin test credential missing');
          await setValue('input[type=password]',pin);await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);await delay(80);
        }
        for(const tab of ['إضافة ملف للدكتور','رفع أسئلة JSON','إضافة سؤال يدوي','إضافة كبسولة / كارت','إعدادات الذكاء','تسجيلات وفويسات','سجل نشاط']){await click(tab);await audit(theme+' admin '+tab);}
      }
      await close();
    }
    await evaluate(`document.querySelector('[aria-label="رني على طارق أو ابعتي واتساب"]').click()`);await delay(70);await audit(theme+' contact');await close();
    await evaluate(`document.querySelector('button[title="متجر مكافآت طارق"]').click()`);await delay(70);await audit(theme+' rewards');await close();
    await doctor('هاني');await click('مذاكرة الملف');await audit(theme+' file study','body');
    await click('قاعة امتحانات');await audit(theme+' exam config');await click('ابدأي الاختبار');await audit(theme+' exam running');
    await evaluate(`document.querySelector('[aria-label="قاعة الامتحانات"] button.w-full.text-right')?.click()`);
    await audit(theme+' answer feedback');
    await screenshot('theme-'+theme+'-exam');await close();
    await click('قاعة امتحانات');await click('أسئلة مقالية');await click('ابدأي الاختبار');
    await audit(theme+' essay');await click('كتابة نصية');await audit(theme+' essay textarea');
    await click('عرض نموذج الإجابة والميكانيزم');await audit(theme+' essay model answer');
    await screenshot('theme-'+theme+'-diagrams');await close();
    await home();
    await evaluate(`document.querySelector('.chat-trigger').click()`);await delay(70);await audit(theme+' chat','.chat-panel');await screenshot('theme-'+theme+'-chat');await close();
    await click(theme==='dark'?'نهاري':'ليلي');
  }
  for(const theme of ['dark','light']){
    await evaluate(`localStorage.setItem('shery_theme',${JSON.stringify(theme)});sessionStorage.removeItem('shery_study_gate_unlocked');`);
    // Override the normal test bootstrap so the gate can be reviewed.
    const gateScript = await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`sessionStorage.removeItem('shery_study_gate_unlocked');`});
    await cdp('Page.reload');await until(()=>evaluate(`!!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'private gate');
    assert.equal(await evaluate(`document.documentElement.dataset.theme`),theme);
    await viewport(375,812);await audit(theme+' private gate');await screenshot('theme-'+theme+'-gate');
    await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:gateScript.identifier});
    await setValue('input[placeholder="اكتب كلمة السر هنا..."]','توتي');await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);
    await until(()=>evaluate(`!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'gate unlock');
    await click(theme==='dark'?'نهاري':'ليلي');
    assert.equal(await evaluate(`document.documentElement.dataset.theme`),theme==='dark'?'light':'dark');
  }
  await viewport(1440);await menu('الجدول');await cdp('Emulation.setEmulatedMedia',{media:'print'});await audit('print schedule');await cdp('Emulation.setEmulatedMedia',{media:''});await close();
  assert.equal(errors.length,0,errors.join('\n'));
  await fs.writeFile('tmp/theme-audit.json',JSON.stringify(reports,null,2));
  const failures=reports.filter(r=>r.failures.length);
  console.log(JSON.stringify({screens:reports.length,checked:reports.reduce((n,r)=>n+r.checked,0),failingScreens:failures.length,failures:failures.flatMap(r=>r.failures.map(f=>({label:r.label,...f}))).slice(0,8)},null,2));
  assert.equal(failures.length,0,'Text contrast failures remain; see tmp/theme-audit.json');
})().catch(async error=>{console.error(error);process.exitCode=1;await fs.writeFile('tmp/theme-audit.json',JSON.stringify(reports,null,2));if(ws?.readyState===1){console.error(await evaluate(`document.body.innerText.slice(-1800)`));await screenshot('theme-test-failure');}}).finally(async()=>{if(ws?.readyState===1){try{await cdp('Browser.close');}catch{}}browser.kill();ws?.close();});
