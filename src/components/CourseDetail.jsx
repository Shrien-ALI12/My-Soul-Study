import { trackActivity } from '../services/auditService.js';
import React, { useState, useEffect } from 'react';
import { ArrowRight, FileText, HelpCircle, Sparkles, ExternalLink, BookOpen, Award, Camera, CheckCircle2 } from 'lucide-react';
import PdfViewer from './PdfViewer.jsx';
import FlashcardsView from './FlashcardsView.jsx';
import QuizView from './QuizView.jsx';
import FormattedMessage from './FormattedMessage.jsx';
import DoctorExamModal from './DoctorExamModal.jsx';
import DoctorEssayExamModal from './DoctorEssayExamModal.jsx';
import { getFileResource } from '../services/fileResources.js';
import { getFileStudy } from '../services/catalogService.js';
import { StudyRoadmap, StudySections } from './StudyRoadmap.jsx';
import FileStudyPlan from './FileStudyPlan.jsx';
import SourceQuestionIndex from './SourceQuestionIndex.jsx';
import { loadActiveExamSession } from '../services/examProgressService.js';

export default function CourseDetail({ course, onBack, onEarnPoints, onAskChatbot, isSplitView, onToggleSplitView, onLectureChange, autoOpenExam = false, onExamClose }) {
  const files = course.lectures || [];
  const savedExamForDoctor = (() => {
    const saved = loadActiveExamSession();
    return saved && saved.doctorId === course.id ? saved : null;
  })();
  const [selectedId, setSelectedId] = useState(() => {
    if (savedExamForDoctor?.lectureId && files.some(f => f.id === savedExamForDoctor.lectureId)) {
      return savedExamForDoctor.lectureId;
    }
    return files[0]?.id || null;
  });
  const [activeTab, setActiveTab] = useState('file');
  const [isExamOpen, setIsExamOpen] = useState(Boolean(autoOpenExam || savedExamForDoctor));
  const [examQuestionType, setExamQuestionType] = useState(savedExamForDoctor?.questionType || 'mcq');
  const [isEssayExamOpen, setIsEssayExamOpen] = useState(false);
  const [examChapter, setExamChapter] = useState('all');

  useEffect(() => {
    if (autoOpenExam) {
      setIsExamOpen(true);
    }
  }, [autoOpenExam]);
  const selectedFile = files.find(file => file.id === selectedId) || files[0] || null;
  const study = getFileStudy(course, selectedFile);
  const questions = study?.questions || [];
  const cards = study?.flashcards || [];
  useEffect(() => { onLectureChange?.(selectedFile); if (selectedFile) trackActivity("file_view", { doctor: course.nameAr, file: selectedFile.title, fileId: selectedFile.id, url: selectedFile.viewUrl || selectedFile.url || (selectedFile.pdfUrl?.startsWith("http") ? selectedFile.pdfUrl : undefined) }); }, [selectedFile, onLectureChange]);
  const selectFile = file => { setSelectedId(file.id); setActiveTab('file'); };
  const tabs = [
    ['file', 'عرض الملف', FileText],
    ['study', 'مذاكرة الملف والكروت', Sparkles],
    ['exam', 'قاعة الامتحانات 📝', Award]
  ];

  const isHanyDoctor = course.id === 'doc-hany' || course.nameAr.includes('هاني');
  const isWagdyDoctor = course.id === 'doc-fandij';
  const hasEssayExam = (study?.essayQuestions?.length || 0) > 0;
  const openStudyFile = file => {
    setSelectedId(file.id);
    setActiveTab('study');
    requestAnimationFrame(() => document.querySelector('.lecture-viewer')?.scrollIntoView({ block: 'start' }));
  };

  const handleTabClick = (tabId) => {
    trackActivity('action', { action: 'study_section_opened', doctor: course.nameAr, file: selectedFile?.title, section: tabs.find(tab => tab[0] === tabId)?.[1] || tabId });
    setActiveTab(tabId);
  };

  return (
    <div className="min-w-0 space-y-5">
      <header className="glass-card rounded-3xl p-4 sm:p-7 border border-pink-200">
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-pink-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 mb-4"><ArrowRight className="h-4 w-4" />الرجوع لكل الدكاترة</button>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-pink-600 mb-1">ملفات ومحاضرات الدكتور</p>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-800">{course.nameAr}</h2>
            <p className="text-sm text-slate-500 mt-2">اختاري الملف، وبعده افتحي مذاكرته أو أسئلته الخاصة به.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsExamOpen(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white px-4 py-2 text-xs sm:text-sm font-black shadow-md shadow-pink-200 hover:shadow-lg hover:opacity-95 transition-all"
            >
              <Award className="h-4 w-4" />
              <span>قاعة امتحانات {course.nameAr} 📝</span>
            </button>
            {course.driveFolderUrl && (
              <a href={course.driveFolderUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-pink-200 bg-pink-50 px-3 py-2 text-xs font-bold text-pink-700">
                <ExternalLink className="h-4 w-4" />مجلد الدكتور على درايف
              </a>
            )}
          </div>
        </div>
      </header>

      {(isWagdyDoctor || files.some(file => file.study?.studyPlan)) && <StudyRoadmap files={files} selectedFile={selectedFile} study={study} onSelect={openStudyFile} doctorLabel={isWagdyDoctor ? 'دكتور وجدي' : course.nameAr} />}
      {/* Doctor Hany Ibrahim Guidance & Roadmap Banner */}
      {isHanyDoctor && (
        <div className="rounded-3xl p-5 sm:p-7 bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white shadow-xl shadow-pink-200/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/20 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-white/20 rounded-xl backdrop-blur-md">🌟</span>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-pink-200 block">دكتور مكتمل 100% حالياً</span>
                <h3 className="text-lg sm:text-xl font-black">أ.د/ هاني إبراهيم — الكيمياء الفراغية (Stereochemistry 1)</h3>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-bold backdrop-blur-md">
              19 صفحة • 100 سؤال MCQ • 20 كارت ذكي
            </span>
          </div>

          <p className="text-xs sm:text-sm text-pink-50 leading-relaxed font-medium">
            يا دكتورة قلبي شيري 💍❤️، دكتور هاني هو أول دكتور تم تجهيزه بالكامل بنسبة 100% بكل تفاصيله الأكاديمية عشان تمشي خطوة بخطوة وتوصلي لأعلى امتياز بسهولة ويقين!
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
            {/* What is available */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 space-y-2">
              <span className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                <span>📦</span> إيه اللي متاح ليكي عند د/ هاني دلوقتي؟
              </span>
              <ul className="text-xs space-y-1.5 text-white/90">
                <li className="flex items-start gap-1.5">
                  <span className="text-pink-300 font-bold">•</span>
                  <span><strong>ملف PDF الأصلي:</strong> عارض سريع وواضح للمحاضرة كاملة (19 صفحة).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-pink-300 font-bold">•</span>
                  <span><strong>مذاكرة مفصلة بـ 10 محاور:</strong> شرح دقيق عربي وإنجليزي مع رسوم المركبات الحية (Wedge-Dash, Newman, Fischer, Meso, E/Z).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-pink-300 font-bold">•</span>
                  <span><strong>20 كارت مراجعة ذكي:</strong> تلخيص سريع للمصطلحات والقوانين وقواعد CIP.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-pink-300 font-bold">•</span>
                  <span><strong>قاعة امتحانات (100 سؤال MCQ):</strong> حل فوري مع التفسير أو امتحان حقيقي بالدرجات.</span>
                </li>
              </ul>
            </div>

            {/* How to study */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 space-y-2">
              <span className="text-xs font-black text-emerald-200 flex items-center gap-1.5">
                <span>🎯</span> خطة المذاكرة المقترحة (تذاكري إزاي؟)
              </span>
              <ol className="text-xs space-y-1.5 text-white/90">
                <li className="flex items-start gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-white/20 font-bold text-[10px]">1</span>
                  <span>ابدأي بتبويب <strong>«مذاكرة الملف والكروت»</strong> واقرأي المحاور التوضيحية ورسوم المركبات.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-white/20 font-bold text-[10px]">2</span>
                  <span>قلّبي كروت المراجعة لتثبيت التعريفات وقوانين الدوران النوعي وقاعدة فيشر.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-white/20 font-bold text-[10px]">3</span>
                  <span>ألقي نظرة على تبويب <strong>«عرض الملف»</strong> لتثبيت السلايدات في الذاكرة البصرية.</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-white/20 font-bold text-[10px]">4</span>
                  <span>ادخلي <strong>«قاعة الامتحانات»</strong>: حلي تدريب فوري أولاً ثم خدي امتحان كامل بالوقت!</span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      )}

      <div className="lecture-layout grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <aside className="lecture-sidebar min-w-0 lg:col-span-4 space-y-3" aria-label="ملفات الدكتور">
          <h3 className="flex flex-wrap justify-between gap-2 text-sm font-bold text-slate-700"><span>محاضرات وملفات {course.nameAr}</span><span className="text-pink-600">{files.length} ملفات</span></h3>
          {files.length === 0 ? <div className="glass-card rounded-2xl p-5 border border-pink-200 text-sm text-slate-500">مجلد الدكتور فاضي حالياً. الملفات هتظهر هنا بعد إضافتها وربطها بالموقع.</div> : files.map((file, index) => (
            <button type="button" key={file.id} onClick={() => selectFile(file)} aria-pressed={selectedFile?.id === file.id} className={`block w-full text-right rounded-2xl p-4 border transition-colors ${selectedFile?.id === file.id ? 'border-pink-500 bg-pink-50 shadow-sm' : 'border-pink-200 bg-white hover:bg-pink-50/50'}`}>
              <span className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs"><span className="font-bold text-pink-600">{getFileResource(file).fileType}</span><span className="text-slate-400">{file.date}</span></span>
              <span className="block text-sm font-bold text-slate-800 leading-relaxed">{isWagdyDoctor ? `${index + 1}. ` : ''}{file.title}</span>
              <span className="block text-xs text-pink-600 mt-2">{selectedFile?.id === file.id ? 'الملف المفتوح حالياً' : 'افتحي الملف ومذاكرته ←'}</span>
            </button>
          ))}
        </aside>

        <section className="lecture-viewer min-w-0 lg:col-span-8 space-y-4 scroll-mt-24" aria-label="الملف ومذاكرته">
          {selectedFile && <div className="rounded-2xl border border-pink-200 bg-white p-4"><p className="text-xs font-bold text-pink-600 mb-1">بتذاكري دلوقتي ملف:</p><h3 className="text-base font-bold text-slate-800">{selectedFile.title}</h3></div>}
          {selectedFile && <div className="course-tabs flex items-stretch p-1.5 glass-card rounded-2xl border border-pink-200" aria-label="أقسام الملف">
            {tabs.map(([id, label, Icon]) => (
              <button 
                type="button" 
                key={id} 
                onClick={() => handleTabClick(id)} 
                aria-pressed={activeTab === id} 
                className={`flex-1 min-w-0 rounded-xl py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                  activeTab === id ? 'bg-pink-500 text-white shadow-sm' : 'text-slate-600 hover:bg-pink-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>}
          {(!selectedFile || activeTab === 'file') && <PdfViewer key={selectedFile?.id || 'empty'} lecture={selectedFile} doctorName={course.nameAr} isSplitView={isSplitView} onToggleSplitView={onToggleSplitView} />}
          {selectedFile && activeTab === 'study' && <div key={selectedFile.id} className="space-y-5">
            {study?.studyPlan && <FileStudyPlan study={study} onOpenPdf={() => setActiveTab('file')} onStartExam={type => { setExamQuestionType(type); setIsExamOpen(true); }} />}
            {study?.sections?.length ? <StudySections study={study} /> : <div className="glass-card rounded-2xl p-4 sm:p-6 border border-pink-200"><h4 className="font-bold text-pink-700 flex items-center gap-2 mb-3"><BookOpen className="h-4 w-4" />ملخص الملف</h4>{study?.summary ? <FormattedMessage text={study.summary} /> : <p className="text-sm text-slate-500">لم يُضف ملخص لهذا الملف بعد.</p>}{study?.sourceNote && <p className="text-xs text-slate-400 mt-4 border-t border-pink-100 pt-3">{study.sourceNote}</p>}</div>}
            {study.sourceArtworkBank ? <SourceQuestionIndex study={study} onStart={chapter => { setExamChapter(chapter); setExamQuestionType('essay'); setIsExamOpen(true); }} /> : <FlashcardsView key={selectedFile.id} flashcards={cards} summaries={study.summaries} onEarnPoints={onEarnPoints} />}
          </div>}
          {selectedFile && activeTab === 'exam' && (
            <div className="glass-card rounded-3xl p-5 sm:p-8 border border-pink-200 shadow-md space-y-6">
              <div className="text-center space-y-1">
                <span className="text-xs font-bold text-pink-600 bg-pink-100 px-3 py-1 rounded-full">
                  قاعات الامتحانات المتخصصة 🌸
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800">
                  قاعة امتحانات {course.nameAr}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
                  اختاري نوع الامتحان المناسب لمذاكرتك لمحاضرة {selectedFile.title}:
                </p>
              </div>

              {isHanyDoctor || hasEssayExam ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 max-w-4xl mx-auto text-right">
                  {/* Option 1: 100 MCQs */}
                  {questions.length > 0 && <div className="p-5 rounded-3xl bg-white border-2 border-pink-100 hover:border-pink-300 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4">
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-600 text-white flex items-center justify-center shadow-xs">
                        <Award className="w-6 h-6" />
                      </div>
                      <span className="inline-block text-[11px] font-bold text-pink-700 bg-pink-50 px-2.5 py-0.5 rounded-lg border border-pink-100">
                        {questions.length} سؤال اختيار من متعدد
                      </span>
                      <h4 className="text-base font-black text-slate-800">
                        امتحان MCQ للمحاضرة 🏆
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        تدريب على محاور الملف مع التفسير بالعربي والإنجليزي • تدريب فوري أو امتحان مؤقت، وتنقّل بين الأسئلة.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExamQuestionType('mcq');
                        setIsExamOpen(true);
                      }}
                      className="w-full py-3 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all flex items-center justify-center gap-2"
                    >
                      <Award className="w-4 h-4" />
                      <span>دخول قاعة MCQ ({questions.length} سؤال) 🚀</span>
                    </button>
                  </div>}

                  {/* Option 2: 30 Essay & Mechanisms with AI Camera Grading */}
                  <div className="p-5 rounded-3xl bg-gradient-to-br from-purple-50/70 via-pink-50/50 to-white border-2 border-purple-200 hover:border-purple-400 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden">
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 text-white text-[10px] font-black shadow-xs">
                        {study.sourceArtworkBank ? 'حلول المصدر الأصلي' : 'حصري • تصحيح ذكي 📸'}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-600 text-white flex items-center justify-center shadow-xs">
                        <Camera className="w-6 h-6" />
                      </div>
                      <span className="inline-block text-[11px] font-bold text-purple-700 bg-purple-100/70 px-2.5 py-0.5 rounded-lg border border-purple-200">
                        {study?.essayQuestions?.length || 0} سؤال مقالي وتطبيقي
                      </span>
                      <h4 className="text-base font-black text-slate-800">
                        امتحان المقالي والورقة والقلم ✍️🔬
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {study.sourceArtworkBank ? 'حلي السؤال أو صوّري إجابتك، ثم قارني بالحل الأصلي ورسوماته. اختاري فصلًا أو كل الفصول؛ التقدم محفوظ.' : 'اكتبي حلك أو صوّريه • قارنيه بنموذج إجابة تدريبي عربي وإنجليزي وميزان 5 درجات، أو استخدمي التصحيح الذكي عند تهيئة الخدمة.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setExamChapter('all');
                        setExamQuestionType('essay');
                        setIsExamOpen(true);
                      }}
                      className="w-full py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-rose-600 to-pink-600 hover:opacity-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-purple-200 transition-all flex items-center justify-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      <span>{study.sourceArtworkBank ? 'دخول قاعة المقالي والمراجعة' : 'دخول قاعة المقالي والتصحيح بالكاميرا 📸✨'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExamQuestionType('mcq');
                      setIsExamOpen(true);
                    }}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white font-black text-sm sm:text-base shadow-lg shadow-pink-200 hover:shadow-xl hover:opacity-95 transition-all inline-flex items-center gap-2"
                  >
                    <Award className="w-5 h-5" />
                    <span>دخول قاعة الامتحان واختيار المود الآن 🚀</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {isExamOpen && <DoctorExamModal
        isOpen={isExamOpen}
        onClose={() => {
          setIsExamOpen(false);
          onExamClose?.();
        }}
        doctor={course}
        initialQuestionType={examQuestionType}
        initialLectureId={selectedFile?.id || 'all'}
        initialChapter={examChapter}
        onEarnPoints={onEarnPoints}
        onAskChatbot={onAskChatbot}
      />}
    </div>
  );
}
