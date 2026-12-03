const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=9378', `--user-data-dir=${path.resolve('tmp/rewards-browser-profile')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket, sequence = 0;
const pending = new Map(), errors = [];
function cdp(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => { pending.delete(id); reject(Error('Timeout: ' + method)); }, 20000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function until(check, label) { for (let i = 0; i < 100; i++) { if (await check()) return; await delay(150); } throw Error('Timeout: ' + label); }
async function evaluate(tab, expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, tab);
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function click(tab, label) { await evaluate(tab, `(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width&&e.textContent.includes(${JSON.stringify(label)}));if(!b)throw Error('Button missing');b.click()})()`); }
async function main() {
  try {
    let info;
    await until(async () => { try { info = await (await fetch('http://127.0.0.1:9378/json/version')).json(); return true; } catch { return false; } }, 'Chrome');
    socket = new WebSocket(info.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    socket.onmessage = event => {
      const data = JSON.parse(event.data);
      if (data.id) { const task = pending.get(data.id); pending.delete(data.id); data.error ? task?.reject(Error(data.error.message)) : task?.resolve(data.result); }
      if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.exception?.description || data.params.exceptionDetails.text);
    };
    const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
    const { sessionId: tab } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    await cdp('Page.enable', {}, tab); await cdp('Runtime.enable', {}, tab);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, tab);
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `
      localStorage.clear();sessionStorage.setItem('shery_study_gate_unlocked','true');localStorage.setItem('shery_welcome_letter_seen','true');
      const originalFetch=window.fetch; const docs={progress:{value:{points:75,resetAt:Date.now()},revision:1},rewards:{value:[{id:'rew-1',claimed:true}],revision:1}};
      window.fixtureClaims=[];window.claimRequests=0;window.failClaim=false;window.recordedAuditEvents=[];
      window.fetch=async(url,options={})=>{
        const p=new URL(url,location.origin),b=options.body?JSON.parse(options.body):{},json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'Content-Type':'application/json'}});
        if(!p.pathname.startsWith('/api/'))return originalFetch(url,options);
        if(p.pathname==='/api/session')return json({configured:true,authenticated:true,sessionAuthenticated:true,telemetryConfigured:true,visitor:{id:'fixture',role:'tarek',admin:true}});
        if(p.pathname==='/api/voice-notes')return json({notes:[]});
        if(p.pathname==='/api/audit'){window.recordedAuditEvents.push(...(b.events||[]));return json({success:true,stored:true,accepted:(b.events||[]).map(e=>e.id),events:[],history:{generation:0}});}
        if(p.pathname==='/api/send-email')return json({configured:true,provider:'gmail'});
        if(p.pathname==='/api/study-data')return json({document:docs[p.searchParams.get('key')||b.key]||null});
        if(p.pathname==='/api/rewards'){
          if(!options.body)return json({claims:window.fixtureClaims,emailConfigured:true});
          if(b.action==='claim'){
            window.claimRequests++;await new Promise(r=>setTimeout(r,300));
            if(window.failClaim)return json({error:'فشل اتصال تجريبي'},503);
            const claim={id:b.id,title:'رسالة حب مخصوص ليكي',cost:50,pointsAfter:25,kind:'points',claimedAt:new Date().toISOString(),activities:[{label:'إتقان كارت مراجعة',points:50,context:{title:'كارت كيمياء'}}],emailStatus:'sent'};
            window.fixtureClaims=[claim];docs.progress={value:{points:25,resetAt:Date.now()},revision:2};docs.rewards={value:[{id:'rew-1',claimed:true},{id:'rew-6',claimed:true}],revision:2};return json({claim,documents:docs});
          }
          return json({documents:docs});
        }
        return json({});
      };` }, tab);
    await cdp('Page.navigate', { url: 'http://127.0.0.1:4181/' }, tab);
    try { await until(() => evaluate(tab, `!!document.querySelector('button[title="متجر مكافآت طارق"]')`), 'home'); }
    catch (error) { console.error(await evaluate(tab, '({url:location.href,text:document.body.innerText.slice(0,1500)})'), errors); throw error; }
    await until(() => evaluate(tab, `document.querySelector('button[title="متجر مكافآت طارق"]').textContent.includes('75')`), 'points');
    await until(() => evaluate(tab, `window.recordedAuditEvents.some(e=>e.type==='session_start')`), 'returning session tracking');
    await evaluate(tab, `(()=>{
      const host=document.createElement('section');host.id='activity-fixture';host.dataset.auditSection='قسم الاختبار';
      host.innerHTML='<button>زر اختبار النشاط</button><div role="button" aria-label="بطاقة اختبار النشاط">بطاقة</div><select aria-label="اختيار تجريبي"><option>اختيار أول</option><option>اختيار ثاني</option></select><input type="checkbox"><input type="password" value="PRIVATE-FIXTURE-PASSWORD"><details><summary>تفاصيل الاختبار</summary>محتوى تجريبي</details>';
      document.body.append(host);host.querySelector('button').click();host.querySelector('[role=button]').click();
      const select=host.querySelector('select');select.value='اختيار ثاني';select.dispatchEvent(new Event('change',{bubbles:true}));
      host.querySelector('input[type=checkbox]').click();host.querySelector('input[type=password]').dispatchEvent(new Event('change',{bubbles:true}));
      host.querySelector('details').open=true;
    })()`);
    await delay(100);
    await evaluate(tab, `import('/src/services/auditService.js').then(m=>m.flushAuditQueue({force:true}))`);
    const activity = await evaluate(tab, 'window.recordedAuditEvents');
    assert.ok(activity.some(e=>e.details.label==='زر اختبار النشاط'));
    assert.ok(activity.some(e=>e.details.label==='بطاقة اختبار النشاط'));
    assert.ok(activity.some(e=>e.details.action==='selection_changed'&&e.details.selected==='اختيار ثاني'));
    assert.ok(activity.some(e=>e.details.action==='option_changed'));
    assert.ok(activity.some(e=>e.details.action==='details_toggled'&&e.details.open));
    assert.ok(activity.some(e=>e.details.section==='قسم الاختبار'));
    assert.ok(!JSON.stringify(activity).includes('PRIVATE-FIXTURE-PASSWORD'));
    await evaluate(tab, `document.querySelector('#activity-fixture').remove()`);
    assert.equal(await evaluate(tab, `document.body.textContent.includes('الدكتور المكتمل 100% حالياً')`), false);
    await evaluate(tab, `document.querySelector('button[title="متجر مكافآت طارق"]').click()`);
    await until(() => evaluate(tab, `!!document.querySelector('[aria-label="متجر المكافآت"]')`), 'store');
    assert.equal(await evaluate(tab, `document.querySelectorAll('[aria-label="متجر المكافآت"] h4').length`), 12);
    assert.ok(await evaluate(tab, `document.body.textContent.includes('استلمتيها')`), 'Legacy claim preserved');
    await evaluate(tab, `window.failClaim=true`); await click(tab, 'استلام المكافأة');
    await until(() => evaluate(tab, `document.body.textContent.includes('فشل اتصال تجريبي')`), 'failure');
    assert.ok(await evaluate(tab, `document.querySelector('button[title="متجر مكافآت طارق"]').textContent.includes('75')`));
    await evaluate(tab, `window.failClaim=false;window.claimRequests=0;const b=[...document.querySelectorAll('button')].find(e=>e.textContent.includes('استلام المكافأة'));b.click();b.click()`);
    await until(() => evaluate(tab, `document.body.textContent.includes('اتسجل استلام رسالة حب')`), 'confirmed claim');
    assert.equal(await evaluate(tab, 'window.claimRequests'), 1);
    assert.ok(await evaluate(tab, `document.querySelector('button[title="متجر مكافآت طارق"]').textContent.includes('25')`));
    await until(() => evaluate(tab, `!!document.querySelector('[aria-label="سجل استلام المكافآت"] article')`), 'history');
    await evaluate(tab, `document.querySelector('[aria-label="سجل استلام المكافآت"] details').open=true;document.querySelector('[aria-label="متجر المكافآت"]').scrollTop=9999`);
    assert.equal(await evaluate(tab, 'document.documentElement.scrollWidth>innerWidth'), false);
    await fs.writeFile(path.resolve('tmp/rewards-mobile.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, tab)).data, 'base64'));
    await evaluate(tab, `document.querySelector('[aria-label="متجر المكافآت"] [aria-label="إغلاق النافذة"]').click();document.querySelector('[aria-label="فتح قائمة الأدوات"]')?.click()`);
    await click(tab, 'لوحة التحكم');
    await until(() => evaluate(tab, `document.body.textContent.includes('الهدايا والمكافآت المستلمة')`), 'admin');
    await evaluate(tab, `document.querySelectorAll('canvas').forEach(e=>e.style.display='none')`);
    await fs.writeFile(path.resolve('tmp/admin-overview-mobile.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, tab)).data, 'base64'));
    assert.ok(await evaluate(tab, `!!document.querySelector('[aria-label="اختر قسم لوحة التحكم"]')`));
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }, tab);
    await delay(300);
    await fs.writeFile(path.resolve('tmp/admin-overview-desktop.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, tab)).data, 'base64'));
    assert.ok(await evaluate(tab, `document.querySelector('.admin-desktop-nav').getBoundingClientRect().width>0`));
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, tab);
    for (const id of ['pdf','json-questions','manual-question','summary','voice-notes','ai-settings','activity','emails','overview']) {
      await evaluate(tab, `(()=>{const s=document.querySelector('[aria-label="اختر قسم لوحة التحكم"]');s.value=${JSON.stringify(id)};s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await delay(150);
      assert.equal(await evaluate(tab, `document.querySelector('.admin-content').scrollWidth>document.querySelector('.admin-content').clientWidth`), false, 'No horizontal overflow in '+id);
    }
    await click(tab, 'الهدايا والمكافآت المستلمة');
    await until(() => evaluate(tab, `document.body.textContent.includes('الهدايا والمكافآت المستلمة وأسباب استحقاقها')`), 'admin history');
    await until(() => evaluate(tab, `!!document.querySelector('[aria-label="سجل استلام المكافآت"] article')`), 'admin receipt');
    await evaluate(tab, `document.querySelector('[aria-label="سجل استلام المكافآت"] details').open=true`);
    assert.ok(await evaluate(tab, `document.querySelector('[aria-label="سجل استلام المكافآت"]').textContent.includes('كارت كيمياء')`));
    await fs.writeFile(path.resolve('tmp/rewards-admin-mobile.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, tab)).data, 'base64'));
    await evaluate(tab, `document.documentElement.classList.add('dark');document.documentElement.dataset.theme='dark'`);
    await fs.writeFile(path.resolve('tmp/admin-dark-mobile.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' }, tab)).data, 'base64'));
    assert.deepEqual(errors, []);
    console.log('PASS: mobile catalog, old claims, failed claim, confirmed receipt, double-click guard, updated points and history. API fixtures only; no real email sent.');
  } finally { socket?.close(); chrome.kill(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
