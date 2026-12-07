import React from 'react';
import { BookOpen, ArrowRight, ArrowLeft } from 'lucide-react';
import FormattedMessage from './FormattedMessage.jsx';

export function StudyRoadmap({ files, selectedFile, study, onSelect, doctorLabel = 'دكتور وجدي' }) {
  const index = files.findIndex(file => file.id === selectedFile?.id);
  return <div className="glass-card rounded-2xl p-4 sm:p-6 border border-pink-200 space-y-4" aria-label={`خطة مذاكرة ${doctorLabel}`}>
    <div className="space-y-2">
      <h3 className="font-black text-lg text-pink-700">{doctorLabel} — ملف ملف وبالترتيب</h3>
      <p className="text-sm text-slate-600">ابدئي بالشرح العربي والإنجليزي والأمثلة، راجعي الكروت، ثم حلي MCQ والمقالي قبل كشف الإجابة. ترتيب الملفات للمذاكرة؛ الأصول غير مرقمة كمحاضرات رسمية.</p>
    </div>
    <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {files.map((file, position) => <li key={file.id}>
        <button type="button" onClick={() => onSelect(file)} aria-current={file.id === selectedFile?.id ? 'step' : undefined} className={`w-full h-full text-right p-3 rounded-xl border ${file.id === selectedFile?.id ? 'bg-pink-50 border-pink-500' : 'bg-white border-pink-100 hover:border-pink-300'}`}>
          <span className="block text-xs text-pink-600 font-bold mb-1">الملف {position + 1} • {file.study?.pageCount ? `${file.study.pageCount} ${file.study.pageLabel || 'صفحة'}` : file.fileType}</span>
          <span className="block text-sm font-bold text-slate-800">{file.title}</span>
          <span className="block text-xs text-slate-500 mt-2">{file.study?.questions?.length || 0} اختيار من متعدد • {file.study?.essayQuestions?.length || 0} مقالي • {file.study?.flashcards?.length || 0} كارت</span>
        </button>
      </li>)}
    </ol>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-pink-100 pt-3">
      <button type="button" disabled={index <= 0} onClick={() => onSelect(files[index - 1])} className="inline-flex items-center gap-1 min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold disabled:opacity-40"><ArrowRight className="w-4 h-4" />الملف السابق</button>
      <span className="text-xs text-slate-500">{study?.sections?.length || 0} محاور{study?.pageCount ? ` • ${study.pageCount} ${study.pageLabel || 'صفحة'} أصلية` : ''}</span>
      <button type="button" disabled={index >= files.length - 1} onClick={() => onSelect(files[index + 1])} className="inline-flex items-center gap-1 min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold disabled:opacity-40">الملف التالي<ArrowLeft className="w-4 h-4" /></button>
    </div>
  </div>;
}

export function StudySections({ study }) {
  return <div className="space-y-4">
    <nav className="glass-card p-4 rounded-2xl border border-pink-200" aria-label="فهرس محاور الملف">
      <h4 className="text-pink-700 font-bold flex items-center gap-2 mb-3"><BookOpen className="w-4 h-4" />فهرس الشرح التفصيلي</h4>
      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        {study.sections.map(section => <li key={section.id}><a href={`#${section.id}`} className="block p-2 rounded-lg text-slate-700 hover:bg-pink-50"><span className="font-bold text-pink-600">{section.number}. </span>{section.title}<span className="block text-slate-500 mt-1">ص <bdi dir="ltr">{section.pages}</bdi></span></a></li>)}
      </ol>
    </nav>
    {study.sections.map(section => <article key={section.id} id={section.id} className="glass-card rounded-2xl p-4 sm:p-6 border border-pink-200 space-y-4 scroll-mt-24" aria-label={`المحور ${section.number}`}>
      <header><p className="text-xs text-pink-600 mb-1">المحور {section.number} • {study.pageLabel || 'صفحات PDF'}: <bdi dir="ltr">{section.pages}</bdi></p><h4 className="font-black text-slate-800">{section.title}</h4></header>
      <div lang="ar" dir="rtl"><p className="text-xs font-bold text-pink-700 mb-2">الشرح بالعربي</p><FormattedMessage text={section.ar} /></div>
      <div lang="en" dir="ltr" className="text-left border-t border-pink-100 pt-3"><p className="text-xs font-bold text-pink-700 mb-2">English explanation</p><FormattedMessage text={section.en} /></div>
      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2"><p className="text-xs font-bold text-slate-700">مثال محلول / Worked example</p><FormattedMessage text={section.example} /></div>
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2"><p className="text-xs font-bold text-amber-800">خطأ شائع / Common mistake</p><FormattedMessage text={section.pitfall} /></div>
    </article>)}
    {study.coverage && <details className="glass-card rounded-2xl p-4 border border-pink-200" aria-label="خريطة تغطية المصدر">
      <summary className="cursor-pointer font-bold text-sm text-pink-700 min-h-11">خريطة المحاور والأسئلة وصفحات المصدر</summary>
      <p className="text-xs text-slate-600 leading-relaxed mt-2">كل محور له شرح وأسئلة مرتبطة بالمصدر. راجعي الرسم والجدول في الأصل مع الشرح؛ هذه خريطة مراجعة، ولا تضمن شكل امتحان الدكتور.</p>
      <ol className="mt-3 space-y-2 text-xs text-slate-700">{study.sections.map(section => <li key={section.id}><a className="underline underline-offset-4" href={`#${section.id}`}>{section.number}. {section.title}</a><span className="block mt-1 text-slate-500">{study.pageLabel || 'صفحة'} <bdi dir="ltr">{section.pages}</bdi> • {study.questions.filter(q => q.sectionId === section.id).length} اختيار • {study.essayQuestions.filter(q => q.sectionId === section.id).length} مقالي</span></li>)}</ol>
      {!!study.coverage.pageNotes.length && <ul className="mt-3 space-y-2 text-xs text-slate-500">{study.coverage.pageNotes.map(note => <li key={note.pages}>{study.pageLabel || 'صفحة'} <bdi dir="ltr">{note.pages}</bdi>: {note.reason}</li>)}</ul>}
    </details>}
    {study.retainedReview?.summary && <details className="glass-card rounded-2xl p-4 border border-pink-200" aria-label="المراجعة السابقة المحفوظة">
      <summary className="cursor-pointer font-bold text-sm text-pink-700 min-h-11">الملخص السابق محفوظ هنا</summary>
      <div className="mt-3"><FormattedMessage text={study.retainedReview.summary} /></div>
      <p className="text-xs text-slate-500 mt-3">{study.retainedReview.sourceNote}</p>
    </details>}
    {!!study.references?.length && <ul className="text-xs space-y-2 text-pink-700">{study.references.map(reference => <li key={reference.url}><a href={reference.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">{reference.title}</a></li>)}</ul>}
    <p className="text-xs text-slate-500 leading-relaxed">{study.sourceNote}</p>
  </div>;
}
