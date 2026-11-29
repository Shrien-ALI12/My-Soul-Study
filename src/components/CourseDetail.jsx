import React, { useState, useEffect } from 'react';
import { ArrowRight, FileText, HelpCircle, Sparkles, ExternalLink, BookOpen, Award } from 'lucide-react';
import PdfViewer from './PdfViewer.jsx';
import FlashcardsView from './FlashcardsView.jsx';
import QuizView from './QuizView.jsx';
import FormattedMessage from './FormattedMessage.jsx';
import DoctorExamModal from './DoctorExamModal.jsx';
import { getFileResource } from '../services/fileResources.js';
import { getFileStudy } from '../services/catalogService.js';

export default function CourseDetail({ course, onBack, onEarnPoints, onAskChatbot, isSplitView, onToggleSplitView, onLectureChange, autoOpenExam = false }) {
  const files = course.lectures || [];
  const [selectedId, setSelectedId] = useState(files[0]?.id || null);
  const [activeTab, setActiveTab] = useState('file');
  const [isExamOpen, setIsExamOpen] = useState(Boolean(autoOpenExam));

  useEffect(() => {
    if (autoOpenExam) {
      setIsExamOpen(true);
    }
  }, [autoOpenExam]);
  const selectedFile = files.find(file => file.id === selectedId) || files[0] || null;
  const study = getFileStudy(course, selectedFile);
  const questions = study?.questions || [];
  const cards = study?.flashcards || [];
  useEffect(() => { onLectureChange?.(selectedFile); }, [selectedFile, onLectureChange]);
  const selectFile = file => { setSelectedId(file.id); setActiveTab('file'); };
  const tabs = [['file', 'عرض الملف', FileText], ['study', 'مذاكرة الملف', Sparkles], ['quiz', 'أسئلة الملف', HelpCircle]];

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

      <div className="lecture-layout grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <aside className="lecture-sidebar min-w-0 lg:col-span-4 space-y-3" aria-label="ملفات الدكتور">
          <h3 className="flex flex-wrap justify-between gap-2 text-sm font-bold text-slate-700"><span>محاضرات وملفات {course.nameAr}</span><span className="text-pink-600">{files.length} ملفات</span></h3>
          {files.length === 0 ? <div className="glass-card rounded-2xl p-5 border border-pink-200 text-sm text-slate-500">مجلد الدكتور فاضي حالياً. الملفات هتظهر هنا بعد إضافتها وربطها بالموقع.</div> : files.map(file => (
            <button type="button" key={file.id} onClick={() => selectFile(file)} aria-pressed={selectedFile?.id === file.id} className={`block w-full text-right rounded-2xl p-4 border transition-colors ${selectedFile?.id === file.id ? 'border-pink-500 bg-pink-50 shadow-sm' : 'border-pink-200 bg-white hover:bg-pink-50/50'}`}>
              <span className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs"><span className="font-bold text-pink-600">{getFileResource(file).fileType}</span><span className="text-slate-400">{file.date}</span></span>
              <span className="block text-sm font-bold text-slate-800 leading-relaxed">{file.title}</span>
              <span className="block text-xs text-pink-600 mt-2">{selectedFile?.id === file.id ? 'الملف المفتوح حالياً' : 'افتحي الملف ومذاكرته ←'}</span>
            </button>
          ))}
        </aside>

        <section className="lecture-viewer min-w-0 lg:col-span-8 space-y-4" aria-label="الملف ومذاكرته">
          {selectedFile && <div className="rounded-2xl border border-pink-200 bg-white p-4"><p className="text-xs font-bold text-pink-600 mb-1">بتذاكري دلوقتي ملف:</p><h3 className="text-base font-bold text-slate-800">{selectedFile.title}</h3></div>}
          {selectedFile && <div className="course-tabs flex items-stretch p-1.5 glass-card rounded-2xl border border-pink-200" aria-label="أقسام الملف">
            {tabs.map(([id, label, Icon]) => <button type="button" key={id} onClick={() => setActiveTab(id)} aria-pressed={activeTab === id} className={`flex-1 min-w-0 rounded-xl py-2.5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 ${activeTab === id ? 'bg-pink-500 text-white shadow-sm' : 'text-slate-600 hover:bg-pink-50'}`}><Icon className="h-4 w-4" /><span>{label}</span></button>)}
          </div>}
          {(!selectedFile || activeTab === 'file') && <PdfViewer key={selectedFile?.id || 'empty'} lecture={selectedFile} doctorName={course.nameAr} isSplitView={isSplitView} onToggleSplitView={onToggleSplitView} />}
          {selectedFile && activeTab === 'study' && <div key={selectedFile.id} className="space-y-5">
            <div className="glass-card rounded-2xl p-4 sm:p-6 border border-pink-200"><h4 className="font-bold text-pink-700 flex items-center gap-2 mb-3"><BookOpen className="h-4 w-4" />ملخص الملف</h4>{study?.summary ? <FormattedMessage text={study.summary} /> : <p className="text-sm text-slate-500">لم يُضف ملخص لهذا الملف بعد.</p>}{study?.sourceNote && <p className="text-xs text-slate-400 mt-4 border-t border-pink-100 pt-3">{study.sourceNote}</p>}</div>
            <FlashcardsView key={selectedFile.id} flashcards={cards} summaries={study.summaries} onEarnPoints={onEarnPoints} />
          </div>}
          {selectedFile && activeTab === 'quiz' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-pink-50 via-rose-50 to-purple-50 border border-pink-200 shadow-xs">
                <div className="text-xs sm:text-sm text-slate-700">
                  <span className="font-black text-pink-700 block sm:inline ml-1">جاهزة لتجربة الامتحان الشامل والمخصص؟ 🎓</span>
                  تقدري تفتحي قاعة الامتحانات المخصصة مع خيارات الوقت ومود التدريب ومود الامتحان الحقيقي!
                </div>
                <button
                  type="button"
                  onClick={() => setIsExamOpen(true)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 text-white text-xs font-bold shadow-sm hover:opacity-95 transition-all"
                >
                  دخول قاعة امتحانات {course.nameAr} 📝
                </button>
              </div>
              <QuizView key={selectedFile.id} questions={questions} courseTitle={`${course.nameAr} — ${selectedFile.title}`} onEarnPoints={onEarnPoints} onAskChatbot={onAskChatbot} />
            </div>
          )}
        </section>
      </div>

      <DoctorExamModal
        isOpen={isExamOpen}
        onClose={() => setIsExamOpen(false)}
        doctor={course}
        onEarnPoints={onEarnPoints}
        onAskChatbot={onAskChatbot}
      />
    </div>
  );
}
