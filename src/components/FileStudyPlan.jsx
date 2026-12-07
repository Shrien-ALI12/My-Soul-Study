import React from 'react';
import { BookOpen, Award, FileText, CheckCircle2 } from 'lucide-react';

export default function FileStudyPlan({ study, onOpenPdf, onStartExam }) {
  const plan = study.studyPlan;
  if (!plan) return null;
  const target = Math.ceil(study.questions.length * 0.8);
  return <section aria-label="خطة مذاكرة الملف المختار" className="glass-card rounded-2xl border border-pink-200 p-4 sm:p-6 space-y-5">
    <header className="space-y-2">
      <p className="text-xs font-bold text-pink-600">خطة خاصة بالملف المفتوح • {plan.sessions.length} مراحل</p>
      <h4 className="text-lg font-black text-slate-800">تذاكري {study.title} إزاي؟</h4>
      <p className="text-sm text-slate-700 leading-relaxed">{plan.focus}</p>
      <p className="text-xs text-slate-500 leading-relaxed">ابدئي بجلسة <bdi dir="ltr" className="whitespace-nowrap">40–50</bdi> دقيقة وراحة 10 دقائق. وزعي المراحل على وقتك، وخدي أكتر من جلسة للمرحلة لو احتجتي. اقرئي العربي، ثم الإنجليزي، وبعدها اشرحي الفكرة بصوتك بالعربي واكتبي المصطلح أو القانون بالإنجليزي.</p>
      <button type="button" onClick={onOpenPdf} className="inline-flex items-center gap-2 min-h-11 px-3 rounded-xl border border-pink-200 text-pink-700 text-xs font-bold"><FileText className="w-4 h-4" />{study.pageLabel === 'شريحة' ? 'بصي على العرض الأصلي الأول' : 'بصي على PDF الأصلي الأول'}</button>
    </header>
    <ol className="space-y-3">
      {plan.sessions.map((session, index) => {
        const sections = session.sections.map(number => study.sections[number - 1]);
        const topics = new Set(sections.map(section => section.title));
        const essays = study.essayQuestions.filter(question => topics.has(question.topic));
        return <li key={index} className="rounded-xl border border-pink-100 bg-white p-3 sm:p-4 space-y-2" data-study-session>
          <h5 className="font-bold text-sm text-pink-700">{index + 1}. {session.title}</h5>
          <p className="text-xs text-slate-500">المحاور: {session.sections.join('، ')}</p>
          <p className="text-sm text-slate-700 leading-relaxed">{session.task}</p>
          <p className="text-xs text-slate-600 leading-relaxed">بعد الشرح: اقفلي الملخص وأعيدي حل الأمثلة، ثم راجعي كروت المحاور دي. من قاعة المقالي، حلي الأسئلة بأرقام <bdi dir="ltr" className="whitespace-nowrap">{essays[0].question_number}–{essays.at(-1).question_number}</bdi> قبل كشف النموذج، وقارني كل نقطة من الخمس.</p>
          <p className="text-xs text-slate-600 leading-relaxed"><strong className="text-pink-700">علامة إنك فهمتي: </strong>{session.recall}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a href={`#${sections[0].id}`} className="inline-flex items-center gap-1.5 min-h-10 px-3 rounded-lg bg-pink-50 text-pink-700 text-xs font-bold"><BookOpen className="w-3.5 h-3.5" />ابدئي شرح المرحلة</a>
            <button type="button" onClick={() => onStartExam('essay')} className="min-h-10 px-3 rounded-lg border border-pink-200 text-pink-700 text-xs font-bold">افتحي مقالي الملف</button>
          </div>
        </li>;
      })}
    </ol>
    <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 space-y-3">
      <h5 className="font-bold text-purple-800 text-sm">بعد ما تخلصي الشرح: التدريب ثم الاختبار</h5>
      <ol className="list-decimal pr-5 text-xs text-slate-700 leading-relaxed space-y-2">
        <li>افتحي MCQ واختاري 10 أسئلة و«مود التدريب والمراجعة الفورية». جاوبي أولاً، ثم اقرئي التفسير بالعربي والإنجليزي وارجعي لصفحة أي نقطة وقفتك.</li>
        <li>بعد مراجعة الأخطاء، اختاري «كل الأسئلة المتاحة» و«مود الامتحان الحقيقي». حلي الملف كاملاً دون كشف الحل، وفعّلي قياس الوقت لو حبيتي.</li>
        <li>اختاري 5 أسئلة مقالي من محاور مختلفة. اكتبي حلك أو صوّريه، ثم قارني بالنموذج وميزان 5 درجات؛ التصحيح الذاتي بالنقاط متاح حتى من غير خدمة التصحيح الذكي.</li>
        <li>اكتبي سجل أخطاء: السؤال، سبب الغلط، القاعدة الصحيحة ومثال جديد. في اليوم التالي أعيدي الأسئلة الغلط من الذاكرة، وبعد 3 أيام اعملي مراجعة قصيرة للكروت والقوانين.</li>
      </ol>
      <button type="button" onClick={() => onStartExam('mcq')} className="inline-flex items-center gap-2 min-h-11 px-4 rounded-xl bg-pink-600 text-white text-xs font-bold"><Award className="w-4 h-4" />ابدئي تدريب MCQ للملف</button>
    </div>
    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-3">
      <h5 className="font-bold text-emerald-800 text-sm">إمتى تبقي مطمئنة على الملف؟</h5>
      <p className="text-xs text-slate-700 leading-relaxed">استهدفي <bdi dir="ltr">80%</bdi> على الأقل في اختبار الملف: <bdi dir="ltr" className="whitespace-nowrap">{target}/{study.questions.length}</bdi> أو أكتر، مع فهم السبب. وفي الخمسة المقالي استهدفي <bdi dir="ltr" className="whitespace-nowrap">4/5</bdi> لكل سؤال، وصححي النقاط الناقصة. لو محتاجة تثبيت، ارجعي للمحور المرتبط بالغلط ثم جربي بعد فاصل.</p>
      <ul className="space-y-2">{plan.checkpoints.map(point => <li key={point} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed"><CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700 mt-0.5" /><span>{point}</span></li>)}</ul>
    </div>
  </section>;
}
