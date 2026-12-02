import React, { useEffect, useState } from 'react';
import { getSessionsLog, getChatbotLog } from '../services/activityTracker.js';
import { getTelegramDeliveryState, getTelegramServerStatus, flushTelegramQueue, sendTelegramTestMessage } from '../services/telegramService.js';

export default function TelegramActivityPanel() {
  const [delivery, setDelivery] = useState(getTelegramDeliveryState);
  const [status, setStatus] = useState('جاري فحص ربط السيرفر…');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    getTelegramServerStatus().then(result => { if (active) setStatus(result.configured ? 'إعدادات السيرفر موجودة؛ الوصول الفعلي يظهر في سجل التسليم.' : 'الدخول متاح؛ إعدادات تليجرام لم تكتمل على السيرفر بعد.'); }).catch(error => { if (active) setStatus(error.message); });
    const timer = setInterval(() => setDelivery(getTelegramDeliveryState()), 2000);
    return () => { active = false;clearInterval(timer); };
  }, []);
  const retry = async test => {
    setBusy(true);
    const result = test ? await sendTelegramTestMessage() : await flushTelegramQueue({ force: true });
    setDelivery(getTelegramDeliveryState());
    if (test) setStatus(result?.success ? 'تليجرام أكد استلام الدفعة التجريبية.' : getTelegramDeliveryState().lastError || 'لم يُؤكد الاستلام بعد.');
    setBusy(false);
  };
  return <section className="space-y-4" data-telemetry-ignore>
    <div className="p-5 rounded-2xl bg-pink-50 border border-pink-200 space-y-2">
      <h4 className="font-black text-slate-800">متابعة النشاط عبر تليجرام</h4>
      <p className="text-sm text-slate-600">الدخول والجلسات والتنقل والضغطات والأسئلة والإجابات ونتائج الامتحانات بتتبعت لتليجرام في دفعات. التقارير الطويلة بتوصل كملف كامل.</p>
      <p className="text-xs text-slate-500">الإيميل ميزة منفصلة لمراسلة شيري. السجل المعروض هنا خاص بالجهاز الحالي؛ سجل الأجهزة الأخرى بيظهر في تليجرام.</p>
      <p className="text-sm text-pink-700">{status}</p>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {[[delivery.pending, 'أحداث بانتظار تأكيد الوصول'], [getSessionsLog().length, 'جلسات على الجهاز الحالي'], [getChatbotLog().length, 'أسئلة مسجلة على الجهاز الحالي']].map(([n, label]) => <div key={label} className="p-4 bg-white border border-pink-200 rounded-2xl"><strong className="block text-xl text-pink-700">{n}</strong><span className="text-xs text-slate-600">{label}</span></div>)}
    </div>
    {delivery.lastError && <p className="p-3 rounded-xl bg-rose-50 text-rose-800 text-sm">{delivery.lastError}</p>}
    {delivery.memoryOnly && <p className="p-3 rounded-xl bg-amber-50 text-amber-800 text-sm">المتصفح منع الحفظ الدائم. قائمة الانتظار الحالية موجودة في ذاكرة الصفحة فقط.</p>}
    <div className="flex flex-wrap gap-3">
      <button disabled={busy} onClick={() => retry(false)} className="min-h-11 px-4 py-2 rounded-xl bg-pink-500 text-white text-sm font-bold disabled:opacity-50">إعادة محاولة الإرسال</button>
      <button disabled={busy} onClick={() => retry(true)} className="min-h-11 px-4 py-2 rounded-xl bg-white border border-pink-200 text-pink-700 text-sm font-bold disabled:opacity-50">إرسال اختبار لتليجرام</button>
    </div>
    <div className="space-y-2 max-h-80 overflow-auto">
      {delivery.logs.map((log, i) => <div key={`${log.at}-${i}`} className={`p-3 rounded-xl border text-xs ${log.success ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
        <p>{new Date(log.at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}</p>
        <p>{log.success ? (log.skipped ? `تم تجاهل ${log.count} حدث حسب إعدادات صمت طارق` : `تم تأكيد ${log.count} حدث • رسالة ${log.messageId}`) : log.error}</p>
      </div>)}
      {!delivery.logs.length && <p className="text-sm text-slate-500">لا توجد محاولات مسجلة على الجهاز الحالي.</p>}
    </div>
  </section>;
}
