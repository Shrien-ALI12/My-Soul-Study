// Local browser regression. Uses a separate profile and never calls an AI API.
const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const browser = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=9352', `--user-data-dir=${path.resolve('tmp/login-browser-profile')}`, 'about:blank'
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


let mode='configured', apiHandler, apiCookie='';
const providerCalls=[];
let rejectProvider=false;
const apiRequests=[];
async function intercept(params) {
 const body=params.request.postData ? JSON.parse(params.request.postData) : {};
 apiRequests.push(body);
 if(mode==='offline')return cdp('Fetch.failRequest',{requestId:params.requestId,errorReason:'InternetDisconnected'});
 let status=200,data,headers={'Content-Type':'application/json'};
 if(mode==='legacy503'){status=503;data={error:'Telegram is not configured'};}
 else if(mode==='html'){headers={'Content-Type':'text/html'};data='<html>Static preview</html>';}
 else{
  const req={method:params.request.method,body,headers:{host:'127.0.0.1:4175',origin:'http://127.0.0.1:4175',cookie:apiCookie,'x-forwarded-for':`case-${apiRequests.length}`},socket:{remoteAddress:'127.0.0.1'}};
  const res={setHeader:(k,v)=>{headers[k]=v;if(k==='Set-Cookie')apiCookie=v.split(';')[0];},status:n=>{status=n;return res;},json:value=>{data=value;return res;}};
  await apiHandler(req,res);
 }
 return cdp('Fetch.fulfillRequest',{requestId:params.requestId,responseCode:status,responseHeaders:Object.entries(headers).map(([name,value])=>({name,value})),body:Buffer.from(typeof data==='string'?data:JSON.stringify(data)).toString('base64')});
}
(async()=>{
 for(const key of ['TELEGRAM_BOT_TOKEN','TELEGRAM_CHAT_ID','STUDY_ADMIN_PIN','STUDY_SESSION_SECRET','STUDY_TAREK_CODE','STUDY_SHERY_CODE'])delete process.env[key];
 apiHandler=(await import('../api/telegram.js')).default;
 const fetchOriginal=fetch;
 global.fetch=async(url,options)=>{
  if(String(url).startsWith('https://api.telegram.org/')){
   providerCalls.push({method:String(url).split('/').at(-1),body:options?.body});
   return {ok:!rejectProvider,status:rejectProvider?502:200,json:async()=>rejectProvider?{ok:false,description:'Mock provider failure'}:{ok:true,result:{message_id:123}}};
  }
  if(String(url).startsWith('http://127.0.0.1:'))return fetchOriginal(url,options);
  throw Error('Unexpected external request blocked');
 };
 let target;
 await until(async()=>{try{target=await(await fetch('http://127.0.0.1:9352/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(500)})).json();return true;}catch{return false;}},'browser');
 ws=new WebSocket(target.webSocketDebuggerUrl);
 ws.addEventListener('message',event=>{const d=JSON.parse(event.data);if(d.id){const p=pending.get(d.id);pending.delete(d.id);d.error?p?.reject(Error(JSON.stringify(d.error))):p?.resolve(d.result);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);else if(d.method==='Fetch.requestPaused')void intercept(d.params).catch(e=>errors.push(e.message));});
 await new Promise(resolve=>ws.addEventListener('open',resolve,{once:true}));
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');await cdp('Network.setBypassServiceWorker',{bypass:true});
 await cdp('Network.setBlockedURLs',{urls:['https://api.telegram.org/*','https://api.resend.com/*','https://generativelanguage.googleapis.com/*','https://drive.google.com/*','https://docs.google.com/*']});
 await cdp('Fetch.enable',{patterns:[{urlPattern:'http://127.0.0.1:4175/api/*',requestStage:'Request'}]});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`if(window === window.top && !location.search.includes('preserve=1')){localStorage.clear();sessionStorage.clear();localStorage.setItem('shery_welcome_letter_seen','true');if(location.hash==='#blocked-storage')Object.defineProperty(window,'sessionStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}});}`});
 const cases=[['configured','توتى',''],['configured','شوشي',''],['legacy503','توتي',''],['html','شوشي',''],['offline','توتي',''],['configured','توتي','#blocked-storage'],['provider-failure','توتي','']];
 let caseIndex=0;
 for(const [current,code,hash] of cases){
  mode=current;apiCookie='';rejectProvider=current==='provider-failure';
  await cdp('Page.navigate',{url:'http://127.0.0.1:4175/?login-case='+(caseIndex++)+hash});
  await until(()=>evaluate(`!!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'gate');
  if(current==='configured' && !hash){
   await setValue('input[placeholder^="اكتبي اسم"]','wrong');await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);await delay(120);
   assert.ok(await evaluate(`!!document.querySelector('[aria-label="بوابة عالم شيري"]')`));
   assert.ok((await evaluate('document.body.innerText')).includes('غير صحيح'));
  }
  await setValue('input[placeholder^="اكتبي اسم"]',code);await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);
  await until(()=>evaluate(`!document.querySelector('[aria-label="بوابة عالم شيري"]')`),current+' study entry');
  await delay(1000);
  assert.ok(await evaluate(`!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'No notification-driven login loop');
  assert.ok(await evaluate(`!!document.querySelector('article')`));
  console.log('PASS login:',current,hash||'normal storage');
 }
 // Restore the provider and retry the same queued login/activity in the browser.
 assert.ok(await evaluate(`JSON.parse(localStorage.getItem('shery_telegram_outbox_v2')||'[]').some(e=>e.type==='login')`));
 rejectProvider=false;
 await evaluate(`window.dispatchEvent(new Event('online'))`);
 await until(()=>evaluate(`JSON.parse(localStorage.getItem('shery_telegram_outbox_v2')||'[]').length===0`),'pending login delivered after provider recovery');
 const sessionsBefore=apiRequests.flatMap(r=>r.events||[]).filter(e=>e.type==='session_start').length;
 await cdp('Page.navigate',{url:'http://127.0.0.1:4175/?preserve=1'});
 await until(()=>evaluate(`!!document.querySelector('article') && !document.querySelector('[aria-label="بوابة عالم شيري"]')`),'return visit without nickname gate');
 await until(async()=>apiRequests.flatMap(r=>r.events||[]).filter(e=>e.type==='session_start').length>sessionsBefore,'return visit notification');
 // An expired cookie cannot silently discard activity; it requests login and retries.
 apiCookie='';
 await evaluate(`document.querySelector('article button').click()`);
 await until(()=>evaluate(`!!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'expired notification session asks for login');
 assert.ok(await evaluate(`JSON.parse(localStorage.getItem('shery_telegram_outbox_v2')||'[]').length>0`));
 await setValue('input[placeholder^="اكتبي اسم"]','توتي');await evaluate(`document.querySelector('[role=dialog] form').requestSubmit()`);
 await until(()=>evaluate(`!document.querySelector('[aria-label="بوابة عالم شيري"]')`),'renewed login');
 await evaluate(`window.dispatchEvent(new Event('online'))`);
 await until(()=>evaluate(`JSON.parse(localStorage.getItem('shery_telegram_outbox_v2')||'[]').length===0`),'retained events after renewed login');
 assert.ok(providerCalls.some(c=>c.method==='sendMessage'));
 assert.equal(errors.length,0,errors.join('\n'));
 await screenshot('login-fixed-mobile');
 console.log(JSON.stringify({pass:true,cases:cases.length,providerFailureRecovery:true,returnVisitTracked:true,expiredSessionRecovery:true,wrongCodesRejected:true,notificationFailureLoginLoops:0,externalMessagesSent:0},null,2));
})().catch(async error=>{console.error(error);process.exitCode=1;if(ws?.readyState===1){console.error(await evaluate(`document.body.innerText.slice(-1400)`));await screenshot('login-test-failure');}}).finally(async()=>{if(ws?.readyState===1){try{await cdp('Browser.close');}catch{}}browser.kill();ws?.close();});
