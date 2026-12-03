import React, { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/cloudStore.js';
import { getAuditDeliveryState, flushAuditQueue, sendAuditTestEvent, clearLocalAuditHistory } from '../services/auditService.js';
import { auditTypes, auditContext, activityFacts, conversationText, describeAuditEvent } from '../services/auditPresentation.js';

const date = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' });
const fieldNames = { points: 'النقاط', resetAt: 'وقت تصفير النقاط', title: 'العنوان', content: 'المحتوى', claimed: 'حالة المكافأة', lectures: 'المحاضرات', exams: 'الامتحانات', questions: 'الأسئلة', summaries: 'الملخصات', flashcards: 'كروت المراجعة' };

function RecordDetails({ event }) {
  const [technical, setTechnical] = useState(false);
  const chat = ['chat', 'legacy_chat'].includes(event.type), conversation = conversationText(event), facts = activityFacts(event);
  return <div className="pt-3 space-y-4 min-w-0">
    {event.incomplete && <p role="status" className="p-3 rounded-lg bg-amber-50 text-amber-900 text-xs">بعض أجزاء الحدث لم تصل بعد. حدّث السجل بعد إعادة المزامنة.</p>}
    {chat && <div className="space-y-3">
      {(conversation.mode || event.details.askedAt) && <p className="text-xs text-slate-500">{conversation.mode && `وضع الشات: ${conversation.mode}`}{event.details.askedAt && <span className="block">وقت السؤال: {date(event.details.askedAt)}</span>}</p>}
      <div className="p-3 rounded-xl border border-pink-200 bg-pink-50"><h5 className="font-bold text-pink-800 text-sm mb-2">السؤال</h5><div dir="auto" className="whitespace-pre-wrap break-words text-sm text-slate-800 max-h-80 overflow-auto" data-audit-question>{conversation.question || 'السؤال غير مرفق بالسجل القديم.'}</div>{conversation.attachment && <p className="mt-2 text-xs text-slate-500">{conversation.attachment}</p>}</div>
      <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50"><h5 className="font-bold text-emerald-800 text-sm mb-2">رد الشات كاملًا</h5><div dir="auto" className="whitespace-pre-wrap break-words text-sm text-slate-800 max-h-[28rem] overflow-auto" data-audit-response>{conversation.response || 'هذا الحدث يسجل إرسال السؤال؛ الرد غير مرفق به.'}</div></div>
    </div>}
    {facts.length > 0 && <dl className="space-y-2">{facts.map(([label, value]) => <div key={label} className="grid sm:grid-cols-[9rem_1fr] gap-1 text-sm"><dt className="font-bold text-slate-600">{label}</dt><dd dir="auto" className="whitespace-pre-wrap break-words text-slate-800">{String(value)}</dd></div>)}</dl>}
    {Array.isArray(event.details?.changes) && event.details.changes.length > 0 && <div className="space-y-2"><h5 className="text-sm font-bold text-slate-700">التغييرات المحفوظة</h5><ul className="space-y-2 text-xs text-slate-600">{event.details.changes.map((change, index) => <li key={index} className="p-2 rounded-lg bg-slate-50 break-words">
      {({ added: 'إضافة', removed: 'حذف', changed: 'تعديل' })[change.operation] || 'تغيير'}: {change.title || fieldNames[change.path?.split('/').at(-1)] || change.id || change.path}
      {change.redacted ? ' · قيمة محجوبة' : change.before !== undefined || change.after !== undefined ? <span className="block mt-1">من {JSON.stringify(change.before ?? 'غير موجود')} إلى {JSON.stringify(change.after ?? 'غير موجود')}</span> : null}
    </li>)}</ul>{event.details.truncated && <p className="text-xs text-slate-500">معروض أول {event.details.changes.length} تغيير من {event.details.total}.</p>}</div>}
    <p className="text-xs text-slate-500">وقت الحدث: {date(event.occurred_at)}<br />وقت الحفظ: {date(event.recorded_at)}</p>
    <details onToggle={event => setTechnical(event.currentTarget.open)} className="text-xs text-slate-500"><summary className="cursor-pointer">بيانات إضافية للسجل والجهاز</summary>{technical && <pre dir="auto" className="mt-2 p-3 rounded-lg bg-slate-50 whitespace-pre-wrap break-all max-h-80 overflow-auto">{JSON.stringify({ details: event.details, device: event.request_context, session: event.session_id, id: event.id }, null, 2)}</pre>}</details>
  </div>;
}

function ActivityRecord({ event }) {
  const [full, setFull] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const loading = useRef(false);
  const expand = async toggle => {
    if (!toggle.currentTarget.open || full || loading.current) return;
    loading.current = true; setBusy(true); setError('');
    try { setFull((await apiRequest('/api/audit?id=' + event.sequence)).event); }
    catch (err) { setError(err.message); }
    finally { loading.current = false; setBusy(false); }
  };
  const context = auditContext(event), question = event.details?.questionPreview;
  return <details className="p-3 sm:p-4 rounded-xl bg-white border border-pink-200" onToggle={expand} data-audit-record={event.sequence}>
    <summary className="cursor-pointer text-sm text-slate-700 break-words">
      <strong>{event.actor === 'tarek' ? 'طارق' : 'شيرين'}</strong> · {describeAuditEvent(event)}
      {question && <span dir="auto" className="block mt-2 text-slate-600 whitespace-pre-wrap">{question}</span>}
      {context.length > 0 && <span className="block mt-1 text-xs text-pink-700">{context.join(' · ')}</span>}
      <span className="block mt-1 text-xs text-slate-500">{date(event.occurred_at)} · {event.source === 'server' ? 'تأكيد من السيرفر' : event.source === 'migration' ? 'سجل قديم من الجهاز' : 'نشاط من المتصفح'}</span>
    </summary>
    {busy && <p role="status" className="pt-3 text-xs text-slate-500">جاري تحميل التفاصيل الكاملة…</p>}
    {error && <p role="alert" className="pt-3 text-sm text-rose-700">{error}</p>}
    {full && <RecordDetails event={full} />}
  </details>;
}

export default function AuditLogPanel({ initialActor = '' }) {
  const [events, setEvents] = useState([]), [cursor, setCursor] = useState(null), [history, setHistory] = useState(null);
  const [actor, setActor] = useState(initialActor), [type, setType] = useState(''), [search, setSearch] = useState('');
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [confirmClear, setConfirmClear] = useState(false);
  const [delivery, setDelivery] = useState(getAuditDeliveryState), [appliedFilters, setAppliedFilters] = useState('');
  const request = useRef(0), generation = useRef(null), clearRequest = useRef(null);
  const filterKey = JSON.stringify({ actor, type, search, from, to });
  const load = async (next = null, overrides = {}) => {
    const selected = { actor, type, search, from, to, ...overrides }, serial = ++request.current;
    setBusy(true); setError('');
    try {
      const params = new URLSearchParams({ actor: selected.actor, type: selected.type, search: selected.search, limit: '40', summary: '1' });
      if (next) params.set('cursor', next);
      if (selected.from) params.set('from', new Date(selected.from + 'T00:00:00').toISOString());
      if (selected.to) params.set('to', new Date(selected.to + 'T23:59:59.999').toISOString());
      const result = await apiRequest('/api/audit?' + params);
      if (serial !== request.current) return;
      const reset = generation.current !== null && generation.current !== result.history?.generation;
      generation.current = result.history?.generation;
      setEvents(previous => next && !reset ? [...previous, ...result.events] : result.events);
      setCursor(result.nextCursor); setHistory(result.history); setAppliedFilters(JSON.stringify(selected));
    } catch (err) { if (serial === request.current) setError(err.message); }
    finally { if (serial === request.current) { setBusy(false); setDelivery(getAuditDeliveryState()); } }
  };
  useEffect(() => { void load(); return () => { request.current++; }; }, []);
  useEffect(() => { const timer = setInterval(() => setDelivery(getAuditDeliveryState()), 2000); return () => clearInterval(timer); }, []);
  const retry = async test => { setBusy(true); await (test ? sendAuditTestEvent() : flushAuditQueue({ force: true })); await load(); };
  const showChat = () => {
    const selected = { actor: 'shery', type: 'chat', search: '', from: '', to: '' };
    setActor('shery'); setType('chat'); setSearch(''); setFrom(''); setTo(''); void load(null, selected);
  };
  const download = async () => {
    setBusy(true); setError('');
    try {
      const full = [];
      for (let offset = 0; offset < events.length;) {
        const batch = []; let bytes = 0;
        while (offset < events.length && batch.length < 100) {
          const row = events[offset], size = Number(row.detail_bytes || 1000) + 1000;
          if (batch.length && bytes + size > 2000000) break;
          batch.push(row.sequence); bytes += size; offset++;
        }
        full.push(...(await apiRequest('/api/audit?ids=' + batch.join(','))).events);
      }
      const url = URL.createObjectURL(new Blob([JSON.stringify(full, null, 2)], { type: 'application/json' })), anchor = document.createElement('a');
      anchor.href = url; anchor.download = `study-audit-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const clear = async () => {
    ++request.current; setBusy(true); setError(''); setNotice('');
    try {
      const result = await apiRequest('/api/audit', { action: 'clear', confirm: 'clear-all-audit-logs', requestId: clearRequest.current });
      clearLocalAuditHistory(result.cleared_before);
      generation.current = result.generation; setHistory(result); setEvents([]); setCursor(null); setConfirmClear(false); setDelivery(getAuditDeliveryState());
      setNotice(`تم مسح سجل النشاط كله: ${Number(result.deleted_count).toLocaleString('ar-EG')} سجل.`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <section className="space-y-4" data-telemetry-ignore>
    <div className="p-4 rounded-2xl bg-pink-50 border border-pink-200 space-y-2">
      <h4 className="font-black text-slate-800">سجل النشاط والتغييرات · Audit logs</h4>
      <p className="text-sm text-slate-600">كل إجراء بوصف واضح، وأسئلة شيري وردود الشات كاملة من كل الأجهزة. افتح أي حدث لعرض تفاصيله.</p>
      <p className="text-xs text-slate-600">{delivery.pending} حدث على الجهاز ده في انتظار الحفظ • {events.length} سجل محمّل</p>
      {Number(history?.generation) > 0 && <p className="text-xs text-slate-500">آخر مسح للسجل: {date(history.cleared_before)}</p>}
    </div>
    <button disabled={busy || confirmClear} onClick={showChat} className="min-h-11 px-4 rounded-xl bg-pink-100 text-pink-800 font-bold text-sm disabled:opacity-50">أسئلة شيري وردود الشات</button>
    <form onSubmit={event => { event.preventDefault(); void load(); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <label className="text-xs text-slate-600">المستخدم<select aria-label="فلترة السجل بالمستخدم" value={actor} onChange={event => setActor(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200 bg-white"><option value="">الكل</option><option value="shery">شيرين</option><option value="tarek">طارق</option></select></label>
      <label className="text-xs text-slate-600">نوع الحدث<select aria-label="نوع حدث السجل" value={type} onChange={event => setType(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200 bg-white"><option value="">كل الأحداث</option>{Object.entries(auditTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="text-xs text-slate-600">بحث<input aria-label="بحث في سجل النشاط" value={search} onChange={event => setSearch(event.target.value)} placeholder="سؤال، رد، ملف، أو إجراء…" className="w-full mt-1 p-2.5 rounded-xl border border-pink-200" /></label>
      <label className="text-xs text-slate-600">من تاريخ<input type="date" value={from} onChange={event => setFrom(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200" /></label>
      <label className="text-xs text-slate-600">إلى تاريخ<input type="date" value={to} onChange={event => setTo(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200" /></label>
      <button disabled={busy || confirmClear} className="self-end min-h-11 px-4 rounded-xl bg-pink-500 text-white font-bold disabled:opacity-50">{busy ? 'جاري التحميل…' : 'عرض السجل'}</button>
    </form>
    {(error || delivery.lastError) && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error || delivery.lastError}</p>}
    {notice && <p role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm">{notice}</p>}
    {delivery.memoryOnly && <p className="text-xs text-amber-800">المتصفح منع التخزين المحلي. خليك متصل لحد تأكيد حفظ الأحداث.</p>}
    <div className="flex flex-wrap gap-2">
      <button disabled={busy || confirmClear} onClick={() => void retry(false)} className="min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold">إعادة حفظ الأحداث المعلقة</button>
      <button disabled={busy || confirmClear} onClick={() => void retry(true)} className="min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold">اختبار حفظ حدث</button>
      <button disabled={busy || !events.length || confirmClear} onClick={() => void download()} className="min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold">تنزيل السجلات المعروضة كاملة</button>
      <button disabled={busy || confirmClear} onClick={() => { clearRequest.current = crypto.randomUUID(); setConfirmClear(true); }} className="min-h-11 px-3 rounded-xl border border-rose-300 bg-rose-50 text-rose-800 text-xs font-bold disabled:opacity-50">مسح السجل كله</button>
    </div>
    {confirmClear && <div role="alertdialog" aria-label="تأكيد مسح سجل النشاط" className="p-4 rounded-xl border border-rose-300 bg-rose-50 space-y-3">
      <h5 className="font-bold text-rose-900">تمسح سجل النشاط كله من كل الأجهزة؟</h5>
      <p className="text-sm text-rose-800">ده يشمل نسخ الأسئلة والردود الموجودة في السجل، والمسح نهائي. محادثات الشات نفسها وملفات الدراسة هتفضل موجودة.</p>
      <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => void clear()} className="min-h-11 px-4 rounded-xl bg-rose-600 text-white text-sm font-bold disabled:opacity-50">{busy ? 'جاري المسح…' : 'تأكيد المسح النهائي'}</button><button disabled={busy} onClick={() => setConfirmClear(false)} className="min-h-11 px-4 rounded-xl bg-white border border-rose-200 text-rose-900 text-sm font-bold">إلغاء</button></div>
    </div>}
    <div className="space-y-3">{events.map(event => <ActivityRecord key={`${history?.generation}-${event.sequence}`} event={event} />)}{!events.length && !busy && !error && <p className="p-6 text-center text-sm text-slate-500">مفيش أحداث مطابقة للفلاتر دي.</p>}</div>
    {cursor && <button disabled={busy || confirmClear || appliedFilters !== filterKey} onClick={() => void load(cursor)} className="w-full min-h-11 rounded-xl bg-pink-100 text-pink-700 font-bold disabled:opacity-50">تحميل أحداث أقدم</button>}
  </section>;
}
