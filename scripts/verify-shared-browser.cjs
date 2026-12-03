const { spawn } = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { setTimeout: delay } = require('node:timers/promises');

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9363', `--user-data-dir=${path.resolve('tmp/shared-browser-profile')}`, 'about:blank'], { windowsHide: true, stdio: 'ignore' });
let socket, sequence = 0, failComplete = false, failDocuments = false, authFailure = null;
const pending = new Map(), errors = [], networkErrors = [], tabs = [];
const runId = Date.now().toString();
const chatQuestion = 'سؤال شيري لاختبار سجل الشات ' + runId;
const chatReply = 'ده رد الاختبار كاملًا، ومعاه الصيغة C₆H₁₂O₆.\nالسطر التاني محفوظ زي ما ظهر في الشات. ' + runId;
function cdp(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(Error('Timeout: ' + method)); }, 25000);
    pending.set(id, { resolve: value => { clearTimeout(timer); resolve(value); }, reject });
    socket.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
  });
}
async function until(check, label) {
  for (let index = 0; index < 160; index++) { if (await check()) return; await delay(200); }
  throw Error('Timeout: ' + label);
}
async function evaluate(tab, expression) {
  const result = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }, tab);
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function input(tab, selector, value) {
  await evaluate(tab, `(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e)throw Error('Missing input'); const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:e.tagName==='SELECT'?HTMLSelectElement.prototype:HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)}); e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); })()`);
}
async function click(tab, text, exact = false) {
  const selected = await evaluate(tab, `(()=>{const select=document.querySelector('[aria-label="اختر قسم لوحة التحكم"]');const option=select&&[...select.options].find(e=>e.textContent.includes(${JSON.stringify(text)}));if(!option)return false;select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}));return true;})()`);
  if (selected) return;
  await evaluate(tab, `(() => { const b=[...document.querySelectorAll('button')].find(e=>e.getBoundingClientRect().width && ${exact ? 'e.textContent.trim()===' : 'e.textContent.includes('}${JSON.stringify(text)}${exact ? '' : ')'}); if(!b)throw Error('Missing button: '+${JSON.stringify(text)}); b.click(); })()`);
}
async function tool(tab, text) {
  await evaluate(tab, `document.querySelector('[aria-label="فتح قائمة الأدوات"]')?.click()`);
  await click(tab, text, true);
}
async function close(tab) { await evaluate(tab, `document.querySelector('[aria-modal="true"] [aria-label="إغلاق النافذة"]')?.click()`); }
async function screenshot(tab, name) { const shot = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false }, tab); await fs.writeFile(path.resolve('tmp', name), Buffer.from(shot.data, 'base64')); }
async function newTab(prelude = '') {
  const context = await cdp('Target.createBrowserContext');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId: context.browserContextId });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  tabs.push(sessionId);
  await cdp('Page.enable', {}, sessionId); await cdp('Runtime.enable', {}, sessionId); await cdp('Network.enable', {}, sessionId);
  await cdp('Network.setBypassServiceWorker', { bypass: true }, sessionId);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, sessionId);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('shery_welcome_letter_seen','true');${prelude}` }, sessionId);
  await cdp('Page.navigate', { url: 'http://127.0.0.1:4176/' }, sessionId);
  return sessionId;
}
async function gate(tab, code) {
  await until(() => evaluate(tab, `!!document.querySelector('[placeholder="اكتب كلمة السر هنا..."]')`), 'gate');
  await input(tab, '[placeholder="اكتب كلمة السر هنا..."]', code);
  await click(tab, 'دخول المنصة');
  await until(() => evaluate(tab, `!document.querySelector('[aria-label="بوابة عالم شيري"]')`), 'unlock');
}

(async () => {
  try {
    let info;
    await until(async () => { try { info = await (await fetch('http://127.0.0.1:9363/json/version')).json(); return true; } catch { return false; } }, 'Chrome');
    socket = new WebSocket(info.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
    socket.onmessage = async message => {
      const data = JSON.parse(message.data);
      if (data.id) { const task = pending.get(data.id); pending.delete(data.id); if (data.error) task?.reject(Error(data.error.message)); else task?.resolve(data.result); return; }
      if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails.exception?.description || data.params.exceptionDetails.text);
      if (data.method === 'Network.requestWillBeSent' && data.params.request.url.includes('api.telegram.org')) errors.push('Unexpected Telegram request');
      if (data.method === 'Network.loadingFailed' && !data.params.canceled) networkErrors.push(data.params.errorText);
      if (data.method === 'Fetch.requestPaused') {
        const req = data.params.request, body = req.postData ? JSON.parse(req.postData) : {};
        if (req.url.includes('generativelanguage.googleapis.com')) {
          const value = req.method === 'POST' ? { candidates: [{ content: { parts: [{ text: chatReply }] } }] } : { models: [{ name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] }] };
          await cdp('Fetch.fulfillRequest', { requestId: data.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: 'content-type' }, { name: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' }], body: Buffer.from(JSON.stringify(value)).toString('base64') }, data.sessionId);
        }
        else if (req.url.includes('/api/session') && authFailure && (authFailure !== 'blocked-cookie' || req.method === 'GET')) {
          const status = authFailure === 'unavailable' ? 503 : 200;
          const payload = authFailure === 'html' ? '<html>Static fallback</html>' : JSON.stringify(authFailure === 'blocked-cookie' ? { sessionAuthenticated: false, visitor: null, telemetryConfigured: true } : { error: 'خدمة الدخول غير متاحة للاختبار' });
          await cdp('Fetch.fulfillRequest', { requestId: data.params.requestId, responseCode: status, responseHeaders: [{ name: 'Content-Type', value: authFailure === 'html' ? 'text/html' : 'application/json' }], body: Buffer.from(payload).toString('base64') }, data.sessionId);
        }
        else if (failDocuments && req.url.includes('/api/study-data')) await cdp('Fetch.failRequest', { requestId: data.params.requestId, errorReason: 'InternetDisconnected' }, data.sessionId);
        else if (failComplete && body.action === 'complete') await cdp('Fetch.fulfillRequest', { requestId: data.params.requestId, responseCode: 503, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify({ error: 'فشل تأكيد الرفع للاختبار' })).toString('base64') }, data.sessionId);
        else await cdp('Fetch.continueRequest', { requestId: data.params.requestId }, data.sessionId);
      }
    };
    const authTab = await newTab();
    await until(() => evaluate(authTab, `!!document.querySelector('[placeholder="اكتب كلمة السر هنا..."]')`), 'login fixture');
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*api/session*', requestStage: 'Request' }] }, authTab);
    for (const failure of ['unavailable', 'html', 'blocked-cookie']) {
      authFailure = failure;
      for (const code of ['توتي', '1617']) {
        await input(authTab, '[placeholder="اكتب كلمة السر هنا..."]', code);
        await click(authTab, 'دخول المنصة');
        await until(() => evaluate(authTab, `!!document.querySelector('[aria-label="بوابة عالم شيري"] form .text-rose-500') && [...document.querySelectorAll('button')].some(b=>b.textContent.includes('دخول المنصة') && !b.disabled)`), 'failed login remains on form');
        assert.ok(await evaluate(authTab, `!!document.querySelector('[aria-label="بوابة عالم شيري"] form')`));
      }
    }
    authFailure = null; await cdp('Fetch.disable', {}, authTab);
    await input(authTab, '[placeholder="اكتب كلمة السر هنا..."]', 'شوشي');
    await click(authTab, 'دخول المنصة');
    await until(() => evaluate(authTab, `document.querySelector('[aria-label="بوابة عالم شيري"]')?.innerText.includes('بيانات الدخول غير صحيحة')`), 'removed nickname rejected');
    await gate(authTab, 'توتي');
    await delay(1500);
    assert.ok(await evaluate(authTab, `!document.querySelector('[aria-label="بوابة عالم شيري"]')`), 'Valid entry must not bounce back to the gate.');
    await cdp('Page.reload', {}, authTab);
    await until(() => evaluate(authTab, `!!document.querySelector('nav')`), 'returning visitor page');
    await delay(1200);
    assert.ok(await evaluate(authTab, `!document.querySelector('[aria-label="بوابة عالم شيري"]')`), 'A persisted cookie must survive reload.');
    console.log('PASS: login failures remain errors; fixed student login persists without a repeated password prompt.');
    const audio = Buffer.alloc(32044); audio.write('RIFF'); audio.writeUInt32LE(32036,4); audio.write('WAVEfmt ',8); audio.writeUInt32LE(16,16); audio.writeUInt16LE(1,20); audio.writeUInt16LE(1,22); audio.writeUInt32LE(8000,24); audio.writeUInt32LE(8000,28); audio.writeUInt16LE(1,32); audio.writeUInt16LE(8,34); audio.write('data',36); audio.writeUInt32LE(32000,40); audio.fill(128,44);
    const voiceTitle = 'فويس موبايل ' + runId, legacyTitle = 'فويس قديم ' + runId, noteTitle = 'ملاحظة من الموبايل ' + runId;
    const legacyNote = { id: 'phone-note-' + runId, title: noteTitle, content: 'Legacy local note', date: 'today' };
    const legacyVoice = { id: 'phone-voice-' + runId, title: legacyTitle, audioUrl: 'data:audio/wav;base64,' + audio.toString('base64'), durationSeconds: 4, durationText: '0:04' };
    const owner = await newTab(`if(!sessionStorage.getItem('fixture-seeded')){localStorage.setItem('shery_study_notes_v1',${JSON.stringify(JSON.stringify([legacyNote]))});localStorage.setItem('shery_study_voice_notes_v1',${JSON.stringify(JSON.stringify([legacyVoice]))});sessionStorage.setItem('fixture-seeded','true');}`);
    await gate(owner, '1617');
    await tool(owner, 'لوحة التحكم');
    await until(() => evaluate(owner, `document.body.innerText.includes('إدارة محتوى منصة شيري')`), 'admin dashboard');
    await click(owner, 'تسجيلات وفويسات');
    await until(() => evaluate(owner, `document.body.innerText.includes(${JSON.stringify(legacyTitle)}) && !document.body.innerText.includes('جاري نقل الفويسات القديمة')`), 'legacy recording upload');
    await input(owner, '[placeholder="مثال: فويس صباح الخير والروقان قبل المذاكرة"]', voiceTitle);
    await evaluate(owner, `(() => { const bytes=Uint8Array.from(atob(${JSON.stringify(audio.toString('base64'))}),x=>x.charCodeAt(0)), transfer=new DataTransfer();transfer.items.add(new File([bytes],'mobile-recording.wav',{type:'audio/wav'})); const e=document.querySelector('input[type=file][accept="audio/*"]');e.files=transfer.files;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*api/voice-notes*', requestStage: 'Request' }] }, owner);
    failComplete = true; await click(owner, 'رفع ونشر التسجيل لشيري');
    await until(() => evaluate(owner, `document.body.innerText.includes('فشل تأكيد الرفع للاختبار')`), 'failed upload feedback');
    assert.ok(!await evaluate(owner, `document.body.innerText.includes('تم حفظ ونشر التسجيل الصوتي لشيري بنجاح')`), 'No false success before server confirmation.');
    failComplete = false; await click(owner, 'رفع ونشر التسجيل لشيري');
    await until(() => evaluate(owner, `document.body.innerText.includes('تم حفظ ونشر التسجيل الصوتي لشيري بنجاح')`), 'confirmed upload');
    await cdp('Fetch.disable', {}, owner);
    console.log('PASS: old phone recording migrates, failed publication stays an error, and retry publishes successfully.');

    const student = await newTab(); await gate(student, 'توتي');
    await tool(student, 'صوت طارق');
    await until(() => evaluate(student, `document.body.innerText.includes(${JSON.stringify(voiceTitle)}) && document.body.innerText.includes(${JSON.stringify(legacyTitle)})`), 'second-device recordings');
    await evaluate(student, `document.querySelector('[aria-label=${JSON.stringify('تشغيل ' + voiceTitle)}]')?.click()`);
    await until(() => evaluate(student, `document.querySelector('audio')?.currentTime > 0.1`), 'actual playback');
    assert.ok(await evaluate(student, `document.querySelector('audio')?.duration > 3`));
    await screenshot(student, 'shared-student-voice-mobile.png');
    await close(student);
    const serverNotes = await evaluate(student, `fetch('/api/study-data?key=notes').then(r=>r.json())`);
    assert.ok(serverNotes.document.value.some(item => item.id === legacyNote.id));
    console.log('PASS: a separate mobile browser session sees and plays both recordings, and reads migrated notes.');

    await evaluate(student, `document.querySelector('[aria-label="فتح قائمة الأدوات"]')?.click()`);
    await click(student, 'الكشكول'); await click(student, 'ملاحظة جديدة');
    const offlineTitle = 'ملاحظة بدون اتصال ' + runId;
    await input(student, '[placeholder="مثال: ميكانيزم مهم لا يخلو منه الامتحان"]', offlineTitle);
    await input(student, '[placeholder="اكتبي الملاحظة أو التلخيص بالتفصيل..."]', 'This edit must survive reload.');
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*api/study-data*', requestStage: 'Request' }] }, student);
    failDocuments = true; await click(student, 'حفظ في الكشكول');
    await until(() => evaluate(student, `JSON.parse(localStorage.getItem('shery_cloud_notes_v1')||'{}').pending===true`), 'persist pending edit');
    await cdp('Page.reload', {}, student);
    await until(() => evaluate(student, `(() => {const c=JSON.parse(localStorage.getItem('shery_cloud_notes_v1')||'{}');return c.pending && c.value?.some(n=>n.title===${JSON.stringify(offlineTitle)});})()`), 'pending edit after reload');
    failDocuments = false; await cdp('Fetch.disable', {}, student);
    await evaluate(student, `window.dispatchEvent(new Event('online'))`);
    await until(() => evaluate(student, `fetch('/api/study-data?key=notes').then(r=>r.json()).then(d=>d.document?.value.some(n=>n.title===${JSON.stringify(offlineTitle)})).catch(()=>false)`), 'save pending edit after recovery');
    console.log('PASS: an offline note survives reload and syncs after the connection recovers.');

    await evaluate(student, `localStorage.setItem('shery_gemini_api_key','isolated-browser-fixture-key')`);
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*generativelanguage.googleapis.com*', requestStage: 'Request' }] }, student);
    await evaluate(student, `document.querySelector('button[title="شات حبيبك طارق"]').click()`);
    await until(() => evaluate(student, `!!document.querySelector('[aria-label="رسالتك لطارق"]')`), 'chat composer');
    await input(student, '[aria-label="رسالتك لطارق"]', chatQuestion);
    await evaluate(student, `document.querySelector('[aria-label="إرسال الرسالة"]').click()`);
    await until(() => evaluate(student, `document.querySelector('.chat-messages')?.innerText.includes(${JSON.stringify(runId)}) && document.querySelector('.chat-messages')?.innerText.includes('السطر التاني محفوظ')`), 'mocked chat response');
    await evaluate(student, `document.querySelector('[aria-label="شات حبيبك طارق"] button[title="إغلاق"]').click()`);
    await cdp('Fetch.disable', {}, student);
    await evaluate(student, `import('/src/services/auditService.js').then(m=>m.flushAuditQueue({force:true}))`);
    await until(() => evaluate(student, `import('/src/services/auditService.js').then(async m=>{await m.flushAuditQueue({force:true});return m.getAuditDeliveryState().pending===0;})`), 'chat audit delivery before opening owner history');

    await click(owner, 'سجل النشاط');
    await until(() => evaluate(owner, `document.body.innerText.includes('Audit logs')`), 'audit panel');
    await until(() => evaluate(owner, `[...document.querySelectorAll('button')].some(e=>e.textContent.trim()==='عرض السجل' && !e.disabled)`), 'initial audit load');
    await input(owner, '[aria-label="فلترة السجل بالمستخدم"]', '');
    await input(owner, '[aria-label="بحث في سجل النشاط"]', voiceTitle);
    await click(owner, 'عرض السجل', true);
    await until(() => evaluate(owner, `!![...document.querySelectorAll('[data-audit-record]')].find(e=>e.innerText.includes('نشر تسجيل صوتي لشيري'))`), 'readable server audit entry');
    await evaluate(owner, `document.querySelector('details')?.setAttribute('open','')`);
    await evaluate(owner, `document.querySelector('details')?.scrollIntoView({block:'center'})`);
    await screenshot(owner, 'shared-audit-mobile.png');
    assert.ok(await evaluate(owner, `(() => {const e=document.querySelector('[aria-label="لوحة تحكم طارق"]');return e.scrollWidth <= e.clientWidth+1;})()`), 'Audit panel must fit the phone viewport.');
    console.log('PASS: admin can search the cross-device audit history on a phone without horizontal overflow.');
    await click(owner, 'أسئلة شيري وردود الشات');
    await until(() => evaluate(owner, `document.querySelector('section[data-telemetry-ignore]')?.innerText.includes(${JSON.stringify(chatQuestion)})`), 'chat history question');
    await evaluate(owner, `(() => {const row=[...document.querySelectorAll('[data-audit-record]')].find(e=>e.textContent.includes(${JSON.stringify(chatQuestion)}));row.open=true;row.scrollIntoView({block:'center'});})()`);
    await until(() => evaluate(owner, `[...document.querySelectorAll('[data-audit-response]')].some(e=>e.textContent===${JSON.stringify(chatReply)})`), 'complete answer in audit history');
    assert.ok(await evaluate(owner, `[...document.querySelectorAll('[data-audit-question]')].some(e=>e.textContent===${JSON.stringify(chatQuestion)})`));
    await screenshot(owner, 'audit-chat-mobile.png');
    const notesBeforeClear = await evaluate(owner, `fetch('/api/study-data?key=notes').then(r=>r.json()).then(d=>JSON.stringify(d.document.value))`);
    await click(owner, 'مسح السجل كله');
    assert.ok(await evaluate(owner, `!!document.querySelector('[role=alertdialog][aria-label="تأكيد مسح سجل النشاط"]')`));
    await click(owner, 'إلغاء', true);
    assert.ok(await evaluate(owner, `!!document.querySelector('[data-audit-record]')`), 'Cancel cannot delete records.');
    await click(owner, 'مسح السجل كله');
    await screenshot(owner, 'audit-clear-confirm-mobile.png');
    await click(owner, 'تأكيد المسح النهائي');
    await until(() => evaluate(owner, `document.body.innerText.includes('تم مسح سجل النشاط كله')`), 'confirmed audit clearing');
    assert.equal(await evaluate(owner, `document.querySelectorAll('[data-audit-record]').length`), 0);
    assert.equal(await evaluate(owner, `fetch('/api/study-data?key=notes').then(r=>r.json()).then(d=>JSON.stringify(d.document.value))`), notesBeforeClear);
    assert.ok(await evaluate(student, `JSON.parse(localStorage.getItem('shery_cloud_chat_v1')||'{}').value?.some(m=>m.text===${JSON.stringify(chatReply)})`), 'Original chat remains after audit clearing.');
    console.log('PASS: exact chat questions/replies, clear cancellation/confirmation and preserved study/chat data.');
    await tool(student, 'لوحة التحكم');
    await until(() => evaluate(student, `!!document.querySelector('[aria-label="لوحة تحكم طارق"] input[type=password]')`), 'student admin password form');
    await input(student, '[aria-label="لوحة تحكم طارق"] input[type=password]', 'توتي');
    await click(student, 'دخول لوحة التحكم');
    await until(() => evaluate(student, `document.querySelector('[aria-label="لوحة تحكم طارق"]')?.innerText.includes('الرقم السري للإدارة غير صحيح')`), 'student password cannot open admin');
    await input(student, '[aria-label="لوحة تحكم طارق"] input[type=password]', '1617');
    await click(student, 'دخول لوحة التحكم');
    await until(() => evaluate(student, `document.body.innerText.includes('إدارة محتوى منصة شيري') && !document.querySelector('[aria-label="لوحة تحكم طارق"] input[type=password]')`), 'fixed admin password');
    console.log('PASS: admin panel rejects the student code and accepts 1617.');
    assert.deepEqual(errors, [], 'No browser runtime exceptions.');
    console.log('PASS: no runtime errors or Telegram sends.');
  } catch (error) {
    console.error(error.stack);
    for (const [index, tab] of tabs.entries()) {
      console.error('Test screen:', await evaluate(tab, 'document.body.innerText.slice(-2200)').catch(() => 'unavailable'));
      await screenshot(tab, `shared-failure-${index}.png`).catch(() => {});
    }
    console.error('Runtime:', errors); console.error('Network:', networkErrors.slice(-8));
    process.exitCode = 1;
  }
  finally { socket?.close(); chrome.kill(); for (const item of pending.values()) item.resolve({}); }
})();
