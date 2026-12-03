const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9379', `--user-data-dir=${path.resolve('tmp/messages-browser-profile')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket, sequence = 0, failSend = false, pool;
const pending = new Map(), errors = [], tabs = [];
const marker = 'direct-browser-' + Date.now();
function cdp(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(Error('Timeout: ' + method)); }, 25000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function until(check, label) { for (let i=0;i<140;i++) { if(await check()) return; await delay(200); } throw Error('Timeout: '+label); }
async function evaluate(tab, expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, tab);
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function input(tab, selector, value) {
  await evaluate(tab, `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing input');Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
}
async function click(tab, text) { await evaluate(tab, `(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width&&!e.disabled&&e.textContent.includes(${JSON.stringify(text)}));if(!b)throw Error('Missing button: '+${JSON.stringify(text)});b.click()})()`); }
async function byLabel(tab, label) { await evaluate(tab, `document.querySelector('[aria-label='+${JSON.stringify(JSON.stringify(label))}+']').click()`); }
async function newTab() {
  const context = await cdp('Target.createBrowserContext');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId: context.browserContextId });
  const { sessionId: tab } = await cdp('Target.attachToTarget', { targetId, flatten: true }); tabs.push(tab);
  await cdp('Page.enable', {}, tab); await cdp('Runtime.enable', {}, tab); await cdp('Network.enable', {}, tab);
  await cdp('Network.setBypassServiceWorker', { bypass: true }, tab);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, tab);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('shery_welcome_letter_seen','true')` }, tab);
  await cdp('Page.navigate', { url: 'http://127.0.0.1:4182/' }, tab);
  return tab;
}
async function gate(tab, code) {
  await until(() => evaluate(tab, `!!document.querySelector('[placeholder="اكتب كلمة السر هنا..."]')`), 'gate');
  await input(tab, '[placeholder="اكتب كلمة السر هنا..."]', code); await click(tab, 'دخول المنصة');
  await until(() => evaluate(tab, `!document.querySelector('[aria-label="بوابة عالم شيري"]')`), 'login');
}
async function screenshot(tab, name) { await fs.writeFile(path.resolve('tmp',name), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, tab)).data,'base64')); }
async function main() {
  try {
    const { loadEnv } = await import('vite'), { default: pg } = await import('pg');
    const env = loadEnv('test', process.cwd(), '');
    if(!env.STUDY_TEST_BRANCH_ID || env.DATABASE_URL===loadEnv('development', process.cwd(), '').DATABASE_URL)throw Error('Isolated database required');
    pool=new pg.Pool({connectionString:env.DATABASE_URL.replace(/sslmode=require(?=&|$)/,'sslmode=verify-full')});
    let info;await until(async()=>{try{info=await(await fetch('http://127.0.0.1:9379/json/version')).json();return true;}catch{return false;}},'Chrome');
    socket=new WebSocket(info.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    socket.onmessage=async event=>{
      const data=JSON.parse(event.data);
      if(data.id){const task=pending.get(data.id);pending.delete(data.id);data.error?task?.reject(Error(data.error.message)):task?.resolve(data.result);return;}
      if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails.exception?.description||data.params.exceptionDetails.text);
      if(data.method==='Fetch.requestPaused'){
        const request=data.params.request,b=request.postData?JSON.parse(request.postData):{};
        if(failSend&&b.action==='send')await cdp('Fetch.fulfillRequest',{requestId:data.params.requestId,responseCode:503,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify({error:'تعذر اتصال الاختبار'})).toString('base64')},data.sessionId);
        else await cdp('Fetch.continueRequest',{requestId:data.params.requestId},data.sessionId);
      }
    };
    const student=await newTab();await gate(student,'توتي');
    const status=await evaluate(student, `fetch('/api/messages?summary=1').then(r=>r.json())`);
    assert.equal(status.emailConfigured,false,'Browser tests must never send real email');
    await byLabel(student,'ابعتِي رسالة لطارق');
    await until(()=>evaluate(student,`!!document.querySelector('[aria-label="رسالتك لطارق"]:not(:disabled)')`),'composer');
    const text='يا طارق دي رسالة اختبار من الموقع '+marker;
    await input(student,'[aria-label="رسالتك لطارق"]',text);
    await evaluate(student,`(()=>{const b=document.querySelector('[aria-label="إرسال الرسالة المباشرة"]');b.click();b.click()})()`);
    await until(()=>evaluate(student,`document.querySelector('.direct-message-list')?.textContent.includes(${JSON.stringify(text)})`),'stored message');
    await until(()=>evaluate(student,`!document.querySelector('[aria-label="رسالتك لطارق"]').disabled`),'send completed');
    assert.equal((await pool.query('SELECT count(*)::int AS count FROM direct_messages WHERE body=$1',[text])).rows[0].count,1);
    assert.ok(await evaluate(student,`document.querySelector('.direct-message-panel').textContent.includes('تنبيه الإيميل لم يكتمل')`));
    const owner=await newTab();await gate(owner,'1617');
    await until(()=>evaluate(owner,`!!document.querySelector('[aria-label="افتح رسائل شيرين"]')`),'owner inbox');
    await byLabel(owner,'افتح رسائل شيرين');
    await until(()=>evaluate(owner,`document.querySelector('.direct-message-list')?.textContent.includes(${JSON.stringify(text)})`),'owner receives message');
    await until(async()=>Boolean((await pool.query('SELECT read_at FROM direct_messages WHERE body=$1',[text])).rows[0]?.read_at),'read acknowledgment');
    const reply='وصلت رسالتك يا شيري '+marker;
    await input(owner,'[aria-label="ردك على شيرين"]',reply);await byLabel(owner,'إرسال الرسالة المباشرة');
    await until(()=>evaluate(owner,`document.querySelector('.direct-message-list')?.textContent.includes(${JSON.stringify(reply)})`),'reply saved');
    await evaluate(student,`window.dispatchEvent(new Event('focus'))`);
    await until(()=>evaluate(student,`document.querySelector('.direct-message-list')?.textContent.includes(${JSON.stringify(reply)})`),'student receives reply');
    await screenshot(student,'messages-student-mobile.png');
    await byLabel(student,'إغلاق الرسائل');
    await byLabel(student,'فتح قائمة الأدوات');await click(student,'تايمر التركيز');
    await byLabel(student,'ابعتِي رسالة لطارق');
    assert.ok(await evaluate(student,`!!document.querySelector('[aria-label="رسائلك مع طارق"]')`),'Available above another dialog');
    const offline='رسالة محفوظة بعد قطع الاتصال '+marker;
    await input(student,'[aria-label="رسالتك لطارق"]',offline);
    await cdp('Fetch.enable',{patterns:[{urlPattern:'*api/messages*',requestStage:'Request'}]},student);failSend=true;
    await byLabel(student,'إرسال الرسالة المباشرة');
    await until(()=>evaluate(student,`document.querySelector('.direct-message-panel').textContent.includes('تعذر اتصال الاختبار')`),'offline feedback');
    await cdp('Page.reload',{},student);
    await until(()=>evaluate(student,`!!document.querySelector('[aria-label="ابعتِي رسالة لطارق"]')`),'reload');
    await byLabel(student,'ابعتِي رسالة لطارق');
    await until(()=>evaluate(student,`document.querySelector('[aria-label="رسالتك لطارق"]')?.value===${JSON.stringify(offline)}`),'draft survived reload');
    failSend=false;await cdp('Fetch.disable',{},student);await byLabel(student,'إرسال الرسالة المباشرة');
    await until(()=>evaluate(student,`document.querySelector('.direct-message-list')?.textContent.includes(${JSON.stringify(offline)})`),'retry stored');
    assert.equal((await pool.query('SELECT count(*)::int AS count FROM direct_messages WHERE body=$1',[offline])).rows[0].count,1);
    await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:440,deviceScaleFactor:1,mobile:true},student);await delay(250);
    const fit=await evaluate(student,`(()=>{const p=document.querySelector('.direct-message-panel').getBoundingClientRect(),s=document.querySelector('[aria-label="إرسال الرسالة المباشرة"]').getBoundingClientRect();return {horizontal:document.documentElement.scrollWidth<=innerWidth,panel:p.bottom<=innerHeight+1,send:s.bottom<=innerHeight+1}})()`);
    assert.deepEqual(fit,{horizontal:true,panel:true,send:true});
    await screenshot(student,'messages-keyboard-mobile.png');
    await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false},owner);
    await evaluate(owner,`document.documentElement.classList.add('dark');document.documentElement.dataset.theme='dark';document.querySelectorAll('canvas').forEach(e=>e.style.display='none')`);
    await screenshot(owner,'messages-owner-desktop-dark.png');
    await cdp('Page.navigate',{url:'http://127.0.0.1:4182/?messages=open'},owner);
    await until(()=>evaluate(owner,`!!document.querySelector('[aria-label="رسائلك مع شيرين"]')`),'email deep link');
    assert.deepEqual(errors,[]);
    console.log('PASS: separate student/owner sessions send and reply, double-click deduplication, read receipts, persisted offline draft, access above another dialog, mobile keyboard layout, dark desktop and email deep link. No real email sent.');
  }catch(error){console.error(error);for(const [i,tab]of tabs.entries()){console.error(await evaluate(tab,'document.body.innerText.slice(-1800)').catch(()=>''));await screenshot(tab,`messages-failure-${i}.png`).catch(()=>{});}process.exitCode=1;}
  finally{if(pool){await pool.query('DELETE FROM direct_messages WHERE body LIKE $1',['%'+marker+'%']);await pool.end();}socket?.close();chrome.kill();for(const task of pending.values())task.resolve({});}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
