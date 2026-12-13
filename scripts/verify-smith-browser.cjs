// Local browser verification. No API, mail, AI, or notification calls.
const {spawn}=require('node:child_process');
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const root=path.resolve('dist'),port=4193,debugPort=9373;
const server=http.createServer(async(req,res)=>{
 try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);let file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403).end();return;}if(pathname==='/'||!path.extname(file))file=path.join(root,'index.html');const bytes=await fs.readFile(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.pdf':'application/pdf','.json':'application/json'})[path.extname(file)]||'application/octet-stream');res.end(bytes);}catch{res.writeHead(404).end();}
});
let chrome,ws,serial=0;const pending=new Map(),errors=[],reports=[];
async function until(fn,label){for(let n=0;n<160;n++){if(await fn())return;await delay(100);}throw Error('Timeout: '+label);}
function cdp(method,params={}){return new Promise((resolve,reject)=>{const id=++serial;const timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'));},20000);pending.set(id,{resolve:r=>{clearTimeout(timer);resolve(r);},reject});ws.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function click(text,scope='document'){assert.ok(await evaluate(`(()=>{const b=[...${scope}.querySelectorAll('button')].find(b=>b.getBoundingClientRect().width&&!b.disabled&&b.textContent.includes(${JSON.stringify(text)}));b?.click();return !!b;})()`),'Missing button '+text);await delay(160);}
async function audit(label){const r=await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');return {overflow:document.documentElement.scrollWidth>innerWidth+1,modalOverflow:d?d.scrollWidth>d.clientWidth+1:false};})()`);assert.ok(!r.overflow&&!r.modalOverflow,label+' overflow');reports.push({label,...r});}
async function screenshot(name){const r=await cdp('Page.captureScreenshot',{format:'png'});await fs.writeFile(path.resolve('tmp',name+'.png'),Buffer.from(r.data,'base64'));}
async function close(){await evaluate(`(()=>{const d=document.querySelector('[role="dialog"]');[...d.querySelectorAll('button')].find(b=>(b.title||'').startsWith('إغلاق')).click();})()`);await delay(180);}
async function loadDoctor(){await cdp('Page.navigate',{url:`http://127.0.0.1:${port}/`});await until(()=>evaluate(`!!document.querySelector('article')`),'home');await evaluate(`(()=>{const a=[...document.querySelectorAll('article')].find(a=>a.querySelector('h3')?.textContent.includes('محمد حسين'));a.querySelector('button').click();})()`);await until(()=>evaluate(`!!document.querySelector('[aria-label="خطة مذاكرة د/ محمد حسين"]')`),'doctor');}
async function images(label){await until(()=>evaluate(`(()=>{const a=[...document.querySelectorAll('[aria-label="السؤال الأصلي المصور"] img')];return a.length&&a.every(i=>i.complete&&i.naturalWidth>0);})()`),label);}
(async()=>{
 await new Promise(r=>server.listen(port,'127.0.0.1',r));
 chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',`--remote-debugging-port=${debugPort}`,`--user-data-dir=${path.resolve('tmp','smith-test-profile-'+Date.now())}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
 chrome.on('error',e=>errors.push(e.message));let target;
 await until(async()=>{try{target=await(await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`,{method:'PUT',signal:AbortSignal.timeout(800)})).json();return true;}catch{return false;}},'Chrome');
 ws=new WebSocket(target.webSocketDebuggerUrl);ws.addEventListener('message',event=>{const m=JSON.parse(event.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p?.reject(Error(JSON.stringify(m.error))):p?.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);});await new Promise(r=>ws.addEventListener('open',r,{once:true}));
 await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Network.enable');await cdp('Network.setBlockedURLs',{urls:['*/api/*','https://api.telegram.org/*','https://generativelanguage.googleapis.com/*','https://drive.google.com/*','https://docs.google.com/*']});
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('shery_welcome_letter_seen','true');sessionStorage.setItem('shery_study_gate_unlocked','true');`});
 await cdp('Emulation.setDeviceMetricsOverride',{width:375,height:1000,deviceScaleFactor:1,mobile:false});
 await loadDoctor();await click('الملف 3',`document.querySelector('[aria-label="خطة مذاكرة د/ محمد حسين"]')`);
 assert.equal(await evaluate(`document.querySelectorAll('[aria-label="فصول أسئلة Smith"] button').length`),30);await audit('mobile chapter index');
 await click('5. Stereochemistry',`document.querySelector('[aria-label="فصول أسئلة Smith"]')`);
 assert.equal(await evaluate(`document.querySelector('#exam-chapter').value`),'5');assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('كل الأسئلة المتاحة (71)')`));
 await click('5 أسئلة',`document.querySelector('[role="dialog"]')`);await click('ابدأي الاختبار',`document.querySelector('[role="dialog"]')`);await images('question artwork');
 assert.equal(await evaluate(`!!document.querySelector('[aria-label="الحل الأصلي المصور"]')`),false);
 assert.equal(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('تصحيح الإجابة بالذكاء الاصطناعي')`),false);
 await click('تكبير الصورة داخل السؤال',`document.querySelector('[aria-label="السؤال الأصلي المصور"]')`);await audit('mobile artwork zoom');await click('تصغير الصورة',`document.querySelector('[aria-label="السؤال الأصلي المصور"]')`);
 await click('عرض نموذج الإجابة',`document.querySelector('[role="dialog"]')`);await until(()=>evaluate(`!!document.querySelector('[aria-label="الحل الأصلي المصور"] img')?.naturalWidth`),'answer artwork');await audit('mobile source answer');await screenshot('smith-mobile-answer');
 await click('السؤال التالي',`document.querySelector('[role="dialog"]')`);assert.equal(await evaluate(`!!document.querySelector('[aria-label="الحل الأصلي المصور"]')`),false);
 await click('كتابة نصية',`document.querySelector('[role="dialog"]')`);
 await evaluate(`(()=>{const el=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,'Smith saved draft 5.2');el.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[role="dialog"] input[type="checkbox"]').click();})()`);await delay(250);
 await cdp('Page.reload');await until(()=>evaluate(`!!document.querySelector('[aria-label="الامتحان المقالي والرسومات الكيميائية"]')`),'restore exam');
 assert.equal(await evaluate(`document.querySelector('textarea').value`),'Smith saved draft 5.2');assert.ok(await evaluate(`document.querySelector('[role="dialog"] input[type="checkbox"]').checked`));assert.equal(await evaluate(`JSON.parse(localStorage.getItem('shery_active_exam_session_v1')).selectedChapterScope`),'5');
 await close();await click('مذاكرة الملف والكروت');await click('30. Synthetic Polymers',`document.querySelector('[aria-label="فصول أسئلة Smith"]')`);assert.ok(await evaluate(`document.querySelector('[role="dialog"]').textContent.includes('كل الأسئلة المتاحة (58)')`));await close();
 await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await click('قاعة الامتحانات 📝');await click('دخول قاعة المقالي');
 await evaluate(`(()=>{const s=document.querySelector('#exam-chapter');s.value='all';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
 await click('كل الأسئلة المتاحة (2189)',`document.querySelector('[role="dialog"]')`);await click('ابدأي الاختبار',`document.querySelector('[role="dialog"]')`);
 const manifest=JSON.parse(await fs.readFile('public/study/smith/manifest.json','utf8')),index=manifest.questions.findIndex(q=>q.key==='11.45');
 await evaluate(`(()=>{const s=document.querySelector('[aria-label="انتقلي إلى سؤال"]');s.value='${index}';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);await images('multi-page question');await click('عرض نموذج الإجابة',`document.querySelector('[role="dialog"]')`);
 const parts=manifest.questions[index].answerImages.length;
 assert.ok(parts>1);assert.equal(await evaluate(`document.querySelectorAll('[aria-label="الحل الأصلي المصور"] img').length`),parts);await audit('desktop multi-page answer');await screenshot('smith-desktop-answer');
 await close();assert.deepEqual(errors,[]);await fs.writeFile('tmp/smith-browser-audit.json',JSON.stringify({reports,errors},null,2));console.log('PASS: 30 chapters; mobile/desktop artwork; hidden/revealed answers; multi-page solution; chapter filtering; saved draft, review status and chapter scope restored; no AI grading or API requests.');
})().catch(async e=>{console.error(e);try{await screenshot('smith-browser-failure');}catch{}process.exitCode=1;}).finally(()=>{ws?.close();chrome?.kill();server.close();});
