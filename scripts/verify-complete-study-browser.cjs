// Isolated, local UI check. All APIs and remote lecture/AI requests are blocked.
const {spawn}=require('node:child_process');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const root=path.resolve('dist'),port=4186,debugPort=9366;
const server=http.createServer(async(req,res)=>{
  try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}if(pathname==='/'||!path.extname(file))file=path.join(root,'index.html');const bytes=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(bytes);}catch{res.writeHead(404).end();}
});
const profile=path.resolve('tmp','complete-study-profile-'+Date.now());
let chrome,ws,serial=0;const pending=new Map(),errors=[],reports=[];
async function until(fn,label){for(let n=0;n<150;n++){if(await fn())return;await delay(100);}throw Error('Timeout: '+label);}
function cdp(method,params={}){return new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'));},20000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;}
async function click(text,scope='document'){assert.ok(await evaluate(`(()=>{const b=[...${scope}.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width&&!b.disabled&&b.textContent.includes(${JSON.stringify(text)}));b?.click();return !!b;})()`),'Missing button '+text);await delay(140);}
async function close(){await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');[...d.querySelectorAll('button')].find(b=>(b.title||'').startsWith('إغلاق')).click();})()`);await delay(150);}
async function audit(label){await delay(120);const result=await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');return {overflow:document.documentElement.scrollWidth>innerWidth+1,modalOverflow:d?d.scrollWidth>d.clientWidth+1:false};})()`);assert.ok(!result.overflow&&!result.modalOverflow,label+' overflow');reports.push({label,...result});}
async function screenshot(name){const r=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.resolve('tmp',name+'.png'),Buffer.from(r.data,'base64'));}
(async()=>{
 await new Promise(r=>server.listen(port,'127.0.0.1',r));
 chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--remote-debugging-port=${debugPort}`,`--user-data-dir=${profile}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
 chrome.on('error',error=>errors.push(error.message));let target;
 await until(async()=>{try{target=await(await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`,{method:'PUT',signal:AbortSignal.timeout(800)})).json();return true;}catch{return false;}},'Chrome');
 ws=new WebSocket(target.webSocketDebuggerUrl);ws.addEventListener('message',event=>{const msg=JSON.parse(event.data);if(msg.id){const p=pending.get(msg.id);pending.delete(msg.id);msg.error?p?.reject(Error(JSON.stringify(msg.error))):p?.resolve(msg.result);}else if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails.exception?.description||msg.params.exceptionDetails.text);});await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');
 await cdp('Network.setBlockedURLs',{urls:['*/api/*','https://api.telegram.org/*','https://generativelanguage.googleapis.com/*','https://drive.google.com/*','https://docs.google.com/*']});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('shery_welcome_letter_seen','true');sessionStorage.setItem('shery_study_gate_unlocked','true');`});
 const cases=[['أبو ريا',1,13],['أمل',1,26],['عبد المتعال',1,7],['عبد المتعال',2,10],['عبد المتعال',3,5],['محاسن',1,17],['محمد حسين',2,23],['محمد حسين',1,0]];
 for(const [index,[name,file,sections]]of cases.entries()){
  await cdp('Emulation.setDeviceMetricsOverride',{width:index%4<2?375:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await cdp('Page.navigate',{url:`http://127.0.0.1:${port}/`});await until(()=>evaluate(`!!document.querySelector('article')`),'home');
  await evaluate(`(()=>{const a=[...document.querySelectorAll('article')].find(a=>a.querySelector('h3')?.textContent.includes(${JSON.stringify(name)}));if(!a)throw Error('Doctor missing');a.querySelector('button').click();})()`);
  await until(()=>evaluate(`!!document.querySelector('[aria-label^="خطة مذاكرة د/"]')`),'doctor roadmap');
  const theme=index%2?'dark':'light';
  if(await evaluate('document.documentElement.dataset.theme')!==theme)await evaluate(`document.querySelector('[aria-label="تبديل الوضع الليلي والنهاري"]').click()`);
  await click('الملف '+file,`document.querySelector('[aria-label^="خطة مذاكرة د/"]')`);
  assert.equal(await evaluate(`document.querySelectorAll('article[aria-label^="المحور"]').length`),sections);
  if(sections){
   assert.equal(await evaluate(`document.querySelectorAll('article[aria-label^="المحور"] [lang="en"][dir="ltr"]').length`),sections);
   await evaluate(`document.querySelector('[aria-label="خريطة تغطية المصدر"]').open=true;document.querySelector('[aria-label="المراجعة السابقة المحفوظة"]').open=true;`);
   assert.ok(await evaluate(`document.querySelector('[aria-label="المراجعة السابقة المحفوظة"]').textContent.length>150`));
   const href=await evaluate(`(()=>{const a=document.querySelector('[data-study-session] a');a.click();return a.hash;})()`);assert.equal(await evaluate('location.hash'),href);
   await audit(name+' file '+file+' study');
   if(index===0||index===5)await screenshot('complete-study-reading-'+index);
   await click('ابدئي تدريب MCQ للملف');
  }else{await click('قاعة الامتحانات 📝');await click('دخول قاعة MCQ');}
  await click('10 أسئلة',`document.querySelector('[role="dialog"]')`);await click('ابدأي الاختبار',`document.querySelector('[role="dialog"]')`);
  await until(()=>evaluate(`document.querySelector('[role="dialog"]').textContent.includes('سؤال 1 من 10')`),'MCQ');
  await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');const b=[...d.querySelectorAll('button')].find(b=>/^[ABCD]$/.test(b.querySelector('span')?.textContent.trim()||''));b.click();})()`);
  await until(()=>evaluate(`document.querySelector('[role="dialog"]').textContent.includes('التفسير العلمي:')`),'MCQ explanation');await audit(name+' MCQ');await close();
  if(sections)await click('افتحي مقالي الملف',`document.querySelector('[data-study-session]')`);else await click('دخول قاعة المقالي');
  await click('ابدأي الاختبار',`document.querySelector('[role="dialog"]')`);
  await until(()=>evaluate(`!!document.querySelector('[aria-label="الامتحان المقالي والرسومات الكيميائية"]')`),'essay');
  assert.equal(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('نموذج الإجابة التدريبي —')`),false);
  await click('عرض نموذج الإجابة',`document.querySelector('[role="dialog"]')`);assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('English:')`));
  assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('المصدر:')`));await audit(name+' essay');
  if(index===0||index===6)await screenshot('complete-study-essay-'+index);await close();
 }
 await fs.writeFile('tmp/complete-study-browser-audit.json',JSON.stringify({reports,errors},null,2));assert.deepEqual(errors,[]);console.log('PASS: all 8 source files, bilingual sections, retained reviews, coverage maps, plan links, MCQ and essay flows; mobile/desktop overflow checks; no API or notification calls.');
})().catch(async error=>{console.error(error);try{await screenshot('complete-study-browser-failure');}catch{}process.exitCode=1;}).finally(async()=>{ws?.close();chrome?.kill();server.close();});
