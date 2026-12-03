import React, { useEffect, useState } from 'react';
import { Ticket } from 'lucide-react';
import { getRewardHistory, retryRewardEmail } from '../services/rewardsService.js';

export default function RewardHistory({ admin = false }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const load = async () => {
    try { setData(await getRewardHistory()); setError(''); }
    catch (error) { setError(error.message); }
  };
  useEffect(() => {
    void load();
    const refresh = () => void load();
    window.addEventListener('shery:rewards-changed', refresh);
    window.addEventListener('focus', refresh);
    return () => { window.removeEventListener('shery:rewards-changed', refresh); window.removeEventListener('focus', refresh); };
  }, []);
  const retry = async id => {
    setBusy(id);
    try { const result = await retryRewardEmail(id); await load(); if (result.emailStatus !== 'sent') setError('لسه البريد ما أكدش الإرسال. التذكرة محفوظة؛ حاولي لاحقاً.'); }
    catch (error) { setError(error.message); }
    finally { setBusy(''); }
  };
  return <section className="space-y-3 mt-6" aria-label="سجل استلام المكافآت">
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-black text-slate-800">{admin ? 'تذاكر الهدايا والمكافآت المستلمة وأسباب استحقاقها 🎟️' : 'تذاكر هداياكي المستلمة 🎟️'}</h3>
      <button onClick={load} className="text-xs text-pink-700 font-bold">تحديث</button>
    </div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {!data && !error && <p className="text-sm text-slate-500">بنحمّل سجل التذاكر…</p>}
    {data?.emailConfigured === false && <p className="text-xs text-amber-800 bg-amber-50 rounded-xl p-3">البريد غير متصل حالياً. التذاكر بتتحفظ، ويمكن إعادة إرسال التذكرة على الإيميل بعد توصيل البريد.</p>}
    {data?.claims.length === 0 && <p className="text-sm text-slate-500">لسه مفيش تذاكر هدايا مستلمة.</p>}
    {data?.claims.map(claim => {
      const ticketCode = claim.ticketCode || `SH-${String(claim.id || '').slice(0, 8).toUpperCase()}`;
      return <article key={claim.id} className="rounded-2xl border-2 border-pink-200 bg-white overflow-hidden shadow-2xs text-sm text-slate-700">
        <div className="px-4 py-2.5 bg-gradient-to-r from-pink-50 via-rose-50 to-purple-50 border-b-2 border-dashed border-pink-200 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-black text-pink-700">
            <Ticket className="w-3.5 h-3.5" />
            <span>تذكرة هدية رسمية</span>
          </span>
          <span className="text-xs font-bold text-purple-700 bg-white px-2 py-0.5 rounded-lg border border-pink-200" dir="ltr">
            #{ticketCode}
          </span>
        </div>
        <div className="p-4 space-y-2">
          <h4 className="font-black text-slate-800 text-base">{claim.title}</h4>
          {claim.description && <p className="text-xs text-slate-500 leading-relaxed">{claim.description}</p>}
          <p className="text-xs font-bold text-pink-700">
            {claim.kind === 'wheel' ? 'هدية عجلة الحظ 🎡' : `مكافأة بالنقاط • خُصم ${claim.cost} نقطة`} • الرصيد بعد الاستلام: {claim.pointsAfter}
          </p>
          <p className="text-xs text-slate-500">{new Date(claim.claimedAt).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}</p>
          <details>
            <summary className="cursor-pointer text-pink-700 font-bold text-xs">عملت إيه عشان تستحق الهدية؟</summary>
            <ul className="list-disc ps-5 mt-2 space-y-1 text-xs">{claim.activities.map((item, index) => <li key={index}>
              {item.label} {item.points > 0 && `(${item.points} نقطة)`}
              {item.context?.title && <span> — {item.context.title}</span>}
              {item.context?.detail && <p className="text-slate-500 whitespace-pre-wrap">{item.context.detail}</p>}
            </li>)}</ul>
            <p className="text-xs mt-2 break-all text-slate-500">رقم الاستلام: {claim.id}</p>
          </details>
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-pink-100">
            <p className={`text-xs font-bold ${claim.emailStatus === 'sent' ? 'text-emerald-700' : 'text-amber-800'}`}>
              {claim.emailStatus === 'sent' ? 'اترسلت تذكرة الهدية لإيميل شيري ونسخة لطارق 🎟️💌' : 'التذكرة محفوظة • إرسال البريد لم يكتمل بعد'}
            </p>
            {claim.emailStatus !== 'sent' && <button disabled={Boolean(busy)} onClick={() => void retry(claim.id)} className="text-xs font-bold text-pink-700 underline disabled:opacity-50">{busy === claim.id ? 'جاري الإرسال…' : 'إعادة إرسال التذكرة بالإيميل'}</button>}
          </div>
        </div>
      </article>;
    })}
    {data?.claims.length === 100 && <p className="text-xs text-slate-500">معروض أحدث ١٠٠ تذكرة.</p>}
  </section>;
}
