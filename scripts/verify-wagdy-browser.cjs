// Local-only UI regression; block APIs to prevent notifications and AI calls.
const {spawn} = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const {setTimeout: delay} = require('node:timers/promises');
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','4178','--strictPort'], {windowsHide:true,stdio:['ignore','pipe','pipe']});
let serverLog='';
vite.stdout.on('data',chunk=>{serverLog+=chunk;});
vite.stderr.on('data',chunk=>{serverLog+=chunk;});
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=9357',`--user-data-dir=${path.resolve('tmp/wagdy-browser-profile')}`,'about:blank'
], {windowsHide:true,stdio:'ignore'});
let ws, serial=0;
const pending=new Map(), errors=[], reports=[];
async function until(fn,label){for(let i=0;i<120;i++){if(await fn())return;await delay(100);}throw Error('Timeout: '+label);}
function cdp(method,params={}){return new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'));},15000);pending.set(id,{resolve:x=>{clearTimeout(timer);resolve(x);},reject});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function click(text,scope='document',exact=false){assert.ok(await evaluate(`(()=>{const root=${scope};const b=[...root.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width && !e.disabled && ${exact?'e.textContent.trim()===':'e.textContent.includes('}${JSON.stringify(text)}${exact?'':')'});b?.click();return !!b;})()`),'Missing button: '+text);await delay(120);}
async function close(){await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');const b=[...d.querySelectorAll('button')].find(b=>(b.title||'').startsWith('إغلاق'));if(!b)throw Error('Close missing');b.click();})()`);await delay(100);}
async function audit(label){await delay(250);const r=await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');return {overflow:document.documentElement.scrollWidth>innerWidth+1,modalOverflow:d?d.scrollWidth>d.clientWidth+1:false,sections:document.querySelectorAll('article[aria-label^="المحور"]').length};})()`);assert.ok(!r.overflow&&!r.modalOverflow,label+': horizontal overflow');reports.push({label,...r});}
async function screenshot(name){const r=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.resolve('tmp',name+'.png'),Buffer.from(r.data,'base64'));}
(async()=>{
  vite.on('error',e=>errors.push(e.message));
  await until(async()=>{try{return(await fetch('http://127.0.0.1:4178/',{signal:AbortSignal.timeout(600)})).ok;}catch{return false;}},'local Vite server');
  chrome.on('error',e=>errors.push(e.message));
  let target;
  await until(async()=>{try{target=await(await fetch('http://127.0.0.1:9357/json/new?about:blank',{method:'PUT',signal:AbortSignal.timeout(600)})).json();return true;}catch{return false;}},'Chrome');
  ws=new WebSocket(target.webSocketDebuggerUrl);
  ws.addEventListener('message',event=>{const d=JSON.parse(event.data);if(d.id){const p=pending.get(d.id);pending.delete(d.id);d.error?p?.reject(Error(JSON.stringify(d.error))):p?.resolve(d.result);}else if(d.method==='Runtime.exceptionThrown')errors.push(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text);});
  await new Promise(r=>ws.addEventListener('open',r,{once:true}));
  await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
  await cdp('Network.setBlockedURLs',{urls:['*/api/*','https://api.telegram.org/*','https://generativelanguage.googleapis.com/*','https://drive.google.com/*','https://docs.google.com/*']});
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('shery_welcome_letter_seen','true');sessionStorage.setItem('shery_study_gate_unlocked','true');`});
  await cdp('Page.navigate',{url:'http://127.0.0.1:4178/'});
  await until(()=>evaluate(`!!document.querySelector('article')`),'home');
  await evaluate(`(()=>{const a=[...document.querySelectorAll('article')].find(a=>a.querySelector('h3')?.textContent.includes('وجدي'));if(!a)throw Error('Wagdy missing');a.querySelector('button').click();})()`);
  await until(()=>evaluate(`!!document.querySelector('[aria-label="خطة مذاكرة دكتور وجدي"]')`),'roadmap');
  for(const theme of ['light','dark']){
    if(await evaluate(`document.documentElement.dataset.theme`)!==theme){await evaluate(`document.querySelector('[aria-label="تبديل الوضع الليلي والنهاري"]').click()`);await delay(120);}
    assert.equal(await evaluate(`document.documentElement.dataset.theme`),theme);
    for(const width of [375,1440]){
      await cdp('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
      await click('الملف 1','document.querySelector(\'[aria-label="خطة مذاكرة دكتور وجدي"]\')');
      assert.equal(await evaluate(`document.querySelectorAll('[aria-label="فهرس محاور الملف"] a').length`),10);
      assert.equal(await evaluate(`document.querySelectorAll('article[aria-label^="المحور"] [lang="en"][dir="ltr"]').length`),10);
      assert.equal(await evaluate(`document.querySelectorAll('[aria-label="خطة مذاكرة الملف المختار"] [data-study-session]').length`),4);
      assert.ok(await evaluate(`document.querySelector('[aria-label="خطة مذاكرة الملف المختار"]').textContent.includes('40/50')`));
      await audit(theme+' study '+width);
      await screenshot('wagdy-'+theme+'-'+width);
    }
  }
  for(let i=1;i<=5;i++){
    await cdp('Emulation.setDeviceMetricsOverride',{width:i%2?375:1440,height:1000,deviceScaleFactor:1,mobile:false});
    await click('الملف '+i,'document.querySelector(\'[aria-label="خطة مذاكرة دكتور وجدي"]\')');
    assert.equal(await evaluate(`document.querySelector('[aria-current="step"]').textContent.includes('الملف ${i}')`),true);
    assert.equal(await evaluate(`document.querySelectorAll('[data-study-session]').length`),i===5?5:4);
    const sessionTarget=await evaluate(`(()=>{const a=document.querySelector('[data-study-session] a');a.click();return a.hash;})()`);
    assert.equal(await evaluate(`location.hash`),sessionTarget,'Plan stage should navigate to its first section');
    if(i===1){
      await click('بصي على PDF الأصلي الأول');
      assert.ok(await evaluate(`[...document.querySelectorAll('[aria-label="أقسام الملف"] button')].some(b=>b.textContent.includes('عرض الملف')&&b.getAttribute('aria-pressed')==='true')`));
      await click('مذاكرة الملف والكروت');
      await click('ابدئي تدريب MCQ للملف');
      await click('10 أسئلة','document.querySelector(\'[role="dialog"]\')');
      await click('ابدأي الاختبار','document.querySelector(\'[role="dialog"]\')');
      await until(()=>evaluate(`document.querySelector('[role="dialog"]').textContent.includes('سؤال 1 من 10')`),'plan practice');
      await close();
      await click('افتحي مقالي الملف','document.querySelector(\'[data-study-session]\')');
      await click('ابدأي الاختبار','document.querySelector(\'[role="dialog"]\')');
      await until(()=>evaluate(`!!document.querySelector('[aria-label="الامتحان المقالي والرسومات الكيميائية"]')`),'plan essay');
      await close();
    }
    await click('قاعة الامتحانات 📝');
    await click('دخول قاعة MCQ');
    await until(()=>evaluate(`!!document.querySelector('[role="dialog"]')`),'exam config');
    // File scope is selected initially even though the doctor also offers all files.
    await click('ابدأي الاختبار','document.querySelector(\'[role="dialog"]\')');
    await until(()=>evaluate(`document.querySelector('[role="dialog"]').textContent.includes('سؤال 1 من 50')`),'MCQ run');
    await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');const b=[...d.querySelectorAll('button')].find(b=>/^[ABCD]$/.test(b.querySelector('span')?.textContent.trim()||''));if(!b)throw Error('Option missing');b.click();})()`);
    await until(()=>evaluate(`document.querySelector('[role="dialog"]').textContent.includes('التفسير العلمي:')`),'feedback');
    await audit('MCQ file '+i); await close();
    await click('دخول قاعة المقالي');
    await click('ابدأي الاختبار','document.querySelector(\'[role="dialog"]\')');
    await until(()=>evaluate(`!!document.querySelector('[aria-label="الامتحان المقالي والرسومات الكيميائية"]')`),'essay run');
    assert.equal(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('نموذج الإجابة التدريبي —')`),false,'Model answer should start hidden');
    await click('عرض نموذج الإجابة','document.querySelector(\'[role="dialog"]\')');
    assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('نموذج الإجابة التدريبي — د/ وجدي')`));
    assert.equal(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('هاني')`),false);
    assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('English:')`));
    assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('المصدر:')`));
    await audit('essay file '+i);
    if(i===5){await screenshot('wagdy-essay-mobile');await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});await audit('essay desktop');await screenshot('wagdy-essay-desktop');}
    await close();
  }
  await click('الملف 1','document.querySelector(\'[aria-label="خطة مذاكرة دكتور وجدي"]\')');
  assert.ok(await evaluate(`document.querySelector('[aria-label="خطة مذاكرة دكتور وجدي"] button').getAttribute('aria-current')==='step'`));
  await click('الملف التالي');
  assert.ok(await evaluate(`document.querySelector('[aria-current="step"]').textContent.includes('الملف 2')`));
  await click('الملف السابق');
  assert.ok(await evaluate(`document.querySelector('[aria-current="step"]').textContent.includes('الملف 1')`));
  assert.deepEqual(errors,[]);
  await fs.writeFile('tmp/wagdy-browser-audit.json',JSON.stringify({reports,errors},null,2));
  console.log('PASS: 5 separate MCQ/essay scopes, hidden bilingual source-linked model answers, roadmap navigation, light/dark 375/1440px layouts; no external actions.');
})().catch(async e=>{console.error(e);if(serverLog)console.error(serverLog);try{await screenshot('wagdy-browser-failure');}catch{}process.exitCode=1;}).finally(()=>{ws?.close();chrome.kill();vite.kill();});
