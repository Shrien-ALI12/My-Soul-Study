import React, { useEffect, useState } from 'react';
import { LayoutDashboard, History, Gift, Mail, FileText, Upload, Plus, Sparkles, Mic, Bot, Heart, RotateCcw, ArrowLeft, RefreshCw } from 'lucide-react';
import { apiRequest } from '../services/apiClient.js';
import { getEmailServerStatus } from '../services/emailService.js';
import { describeAuditEvent } from '../services/auditPresentation.js';

const groups = [
  { label: 'المتابعة', items: [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'activity', label: 'سجل النشاط والتغييرات', icon: History },
    { id: 'rewards', label: 'الهدايا والمكافآت المستلمة', icon: Gift },
    { id: 'emails', label: 'رسائل الإيميل لشيرين', icon: Mail }
  ] },
  { label: 'المحتوى الدراسي', items: [
    { id: 'pdf', label: 'إضافة ملف للدكتور', icon: FileText },
    { id: 'json-questions', label: 'رفع أسئلة JSON', icon: Upload },
    { id: 'manual-question', label: 'إضافة سؤال يدوي', icon: Plus },
    { id: 'summary', label: 'إضافة كبسولة / كارت', icon: Sparkles },
    { id: 'voice-notes', label: 'تسجيلات وفويسات طارق', icon: Mic }
  ] },
  { label: 'الإعدادات', items: [{ id: 'ai-settings', label: 'إعدادات الذكاء الاصطناعي', icon: Bot }] }
];
const tabs = groups.flatMap(group => group.items);
const time = value => new Date(value).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo', dateStyle: 'medium', timeStyle: 'short' });

function Overview({ courses, voiceNotes, points, onSelect, onResetPoints, timeUntilReset }) {
  const [events, setEvents] = useState(null), [mail, setMail] = useState(null), [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true); setError('');
    const results = await Promise.allSettled([
      apiRequest('/api/audit?actor=shery&limit=5&summary=1'), getEmailServerStatus()
    ]);
    if (results[0].status === 'fulfilled') setEvents(results[0].value.events);
    else setError(results[0].reason.message);
    if (results[1].status === 'fulfilled') setMail(results[1].value);
    else setMail({ unavailable: true });
    setBusy(false);
  };
  useEffect(() => { void load(); }, []);
  return <div className="space-y-6">
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
      {[
        ['رصيد شيرين', `${points} نقطة`, 'rewards'],
        ['الدكاترة', courses.length, 'pdf'],
        ['الملفات الدراسية', courses.reduce((sum, course) => sum + (course.lectures?.length || 0), 0), 'pdf'],
        ['التسجيلات الصوتية', voiceNotes.length, 'voice-notes']
      ].map(([label, value, target]) => <button key={label} onClick={() => onSelect(target)} className="admin-stat text-right p-4 rounded-2xl border border-pink-100 bg-white hover:border-pink-300 transition-colors">
        <span className="block text-xs font-bold text-slate-500">{label}</span>
        <strong className="block text-2xl font-black text-slate-800 mt-2">{value}</strong>
      </button>)}
    </div>
    <div className="grid xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-5">
      <section className="rounded-2xl border border-pink-100 bg-white overflow-hidden min-w-0">
        <div className="flex flex-wrap gap-3 items-center justify-between p-4 border-b border-pink-100">
          <h4 className="font-black text-slate-800">آخر أنشطة شيرين</h4>
          <button disabled={busy} onClick={() => void load()} className="min-h-11 inline-flex items-center gap-2 text-xs font-bold text-pink-700 disabled:opacity-50"><RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />تحديث</button>
        </div>
        {error && <p role="alert" className="p-4 text-sm text-rose-700">{error}</p>}
        {!events && !error && <p role="status" className="p-5 text-sm text-slate-500">جاري تحميل النشاط المحفوظ…</p>}
        {events?.length === 0 && <p className="p-5 text-sm text-slate-500">لسه مفيش نشاط محفوظ لشيرين.</p>}
        <div className="divide-y divide-pink-50">{events?.map(event => <button key={event.sequence} onClick={() => onSelect('activity')} className="w-full block p-4 text-right hover:bg-pink-50/50">
          <span className="block text-sm text-slate-700 font-bold break-words">{describeAuditEvent(event)}</span>
          <span className="block text-xs text-slate-500 mt-1">{time(event.occurred_at)}</span>
        </button>)}</div>
        <button onClick={() => onSelect('activity')} className="w-full min-h-12 p-3 border-t border-pink-100 text-pink-700 font-bold text-sm inline-flex items-center justify-center gap-2">فتح سجل النشاط الكامل<ArrowLeft className="w-4 h-4" /></button>
      </section>
      <div className="space-y-4 min-w-0">
        <section className="p-5 rounded-2xl border border-pink-100 bg-white space-y-3">
          <h4 className="font-black text-slate-800">المكافآت والبريد</h4>
          <p className={`text-sm ${mail?.configured ? 'text-emerald-700' : 'text-slate-500'}`}>
            {!mail ? 'بنفحص اتصال البريد…' : mail.unavailable ? 'تعذر فحص البريد؛ افتح قسم الرسائل للمحاولة.' : mail.configured ? `البريد متصل عبر ${mail.provider === 'gmail' ? 'Gmail' : 'Resend'}` : 'خدمة البريد تحتاج إعدادات السيرفر.'}
          </p>
          <button onClick={() => onSelect('rewards')} className="w-full min-h-11 rounded-xl bg-pink-500 text-white text-sm font-bold">الهدايا والمكافآت المستلمة</button>
          <button onClick={() => onSelect('emails')} className="w-full min-h-11 rounded-xl border border-pink-200 text-pink-700 text-sm font-bold">إرسال رسائل الإيميل لشيرين</button>
        </section>
        <section className="p-5 rounded-2xl border border-pink-100 bg-white space-y-3">
          <h4 className="font-black text-slate-800">إضافة محتوى لشيرين</h4>
          <div className="grid grid-cols-2 gap-2">{['pdf', 'manual-question', 'summary', 'voice-notes'].map(id => {
            const item = tabs.find(tab => tab.id === id);
            return <button key={id} onClick={() => onSelect(id)} className="min-h-14 p-2 text-xs font-bold rounded-xl bg-pink-50 text-pink-800 hover:bg-pink-100">{item.label}</button>;
          })}</div>
        </section>
        <details className="rounded-2xl border border-pink-100 bg-white p-4 text-sm">
          <summary className="font-bold text-slate-600 cursor-pointer">دورة النقاط وإعادة الضبط</summary>
          <p className="text-xs text-slate-500 mt-3">النقاط بتتجدد كل ٨ ساعات. المتبقي: {timeUntilReset || '٨ ساعات'}.</p>
          {onResetPoints && <button onClick={() => { if (window.confirm('هل تريد تصفير نقاط شيري والبدء بدورة جديدة؟')) onResetPoints(); }} className="mt-3 min-h-11 px-3 rounded-xl border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-2"><RotateCcw className="w-4 h-4" />تصفير النقاط الآن</button>}
        </details>
      </div>
    </div>
  </div>;
}

