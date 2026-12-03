import React, { useEffect, useState } from 'react';
import { apiRequest } from '../services/cloudStore.js';
import { getAuditDeliveryState, flushAuditQueue, sendAuditTestEvent } from '../services/auditService.js';

const types = { login: 'الدخول', admin_login: 'دخول الإدارة', session_start: 'بداية جلسة', session_pause: 'توقف مؤقت', session_resume: 'استكمال جلسة', session_end: 'نهاية جلسة', action: 'تغيير أو استخدام', file_view: 'فتح ملف', chat: 'الشات', exam_answer: 'إجابة امتحان', exam_completed: 'نتيجة امتحان', essay_answer: 'إجابة مقالية', note: 'ملاحظات', points: 'نقاط ومكافآت', email: 'البريد', legacy_session: 'جلسة قديمة', legacy_chat: 'شات قديم', test: 'اختبار الحفظ' };
export default function AuditLogPanel() {
  const [events, setEvents] = useState([]), [cursor, setCursor] = useState(null);
  const [actor, setActor] = useState(''), [type, setType] = useState(''), [search, setSearch] = useState('');
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [delivery, setDelivery] = useState(getAuditDeliveryState);
  const load = async (next = null) => {
    setBusy(true); setError('');
    try {
      const params = new URLSearchParams({ actor, type, search, limit: '40' });
      if (next) params.set('cursor', next);
      if (from) params.set('from', new Date(from + 'T00:00:00').toISOString());
      if (to) params.set('to', new Date(to + 'T23:59:59.999').toISOString());
      const result = await apiRequest('/api/audit?' + params);
      setEvents(previous => next ? [...previous, ...result.events] : result.events);
      setCursor(result.nextCursor);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); setDelivery(getAuditDeliveryState()); }
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => { const timer = setInterval(() => setDelivery(getAuditDeliveryState()), 2000); return () => clearInterval(timer); }, []);
  const retry = async test => {
    setBusy(true);
    await (test ? sendAuditTestEvent() : flushAuditQueue({ force: true }));
    await load();
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(events, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), anchor = document.createElement('a');
    anchor.href = url; anchor.download = `study-audit-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url);
  };
  return <section className="space-y-4" data-telemetry-ignore>
    <div className="p-4 rounded-2xl bg-pink-50 border border-pink-200 space-y-2">
      <h4 className="font-black text-slate-800">سجل النشاط والتغييرات · Audit logs</h4>
      <p className="text-sm text-slate-600">سجل مركزي من كل الأجهزة، فيه المستخدم والوقت والتفاصيل. تغييرات البيانات بتتسجل على السيرفر وقت حفظها. السجلات للقراءة فقط.</p>
      <p className="text-xs text-slate-600">{delivery.pending} حدث على الجهاز ده في انتظار تأكيد الحفظ • {events.length} سجل معروض</p>
    </div>
    <form onSubmit={event => { event.preventDefault(); void load(); }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      <label className="text-xs text-slate-600">المستخدم<select aria-label="فلترة السجل بالمستخدم" value={actor} onChange={event => setActor(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200 bg-white"><option value="">الكل</option><option value="shery">شيرين</option><option value="tarek">طارق</option></select></label>
      <label className="text-xs text-slate-600">نوع الحدث<select aria-label="نوع حدث السجل" value={type} onChange={event => setType(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200 bg-white"><option value="">كل الأحداث</option>{Object.entries(types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className="text-xs text-slate-600">بحث<input aria-label="بحث في سجل النشاط" value={search} onChange={event => setSearch(event.target.value)} placeholder="عنوان، ملف، أو إجراء…" className="w-full mt-1 p-2.5 rounded-xl border border-pink-200" /></label>
      <label className="text-xs text-slate-600">من تاريخ<input type="date" value={from} onChange={event => setFrom(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200" /></label>
      <label className="text-xs text-slate-600">إلى تاريخ<input type="date" value={to} onChange={event => setTo(event.target.value)} className="w-full mt-1 p-2.5 rounded-xl border border-pink-200" /></label>
      <button disabled={busy} className="self-end min-h-11 px-4 rounded-xl bg-pink-500 text-white font-bold disabled:opacity-50">{busy ? 'جاري التحميل…' : 'عرض السجل'}</button>
    </form>
    {(error || delivery.lastError) && <p role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{error || delivery.lastError}</p>}
    {delivery.memoryOnly && <p className="text-xs text-amber-800">المتصفح منع التخزين المحلي. خليك متصل لحد تأكيد حفظ الأحداث.</p>}
    <div className="flex flex-wrap gap-2">
      <button disabled={busy} onClick={() => void retry(false)} className="min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold">إعادة حفظ الأحداث المعلقة</button>
      <button disabled={busy} onClick={() => void retry(true)} className="min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold">اختبار حفظ حدث</button>
      <button disabled={!events.length} onClick={download} className="min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold">تنزيل السجلات المعروضة</button>
    </div>
    <div className="space-y-3">
      {events.map(event => <details key={event.sequence} className="p-3 sm:p-4 rounded-xl bg-white border border-pink-200">
        <summary className="cursor-pointer text-sm text-slate-700 break-words"><strong>{event.actor === 'tarek' ? 'طارق' : 'شيرين'}</strong> · {types[event.type] || event.type} · <span dir="ltr">{event.action}</span><span className="block mt-1 text-xs text-slate-500">{new Date(event.recorded_at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })} · {event.source === 'server' ? 'تأكيد من السيرفر' : event.source === 'migration' ? 'نقل سجل قديم' : 'نشاط من المتصفح'}</span></summary>
        <pre dir="auto" className="mt-3 p-3 rounded-lg bg-slate-50 whitespace-pre-wrap break-all text-xs text-slate-700 max-h-96 overflow-auto">{JSON.stringify({ details: event.details, device: event.request_context, session: event.session_id, occurredAt: event.occurred_at, id: event.id }, null, 2)}</pre>
      </details>)}
      {!events.length && !busy && !error && <p className="p-6 text-center text-sm text-slate-500">مفيش أحداث مطابقة للفلاتر دي.</p>}
    </div>
    {cursor && <button disabled={busy} onClick={() => void load(cursor)} className="w-full min-h-11 rounded-xl bg-pink-100 text-pink-700 font-bold">تحميل أحداث أقدم</button>}
  </section>;
}
