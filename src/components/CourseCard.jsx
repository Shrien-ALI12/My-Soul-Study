import React from 'react';
import { Users, FileText, HelpCircle, Sparkles, ChevronLeft, Award } from 'lucide-react';

export default function CourseCard({ course, onSelectCourse }) {
  const count = course.lectures?.length || 0;
  return (
    <article className="glass-card min-w-0 rounded-3xl p-4 sm:p-6 border border-pink-200/70 flex flex-col justify-between gap-5 hover:shadow-lg transition-shadow">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100 text-pink-600"><Users className="h-6 w-6" /></div>
          <span className="rounded-full border border-pink-200 bg-white px-3 py-1 text-xs font-bold text-pink-700">{count} ملفات</span>
        </div>
        <h3 className="text-lg sm:text-xl font-black text-slate-800 mb-2">{course.nameAr}</h3>
        <p className="text-sm leading-relaxed text-slate-500">
          {count ? 'محاضرات الدكتور، ومع كل ملف ملخصه وكروت مراجعته وأسئلته.' : 'مجلد الدكتور موجود على درايف، ولم تُضف إليه ملفات بعد.'}
        </p>
      </div>
      <div>
        <div className="grid grid-cols-3 gap-2 mb-4 text-center text-xs">
          {[[FileText, count, 'ملفات'], [Sparkles, course.flashcards?.length || 0, 'كروت مراجعة'], [HelpCircle, course.questions?.length || 0, 'أسئلة']].map(([Icon, number, label]) => (
            <div key={label} className="rounded-xl bg-pink-50 p-2"><Icon className="h-4 w-4 mx-auto text-pink-500 mb-1" /><strong className="block text-pink-700">{number}</strong><span className="text-slate-500">{label}</span></div>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => onSelectCourse(course)} className="flex-1 min-h-11 flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-400 px-3 py-2.5 text-xs sm:text-sm font-bold text-white hover:from-pink-600 hover:to-rose-500 shadow-sm transition-all">
            <span>المحاضرات</span><ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onSelectCourse(course, true)} className="min-h-11 flex items-center justify-center gap-1.5 rounded-xl border border-pink-300 bg-gradient-to-r from-pink-50 to-purple-50 px-3 py-2.5 text-xs sm:text-sm font-bold text-pink-700 hover:bg-pink-100 transition-all shadow-xs" title={`دخول قاعة امتحانات ${course.nameAr}`}>
            <Award className="h-4 w-4 text-pink-600" />
            <span>الامتحان 📝</span>
          </button>
        </div>
      </div>
    </article>
  );
}
