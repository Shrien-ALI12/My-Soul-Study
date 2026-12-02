// Local browser regression. Uses a separate profile and never calls an AI API.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9349', `--user-data-dir=${path.resolve('tmp/notification-browser-profile')}`, 'about:blank'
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

const apiCalls=[], events=[];
let rejectEmail=false;
async function intercept(params) {
 const url=new URL(params.request.url);
 const body=params.request.postData ? JSON.parse(params.request.postData) : {};
 apiCalls.push({path:url.pathname,method:params.request.method,body});
 let response,code=200;
 if(url.pathname==='/api/telegram') {
  if(params.request.method==='GET')response={configured:true,authenticated:true};
  else if(body.action==='authorize')response={success:true,adminAuthenticated:!!body.requireAdmin,sessionAuthenticated:true,telemetryConfigured:true,visitor:{id:'mock-visitor',role:'shery'},location:{ip:'192.0.2.1',country:'Test'}};
  else {events.push(...(body.events||[]));response={success:true,accepted:(body.events||[]).map(e=>e.id),messageId:123};}
 } else if(url.pathname==='/api/send-email') {
  if(params.request.method==='GET')response={configured:true,targetEmail:'shery@mock.test',tarekEmail:''};
  else if(rejectEmail){code=503;response={error:'Mock email provider unavailable'};}
  else response={success:true,messageId:'mock-email',provider:'resend',recipients:['shery@mock.test']};
 } else {code=404;response={error:'Unexpected API'};}
 await cdp('Fetch.fulfillRequest',{requestId:params.requestId,responseCode:code,responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(JSON.stringify(response)).toString('base64')});
}
(async()=>{
 browser.on('error',e=>errors.push(e.message));
 let target;
 await until(async()=>{try{target=await(await fetch('http://127.0.0.1:9349/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(500)})).json();return true;}catch{return false;}},'browser');
 ws=new WebSocket(target.webSocketDebuggerUrl);
 ws.addEventListener('message',event=>{const d=JSON.parse(event.data);if(d.id){const p=pending.get(d.id);pending.delete(d.id);d.error?p?.reject(Error(JSON.stringify(d.error))):p?.resolve(d.result);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);else if(d.method==='Page.javascriptDialogOpening')void cdp('Page.handleJavaScriptDialog',{accept:true});else if(d.method==='Fetch.requestPaused')void intercept(d.params).catch(e=>errors.push(e.message));});
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');await cdp('Network.setBypassServiceWorker',{bypass:true});
 await cdp('Network.setBlockedURLs',{urls:['https://api.telegram.org/*','https://api.resend.com/*','https://generativelanguage.googleapis.com/*','https://drive.google.com/*','https://docs.google.com/*']});
 await cdp('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:4175/api/*',requestStage:'Request'}]});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`if(window === window.top){localStorage.clear();sessionStorage.clear();localStorage.setItem('shery_welcome_letter_seen','true');}`});
 await cdp('Page.navigate',{url:'http://127.0.0.1:4175/'});
 await until(()=>evaluate(`!!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'gate');
 await setValue('input[placeholder^="اكتبي اسم"]','توتي');await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);
 await until(()=>evaluate(`!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'authorized gate');
 assert.ok(apiCalls.some(r=>r.path==='/api/telegram'&&r.body.action==='authorize'));
 await evaluate(`(()=>{const a=[...document.querySelectorAll('article')].find(a=>a.querySelector('h3')?.textContent.includes('هاني'));a.querySelector('button').click();})()`);await delay(150);
 await click('مذاكرة الملف');
 await evaluate(`document.querySelector('.chat-trigger').click()`);await delay(100);
 await setValue('[aria-label="رسالتك لطارق"]','اختبار مراجعة محلي: لخصلي الملف');await evaluate(`document.querySelector('[aria-label="إرسال الرسالة"]').click()`);
 await until(()=>evaluate(`JSON.parse(localStorage.getItem('shery_study_chat_log') || '[]').length > 0`),'chat reply');
 await close();

 await click('علمي عليها لما تحفظيها');
 await click('قاعة امتحانات');await click('ابدأي الاختبار');
 await evaluate(`document.querySelector('[aria-label="قاعة الامتحانات"] button.w-full.text-right').click()`);await delay(120);
 await click('تسليم الامتحان');await delay(150);await close();
 await menu('تايمر التركيز');await click('ابدأي المذاكرة');await click('إيقاف مؤقت');await close();
 await menu('الكشكول');await click('ملاحظة جديدة');
 await setValue('input[placeholder^="مثال: ميكانيزم"]','ملاحظة اختبار محلي');
 await setValue('textarea[placeholder^="اكتبي الملاحظة"]','نص الملاحظة الكامل للفحص المحلي.');
 await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);await delay(100);await close();
 await menu('لوحة التحكم');await setValue('input[type=password]','mock-admin-test');await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);await delay(150);
 await click('سجل نشاط');await click('إعادة محاولة الإرسال');await delay(1200);await click('إعادة محاولة الإرسال');
 assert.ok(events.some(e=>e.type==='login'));
 assert.ok(events.some(e=>e.type==='session_start'));
 assert.ok(events.some(e=>e.type==='file_view'));
 assert.ok(events.some(e=>e.type==='chat'&&e.details.phase==='question'));
 assert.ok(events.some(e=>e.type==='chat'&&e.details.phase==='response'));
 assert.ok(events.some(e=>e.type==='action'));
 assert.ok(events.some(e=>e.type==='exam_answer'));
 assert.ok(events.some(e=>e.type==='exam_completed'));
 assert.ok(events.some(e=>e.type==='note'));
 assert.ok(events.some(e=>e.type==='points'));
 assert.ok(events.some(e=>e.details.action==='timer_started'&&e.details.mode==='focus'));
 assert.ok(events.some(e=>e.details.action==='timer_paused'&&e.details.remainingSeconds>0));
 assert.ok(!JSON.stringify(events).includes('mock-admin-test'));
 await click('إرسال رسائل الإيميل');await delay(100);
 await setValue('[aria-label="مود رسالة الإيميل"]','حب ورومانسية');await setValue('[aria-label="وقت رسالة الإيميل"]','الصباح');await click('صباح الخير');
 const draft=await evaluate(`document.querySelector('[role=dialog] textarea').value`);assert.ok(draft.includes('صباح'));
 await click('معاينة شكل الإيميل');assert.ok(await evaluate(`!!document.querySelector('iframe[title="معاينة الإيميل"]')`));
 await click('إرسال لبريد شيرين');await delay(120);
 const sent=apiCalls.find(r=>r.path==='/api/send-email'&&r.method==='POST'&&r.body.type==='custom_tarek_message');assert.ok(sent.body.text.includes('صباح'));
 assert.ok(!('resendApiKey' in sent.body));
 rejectEmail=true;await click('إرسال لبريد شيرين');await delay(150);assert.ok((await evaluate(`document.body.innerText`)).includes('Mock email provider unavailable'));
 for(const width of [320,375,768,1440]){await viewport(width);assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+2`));}
 await viewport(375,812);await screenshot('notification-email-mobile');
 assert.ok(apiCalls.every(call=>['/api/telegram','/api/send-email'].includes(call.path)));
 assert.equal(errors.length,0,errors.join('\n'));
 console.log(JSON.stringify({pass:true,apiCalls:apiCalls.length,activityTypes:[...new Set(events.map(e=>e.type))],checks:['authorized gate','full question and answer reporting','file and click reporting','no password in events','Telegram-only activity','email mode/time templates','email preview','email acknowledgement and failure','mobile and desktop overflow'],externalMessagesSent:0},null,2));
})().catch(async error=>{console.error(error);console.error(apiCalls.map(r=>({path:r.path,method:r.method,action:r.body.action})));process.exitCode=1;if(ws?.readyState===1){console.error(await evaluate(`document.body.innerText.slice(-2200)`));await screenshot('notification-test-failure');}}).finally(async()=>{if(ws?.readyState===1){try{await cdp('Browser.close');}catch{}}browser.kill();ws?.close();});