export default function AdminWorkspace({ activeTab, onSelect, courses, voiceNotes, points, onResetPoints, timeUntilReset, onOpenMessages, children }) {
  const selected = tabs.find(item => item.id === activeTab) || tabs[0];
  const select = id => {
    onSelect(id);
    document.querySelector('.admin-content')?.scrollTo({ top: 0 });
  };
  return <div className="admin-workspace">
    <header className="admin-header">
      <div><span className="text-xs font-bold text-pink-600">لوحة تحكم طارق</span><h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-1">إدارة محتوى منصة شيري</h3></div>
      <div className="flex flex-wrap gap-2 items-center">
        {onOpenMessages && <button onClick={onOpenMessages} className="min-h-11 px-3 rounded-xl bg-pink-500 text-white text-xs font-bold">رسائل شيرين 💌</button>}
        <div className="inline-flex items-center gap-2 text-pink-700 bg-pink-50 rounded-xl px-3 py-2 text-xs font-bold"><Heart className="w-4 h-4" />رصيد شيرين: {points} نقطة</div>
      </div>
    </header>
    <div className="admin-layout">
      <aside className="admin-sidebar" aria-label="أقسام لوحة التحكم">
        <label className="admin-mobile-select text-xs font-bold text-slate-600">القسم
          <select aria-label="اختر قسم لوحة التحكم" value={activeTab} onChange={event => select(event.target.value)} className="mt-1 w-full min-h-12 p-3 bg-white rounded-xl border border-pink-200 text-slate-800">
            {groups.map(group => <optgroup key={group.label} label={group.label}>{group.items.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>)}
          </select>
        </label>
        <nav className="admin-desktop-nav space-y-5">{groups.map(group => <div key={group.label}>
          <p className="text-xs text-slate-400 font-bold mb-2 px-3">{group.label}</p>
          <div className="space-y-1">{group.items.map(({ id, label, icon: Icon }) => <button key={id} aria-current={activeTab === id ? 'page' : undefined} onClick={() => select(id)} className={`w-full min-h-11 flex gap-3 items-center rounded-xl px-3 py-2.5 text-right text-xs font-bold transition-colors ${activeTab === id ? 'bg-pink-500 text-white' : 'text-slate-600 hover:bg-pink-100'}`}><Icon className="w-4 h-4 shrink-0" />{label}</button>)}</div>
        </div>)}</nav>
      </aside>
      <main className="admin-content min-w-0" data-audit-section={`لوحة التحكم: ${selected.label}`}>
        <div className="mb-5 flex flex-wrap justify-between gap-2 items-center"><h4 className="font-black text-lg text-slate-800">{selected.label}</h4><span className="text-xs text-slate-500">المحتوى المحفوظ يظهر على كل الأجهزة</span></div>
        {activeTab === 'overview' ? <Overview {...{ courses, voiceNotes, points, onResetPoints, timeUntilReset }} onSelect={select} /> : children}
      </main>
    </div>
  </div>;
}
