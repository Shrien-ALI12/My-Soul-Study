import React from 'react';

export default function SourceQuestionIndex({ study, onStart }) {
  return <section aria-label="فصول أسئلة Smith" className="glass-card rounded-2xl border border-pink-200 p-4 space-y-4">
    <h4 className="font-black text-pink-700">اختاري الفصل وابدئي الحل</h4>
    <p className="text-xs leading-relaxed text-slate-600">الأسئلة التطبيقية متاحة في قاعة المقالي بنفس نظام الكتابة وتصوير الحل وحفظ التقدم. بعد المحاولة، قارني برسومات دليل الحلول. المراجعة هنا ذاتية من المصدر.</p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {study.chapters.map(chapter => <button key={chapter.number} type="button" onClick={() => onStart(String(chapter.number))} className="min-w-0 rounded-xl border border-pink-200 bg-white p-3 text-right hover:bg-pink-50 space-y-1">
        <span lang="en" dir="ltr" className="block text-left text-sm font-bold break-words">{chapter.number}. {chapter.title}</span>
        <span className="block text-xs text-slate-500">{chapter.count} سؤالًا • عرض الأسئلة ثم كشف الحل</span>
      </button>)}
    </div>
  </section>;
}
