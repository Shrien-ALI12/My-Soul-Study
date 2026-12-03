import React, { useEffect, useState } from 'react';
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
    try { const result = await retryRewardEmail(id); await load(); if (result.emailStatus !== 'sent') setError('لسه البريد ما أكدش الإرسال. الاستلام محفوظ؛ حاولي لاحقاً.'); }
    catch (error) { setError(error.message); }
    finally { setBusy(''); }
  };
  return <section className="space-y-3 mt-6" aria-label="سجل استلام المكافآت">
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-black text-slate-800">{admin ? 'الهدايا والمكافآت المستلمة وأسباب استحقاقها 🎁' : 'مكافآتك المستلمة 🎁'}</h3>
      <button onClick={load} className="text-xs text-pink-700 font-bold">تحديث</button>
    </div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    {!data && !error && <p className="text-sm text-slate-500">بنحمّل سجل الاستلام…</p>}
    {data?.emailConfigured === false && <p className="text-xs text-amber-800 bg-amber-50 rounded-xl p-3">البريد غير متصل حالياً. الاستلام بيتحفظ، ويمكن إعادة إرسال التأكيد بعد توصيل البريد.</p>}
    {data?.claims.length === 0 && <p className="text-sm text-slate-500">لسه مفيش مكافآت مستلمة.</p>}
    {data?.claims.map(claim => <article key={claim.id} className="rounded-2xl border border-pink-100 bg-white p-4 space-y-2 text-sm text-slate-700">
      <h4 className="font-bold">{claim.title}</h4>
      <p className="text-xs">{claim.kind === 'wheel' ? 'هدية عجلة الحظ' : `مكافأة بالنقاط • خُصم ${claim.cost} نقطة`} • الرصيد بعد الاستلام: {claim.pointsAfter}</p>
      <p className="text-xs text-slate-500">{new Date(claim.claimedAt).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' })}</p>
      <details>
        <summary className="cursor-pointer text-pink-700 font-bold">عملت إيه عشان تستحق المكافأة؟</summary>
        <ul className="list-disc ps-5 mt-2 space-y-1 text-xs">{claim.activities.map((item, index) => <li key={index}>
          {item.label} {item.points > 0 && `(${item.points} نقطة)`}
          {item.context?.title && <span> — {item.context.title}</span>}
          {item.context?.detail && <p className="text-slate-500 whitespace-pre-wrap">{item.context.detail}</p>}
        </li>)}</ul>
        <p className="text-xs mt-2 break-all">رقم الاستلام: {claim.id}</p>
      </details>
      <p className={`text-xs font-bold ${claim.emailStatus === 'sent' ? 'text-emerald-700' : 'text-amber-800'}`}>
        {claim.emailStatus === 'sent' ? 'اترسل تأكيد الاستلام لشيري ونسخة لطارق 💌' : 'الاستلام محفوظ • تأكيد البريد لم يكتمل بعد'}
      </p>
      {claim.emailStatus !== 'sent' && <button disabled={Boolean(busy)} onClick={() => void retry(claim.id)} className="text-xs font-bold text-pink-700 underline disabled:opacity-50">{busy === claim.id ? 'جاري الإرسال…' : 'إعادة إرسال تأكيد البريد'}</button>}
    </article>)}
    {data?.claims.length === 100 && <p className="text-xs text-slate-500">معروض أحدث ١٠٠ استلام.</p>}
  </section>;
}
