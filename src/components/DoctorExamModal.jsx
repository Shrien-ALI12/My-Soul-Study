import React, { useState, useMemo, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, Sparkles, Award, Clock, CheckCircle2, XCircle, 
  Flag, HelpCircle, ArrowRight, ArrowLeft, RotateCcw, 
  Lightbulb, Bot, BookOpen, Layers, Check, ChevronRight, ChevronLeft,
  Camera, FileText
} from 'lucide-react';
import { getFileStudy } from '../services/catalogService.js';
import { HANY_STEREO_ESSAY_QUESTIONS } from '../data/hanyStereoEssayQuestions.js';
import { sendAutomaticExamReport } from '../services/emailService.js';
import { notifyExamCompleted, trackActivity } from '../services/auditService.js';
import FormattedMessage from './FormattedMessage.jsx';
import DoctorEssayExamModal from './DoctorEssayExamModal.jsx';
import { loadActiveExamSession, saveActiveExamSession, clearActiveExamSession } from '../services/examProgressService.js';

export default function DoctorExamModal({ 
  isOpen, 
  onClose, 
  doctor, 
  initialQuestionType = 'mcq',
  initialLectureId = 'all',
  initialChapter = 'all',
  onEarnPoints, 
  onAskChatbot 
}) {
  if (!isOpen || !doctor) return null;

  const lectures = doctor.lectures || [];

  // Gather all available MCQ questions across doctor's lectures
  const allDoctorQuestions = useMemo(() => {
    const list = [];
    lectures.forEach(lecture => {
      const study = getFileStudy(doctor, lecture);
      const qs = study?.questions || [];
      qs.forEach((q, idx) => {
        list.push({
          ...q,
          lectureId: lecture.id,
          lectureTitle: lecture.title,
          driveFileId: lecture.driveFileId,
          uniqueKey: `${lecture.id}-${q.id || idx}`
        });
      });
    });
    return list;
  }, [doctor, lectures]);

  // Gather all available Essay questions across doctor's lectures
  const allDoctorEssayQuestions = useMemo(() => {
    const list = [];
    lectures.forEach(lecture => {
      const study = getFileStudy(doctor, lecture);
      const qs = study?.essayQuestions || [];
      qs.forEach((q, idx) => {
        list.push({
          ...q,
          lectureId: lecture.id,
          lectureTitle: lecture.title,
          driveFileId: lecture.driveFileId,
          uniqueKey: `essay-${lecture.id}-${q.question_number || idx + 1}`
        });
      });
    });
    // Fallback for Dr. Hany Ibrahim if not explicitly attached in study
    if (list.length === 0 && (doctor.id === 'doc-hany' || doctor.nameAr?.includes('هاني'))) {
      HANY_STEREO_ESSAY_QUESTIONS.forEach((q, idx) => {
        list.push({
          ...q,
          lectureId: lectures[0]?.id || 'hany-stereo-1',
          lectureTitle: lectures[0]?.title || 'Stereochemistry 1',
          uniqueKey: `essay-hany-${q.question_number || idx + 1}`
        });
      });
    }
    return list;
  }, [doctor, lectures]);

  // Restore any interrupted exam session for this doctor so switching apps/reloading returns to the exact question
  const restoredSession = useMemo(() => {
    const saved = loadActiveExamSession();
    if (!saved || saved.doctorId !== doctor.id || saved.examState !== 'running') return null;
    const pool = saved.questionType === 'essay' ? allDoctorEssayQuestions : allDoctorQuestions;
    const byKey = new Map(pool.map(q => [q.uniqueKey, q]));
    const keys = Array.isArray(saved.questionKeys) ? saved.questionKeys : [];
    const questions = keys.map(k => byKey.get(k)).filter(Boolean);
    if (questions.length === 0) return null;
    const safeIndex = Math.min(Math.max(0, Number(saved.currentIndex) || 0), questions.length - 1);
    return { ...saved, questions, currentIndex: safeIndex };
  }, [doctor.id, allDoctorQuestions, allDoctorEssayQuestions]);

  // Question Type: 'mcq' | 'essay'
  const [questionType, setQuestionType] = useState(() => restoredSession?.questionType || initialQuestionType || 'mcq');
  // Exam Configuration State
  const reportSentRef = useRef(false);
  const [examState, setExamState] = useState(() => (restoredSession ? 'running' : 'config')); // 'config' | 'running' | 'result'
  const [selectedLectureScope, setSelectedLectureScope] = useState(() => restoredSession?.selectedLectureScope || initialLectureId || 'all'); // 'all' or lecture.id
  const [selectedChapterScope, setSelectedChapterScope] = useState(() => restoredSession?.selectedChapterScope || initialChapter || 'all');
  const [examMode, setExamMode] = useState(() => restoredSession?.examMode || 'practice'); // 'practice' (instant feedback) | 'real' (grade at end)
  const [questionCountChoice, setQuestionCountChoice] = useState(() => restoredSession?.questionCountChoice || 'all'); // 5, 10, 20, 30, 50, 'all'
  const [enableTimer, setEnableTimer] = useState(() => Boolean(restoredSession?.enableTimer));

  // Sync props only when sitting on config screen (never interrupt a running exam)
  useEffect(() => {
    if (isOpen && examState === 'config') {
      if (initialQuestionType) setQuestionType(initialQuestionType);
      if (initialLectureId) setSelectedLectureScope(initialLectureId);
      setSelectedChapterScope(initialChapter || 'all');
    }
  }, [isOpen, initialQuestionType, initialLectureId, initialChapter, examState]);

  // Filter available questions based on selected question type & lecture scope
  const availableQuestions = useMemo(() => {
    const pool = questionType === 'essay' ? allDoctorEssayQuestions : allDoctorQuestions;
    return pool.filter(q => (selectedLectureScope === 'all' || q.lectureId === selectedLectureScope) &&
      (selectedChapterScope === 'all' || String(q.chapter) === selectedChapterScope));
  }, [allDoctorQuestions, allDoctorEssayQuestions, questionType, selectedLectureScope, selectedChapterScope]);
  const availableChapters = useMemo(() => [...new Map((questionType === 'essay' ? allDoctorEssayQuestions : allDoctorQuestions)
    .filter(q => q.chapter && (selectedLectureScope === 'all' || q.lectureId === selectedLectureScope))
    .map(q => [q.chapter, { number: q.chapter, title: q.topic }])).values()].sort((a, b) => a.number - b.number),
  [allDoctorEssayQuestions, allDoctorQuestions, questionType, selectedLectureScope]);

  // Runtime State
  const [activeQuestions, setActiveQuestions] = useState(() => restoredSession?.questions || []);
  const [currentIndex, setCurrentIndex] = useState(() => restoredSession?.currentIndex || 0);
  const [answers, setAnswers] = useState(() => restoredSession?.answers || {}); // { [index]: selectedOptionIndex }
  const [flagged, setFlagged] = useState(() => restoredSession?.flagged || {}); // { [index]: true }
  const [instantChecked, setInstantChecked] = useState(() => restoredSession?.instantChecked || {}); // { [index]: true } (for practice mode)
  const [secondsElapsed, setSecondsElapsed] = useState(() => Number(restoredSession?.secondsElapsed) || 0);
  const [restoredEssayProgress, setRestoredEssayProgress] = useState(() => (restoredSession?.questionType === 'essay' ? restoredSession.essayState : null));
  const secondsRef = useRef(secondsElapsed);
  secondsRef.current = secondsElapsed;

  // Persist running exam progress so leaving the browser or reloading resumes on the exact same question
  useEffect(() => {
    if (examState !== 'running' || activeQuestions.length === 0) return;
    const persist = () => {
      const existing = loadActiveExamSession();
      saveActiveExamSession({
        doctorId: doctor.id,
        lectureId: initialLectureId || selectedLectureScope || 'all',
        questionType,
        selectedLectureScope,
        selectedChapterScope,
        examMode,
        questionCountChoice,
        enableTimer,
        examState: 'running',
        questionKeys: activeQuestions.map(q => q.uniqueKey),
        currentIndex,
        answers,
        flagged,
        instantChecked,
        secondsElapsed: secondsRef.current,
        essayState: questionType === 'essay' ? (existing?.doctorId === doctor.id ? existing.essayState : restoredSession?.essayState || null) : null
      });
    };
    persist();
    const onHide = () => { if (document.visibilityState === 'hidden') persist(); };
    window.addEventListener('pagehide', persist);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', persist);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [examState, doctor.id, initialLectureId, questionType, selectedLectureScope, selectedChapterScope, examMode, questionCountChoice, enableTimer, activeQuestions, currentIndex, answers, flagged, instantChecked]);

  // Periodically save timer ticks while running with timer enabled
  useEffect(() => {
    if (examState !== 'running' || !enableTimer || questionType !== 'mcq') return;
    if (secondsElapsed > 0 && secondsElapsed % 5 === 0) {
      const existing = loadActiveExamSession();
      if (existing && existing.doctorId === doctor.id) {
        saveActiveExamSession({ ...existing, secondsElapsed });
      }
    }
  }, [secondsElapsed, examState, enableTimer, questionType, doctor.id]);

  const handleManualClose = () => {
    clearActiveExamSession();
    onClose();
  };

  // Timer effect
  useEffect(() => {
    let timer;
    if (examState === 'running' && enableTimer && questionType === 'mcq') {
      timer = setInterval(() => {
        setSecondsElapsed(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [examState, enableTimer, questionType]);

  // Start Exam Handler
  const handleStartExam = () => {
    let pool = [...availableQuestions];
    if (pool.length === 0) return;

    if (questionType === 'mcq') {
      // Shuffle pool for MCQ practice
      pool.sort(() => Math.random() - 0.5);
    }

    let count = pool.length;
    if (questionCountChoice !== 'all') {
      const requested = parseInt(questionCountChoice, 10);
      if (!isNaN(requested) && requested > 0) {
        count = Math.min(requested, pool.length);
      }
    }

    const selectedSlice = pool.slice(0, count);
    setActiveQuestions(selectedSlice);
    setCurrentIndex(0);
    setAnswers({});
    setFlagged({});
    setInstantChecked({});
    setSecondsElapsed(0);
    setRestoredEssayProgress(null);
    reportSentRef.current = false;
    setExamState('running');
  };

  const currentQ = activeQuestions[currentIndex];

  const handleSelectOption = (optIndex) => {
    if (examMode === 'practice' && instantChecked[currentIndex]) {
      return; // already checked in practice mode
    }
    trackActivity("exam_answer", { doctor: doctor?.nameAr, question: currentQ?.question, selected: currentQ?.options?.[optIndex], questionIndex: currentIndex + 1, mode: examMode });
    setAnswers(prev => ({ ...prev, [currentIndex]: optIndex }));

    if (examMode === 'practice') {
      setInstantChecked(prev => ({ ...prev, [currentIndex]: true }));
      const isCorrect = optIndex === currentQ?.correctAnswer;
      if (isCorrect && onEarnPoints) {
        onEarnPoints(10, 'practice', { title: doctor?.nameAr, detail: currentQ?.question });
      }
    }
  };

  const toggleFlag = (idx) => {
    setFlagged(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleFinishExam = () => {
    if (reportSentRef.current) return;
    reportSentRef.current = true;
    let correctCount = 0;
    activeQuestions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswer) {
        correctCount += 1;
      }
    });

    if (examMode === 'real' && onEarnPoints) {
      onEarnPoints(correctCount * 15, 'exam', { title: doctor?.nameAr, detail: `${correctCount} إجابة صحيحة من ${activeQuestions.length}` });
    }

    // Automatically dispatch performance report to Dr. Shireen's email
    try {
      const percent = Math.round((correctCount / activeQuestions.length) * 100);
      void sendAutomaticExamReport({
        doctorName: doctor?.nameAr || 'الكيمياء العضوية',
        examTitle: selectedLectureScope === 'all' ? 'امتحان شامل' : (lectures.find(l => l.id === selectedLectureScope)?.title || 'امتحان المحاضرة'),
        examType: 'اختيار من متعدد (MCQ)',
        score: correctCount,
        maxMarks: activeQuestions.length,
        percentage: percent
      }).catch(() => {});

      // Automatically dispatch instant push notification to Tarek's Telegram
      notifyExamCompleted({
        doctorName: doctor?.nameAr || 'الكيمياء العضوية',
        examTitle: selectedLectureScope === 'all' ? 'امتحان شامل' : (lectures.find(l => l.id === selectedLectureScope)?.title || 'امتحان المحاضرة'),
        score: correctCount,
        total: activeQuestions.length,
        percentage: percent,
        examType: 'اختيار من متعدد (MCQ)',
        answers: activeQuestions.map((q, index) => ({ question: q.question, selected: q.options?.[answers[index]], correct: q.options?.[q.correctAnswer] }))
      });
    } catch (e) {
      console.warn('Auto email dispatch note:', e);
    }

    confetti({
      particleCount: 90,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#ec4899', '#f43f5e', '#a855f7', '#fb7185']
    });

    clearActiveExamSession();
    setExamState('result');
  };

  // Score Calculations
  const calculatedScore = useMemo(() => {
    if (activeQuestions.length === 0) return { correct: 0, total: 0, percent: 0 };
    let correct = 0;
    activeQuestions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswer) correct += 1;
    });
    return {
      correct,
      total: activeQuestions.length,
      percent: Math.round((correct / activeQuestions.length) * 100)
    };
  }, [activeQuestions, answers]);

  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // If running essay exam, delegate directly to DoctorEssayExamModal with the chosen slice of questions!
  if (examState === 'running' && questionType === 'essay') {
    return (
      <DoctorEssayExamModal
        isOpen={true}
        onClose={() => {
          clearActiveExamSession();
          setExamState('config');
          onClose();
        }}
        questions={activeQuestions}
        title={selectedLectureScope === 'all' ? `امتحان شامل • ${doctor.nameAr}` : (lectures.find(l => l.id === selectedLectureScope)?.title || 'امتحان مقالي')}
        doctor={doctor}
        initialProgress={restoredEssayProgress}
        onEarnPoints={onEarnPoints}
        onAskChatbot={onAskChatbot}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto">
      <div role="dialog" aria-modal="true" aria-label="قاعة الامتحانات" className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-pink-200 overflow-hidden my-auto flex flex-col max-h-[95vh]">
        
        {/* Modal Top Header */}
        <header className="flex items-center justify-between px-5 py-4 border-b border-pink-100 bg-gradient-to-r from-pink-50 via-rose-50 to-purple-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-pink-500 to-rose-400 flex items-center justify-center text-white shadow-md shadow-pink-200">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
                <span>قاعة امتحانات {doctor.nameAr}</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 border border-pink-200">
                  {allDoctorQuestions.length} MCQ • {allDoctorEssayQuestions.length} مقالي
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                منظومة اختبارات ذكية ومخصصة لدكتورة شيرين روح قلب طارق 💍🌸
              </p>
            </div>
          </div>

          <button
            onClick={handleManualClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-pink-100 rounded-full transition-colors"
            title="إغلاق القاعة"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* BODY CONTENT BASED ON STATE */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-50/50">

          {/* ==================== 1. CONFIGURATION VIEW ==================== */}
          {examState === 'config' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="text-center space-y-2 py-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-pink-100 text-pink-700">
                  <Sparkles className="w-3.5 h-3.5" /> اختاري نظام الاختبار يا دكتورة قلبي
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800">
                  جهّزي امتحانك على مقاس وقتك وتركيزك 🌸
                </h3>
                <p className="text-xs sm:text-sm text-slate-500">
                  تقدري تختاري بين أسئلة الاختيار من متعدد (MCQ) أو الأسئلة المقالية، ومحاضرة معينة أو كل المحاضرات مع عدد الأسئلة اللي يناسبك!
                </p>
              </div>

              {/* Step 1: Question Type (MCQ vs Essay) */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100 shadow-sm space-y-3">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-pink-500" />
                  <span>1. نوع الأسئلة المطلوبة:</span>
                </label>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Option A: MCQ */}
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionType('mcq');
                      setSelectedChapterScope('all');
                      setQuestionCountChoice('all');
                    }}
                    className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between space-y-2 ${
                      questionType === 'mcq'
                        ? 'border-pink-500 bg-pink-50/80 ring-2 ring-pink-300 font-bold text-pink-900 shadow-xs'
                        : 'border-slate-200 hover:border-pink-200 text-slate-700 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs sm:text-sm font-black flex items-center gap-2">
                        <span>🏆 اختيار من متعدد (MCQ)</span>
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-pink-100 text-pink-700">
                        {allDoctorQuestions.length} سؤال
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-normal leading-relaxed">
                      أسئلة بابل شيت مع خيارات متعددة وتصحيح فوري أو مؤقت مع شريط وصول سريع.
                    </p>
                  </button>

                  {/* Option B: Essay */}
                  <button
                    type="button"
                    onClick={() => {
                      setQuestionType('essay');
                      setSelectedChapterScope('all');
                      setQuestionCountChoice('all');
                    }}
                    disabled={allDoctorEssayQuestions.length === 0}
                    className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between space-y-2 ${
                      allDoctorEssayQuestions.length === 0
                        ? 'opacity-50 cursor-not-allowed bg-slate-50 border-slate-200'
                        : questionType === 'essay'
                          ? 'border-purple-500 bg-purple-50/80 ring-2 ring-purple-300 font-bold text-purple-900 shadow-xs'
                          : 'border-slate-200 hover:border-purple-200 text-slate-700 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs sm:text-sm font-black flex items-center gap-2">
                        <span>✍️📸 أسئلة مقالية وميكانيزمات</span>
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-lg bg-purple-100 text-purple-700">
                        {allDoctorEssayQuestions.length} سؤال
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 font-normal leading-relaxed">
                      {allDoctorEssayQuestions.length > 0
                        ? 'حلي بالكتابة أو الكاميرا، ثم اكشفي نموذج الإجابة الخاص بكل ملف للمراجعة.'
                        : 'لا توجد أسئلة مقالية مضافة لهذا الدكتور حالياً'}
                    </p>
                  </button>
                </div>
              </div>

              {/* Step 2: Lecture Scope */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100 shadow-sm space-y-3">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-pink-500" />
                  <span>2. نطاق الامتحان (المحاضرة):</span>
                </label>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => { setSelectedLectureScope('all'); setSelectedChapterScope('all'); }}
                    className={`p-3 rounded-xl border text-right transition-all flex items-center justify-between ${
                      selectedLectureScope === 'all'
                        ? 'border-pink-500 bg-pink-50/80 ring-2 ring-pink-300 font-bold text-pink-900'
                        : 'border-slate-200 hover:border-pink-200 text-slate-700 bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-xs sm:text-sm font-bold">🌟 امتحان شامل (كل المحاضرات)</div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {questionType === 'essay' ? 'مزيج من كل الأسئلة المقالية' : 'مزيج من كل أسئلة ملفات الدكتور'}
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2 py-1 bg-white rounded-lg border border-pink-200 text-pink-600">
                      {questionType === 'essay' ? allDoctorEssayQuestions.length : allDoctorQuestions.length} سؤال
                    </span>
                  </button>

                  {lectures.map((lec) => {
                    const lecStudy = getFileStudy(doctor, lec);
                    const qCount = questionType === 'essay'
                      ? (lecStudy?.essayQuestions?.length || (doctor.nameAr?.includes('هاني') ? HANY_STEREO_ESSAY_QUESTIONS.length : 0))
                      : (lecStudy?.questions?.length || 0);
                    return (
                      <button
                        key={lec.id}
                        type="button"
                        onClick={() => { setSelectedLectureScope(lec.id); setSelectedChapterScope('all'); }}
                        className={`p-3 rounded-xl border text-right transition-all flex items-center justify-between ${
                          selectedLectureScope === lec.id
                            ? 'border-pink-500 bg-pink-50/80 ring-2 ring-pink-300 font-bold text-pink-900'
                            : 'border-slate-200 hover:border-pink-200 text-slate-700 bg-white'
                        }`}
                      >
                        <div className="truncate pr-1">
                          <div className="text-xs sm:text-sm font-bold truncate">{lec.title}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{lec.fileType} • {lec.date}</div>
                        </div>
                        <span className="text-xs font-bold px-2 py-1 bg-white rounded-lg border border-pink-200 text-pink-600 shrink-0">
                          {qCount} سؤال
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Question Count */}
              {availableChapters.length > 0 && <div className="rounded-2xl border border-purple-200 bg-white p-4 space-y-2">
                <label htmlFor="exam-chapter" className="block text-sm font-bold text-purple-700">فصل الكتاب</label>
                <select id="exam-chapter" value={selectedChapterScope} onChange={event => setSelectedChapterScope(event.target.value)} className="w-full min-w-0 rounded-xl border border-purple-200 p-3 text-sm" dir="ltr">
                  <option value="all">كل الفصول</option>
                  {availableChapters.map(chapter => <option key={chapter.number} value={String(chapter.number)}>{chapter.title}</option>)}
                </select>
              </div>}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100 shadow-sm space-y-3">
                <label className="block text-xs sm:text-sm font-bold text-slate-700 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-pink-500" />
                  <span>3. عدد الأسئلة المطلوب حلها:</span>
                </label>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '5 أسئلة (تنشيط سريع)', val: '5', min: 5 },
                    { label: '10 أسئلة (كويز سريع)', val: '10', min: 10 },
                    { label: '20 سؤال (مراجعة)', val: '20', min: 20 },
                    { label: '30 سؤال', val: '30', min: 30 },
                    ...(availableQuestions.length > 30 ? [{ label: '50 سؤال (تحدي)', val: '50', min: 50 }] : []),
                    { label: `كل الأسئلة المتاحة (${availableQuestions.length})`, val: 'all', min: 1 }
                  ].filter(item => item.val === 'all' || availableQuestions.length >= item.min).map(item => (
                    <button
                      key={item.val}
                      type="button"
                      onClick={() => setQuestionCountChoice(item.val)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                        questionCountChoice === item.val
                          ? 'border-pink-500 bg-pink-500 text-white shadow-sm'
                          : 'border-slate-200 hover:border-pink-200 text-slate-600 bg-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 4: Exam Mode */}
              {questionType === 'mcq' ? (
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100 shadow-sm space-y-3">
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 flex items-center gap-2">
                    <Award className="w-4 h-4 text-pink-500" />
                    <span>4. أسلوب ونظام الامتحان:</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Practice Mode */}
                    <div
                      onClick={() => setExamMode('practice')}
                      className={`cursor-pointer p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        examMode === 'practice'
                          ? 'border-pink-500 bg-pink-50/70 ring-2 ring-pink-300'
                          : 'border-slate-200 hover:border-pink-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 font-black text-sm text-pink-700 mb-1">
                          <Lightbulb className="w-4 h-4" />
                          <span>مود التدريب والمراجعة الفورية</span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          بتختاري الإجابة، وبيظهر ليكي فوراً الصح من الغلط مع التفسير العلمي بالعربي والإنجليزي ورقم الصفحة في المحاضرة عشان تثبتي المعلومة لحظياً.
                        </p>
                      </div>
                      <div className="mt-3 text-xs font-bold text-pink-600 flex items-center gap-1">
                        {examMode === 'practice' && <Check className="w-4 h-4" />} مريح ومناسب للمذاكرة اليومية
                      </div>
                    </div>

                    {/* Real Exam Mode */}
                    <div
                      onClick={() => setExamMode('real')}
                      className={`cursor-pointer p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        examMode === 'real'
                          ? 'border-purple-500 bg-purple-50/70 ring-2 ring-purple-300'
                          : 'border-slate-200 hover:border-purple-200 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 font-black text-sm text-purple-700 mb-1">
                          <Clock className="w-4 h-4" />
                          <span>مود الامتحان الحقيقي والتقييم النهائي</span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          محاكاة لامتحان الماجستير الحقيقي! بتجاوبي وبتقدري تحطي علامة مراجعة 🚩 وتتنقلي بحرية، والنتيجة والتصحيح والتفسير والدرجة المئوية بتظهر في الآخر خالص بعد التسليم.
                        </p>
                      </div>
                      <div className="mt-3 text-xs font-bold text-purple-600 flex items-center gap-1">
                        {examMode === 'real' && <Check className="w-4 h-4" />} ممتاز لقياس المستوى الحقيقي
                      </div>
                    </div>
                  </div>

                  {/* Optional Timer */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-pink-500" /> تفعيل عداد الوقت أثناء الامتحان
                    </span>
                    <input
                      type="checkbox"
                      checked={enableTimer}
                      onChange={(e) => setEnableTimer(e.target.checked)}
                      className="w-4 h-4 text-pink-600 rounded focus:ring-pink-400"
                    />
                  </div>
                </div>
              ) : (
                <div className="bg-purple-50/70 rounded-2xl p-4 sm:p-5 border border-purple-200 shadow-sm space-y-2">
                  <div className="flex items-center gap-2 text-purple-800 font-bold text-xs sm:text-sm">
                    <Camera className="w-4 h-4 text-purple-600" />
                    <span>مود التصحيح الذكي بالورقة والقلم 📸</span>
                  </div>
                  <p className="text-xs text-purple-900/80 leading-relaxed">
                    تقدري تصوري حلك بالكشكول أو تكتبي نصياً. التصحيح الذكي متاح عند تهيئة الخدمة، ونموذج الإجابة التدريبي بميزان 5 درجات بيكون <strong>مخفي تماماً</strong> ومش هيظهر غير لما تطلبي بنفسك! 🌸
                  </p>
                </div>
              )}

              {/* Start Button */}
              <button
                type="button"
                onClick={handleStartExam}
                disabled={availableQuestions.length === 0}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white font-black text-base shadow-lg shadow-pink-200 hover:shadow-xl hover:opacity-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <span>ابدأي الاختبار يا دكتورة قلبي 🌸✨</span>
                <ArrowLeft className="w-5 h-5" />
              </button>
            </div>
          )}


          {/* ==================== 2. RUNNING EXAM VIEW ==================== */}
          {examState === 'running' && currentQ && (
            <div className="space-y-4">
              
              {/* Top Status & Controls Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-pink-100 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-pink-100 text-pink-700 text-xs font-bold">
                    سؤال {currentIndex + 1} من {activeQuestions.length}
                  </span>
                  {enableTimer && (
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                      <Clock className="w-3.5 h-3.5 text-pink-500" />
                      {formatTimer(secondsElapsed)}
                    </span>
                  )}
                  <span className="text-xs font-bold text-slate-400 hidden sm:inline">
                    {examMode === 'practice' ? '💡 مود التدريب الفوري' : '⏱️ مود الامتحان الحقيقي'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFlag(currentIndex)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      flagged[currentIndex]
                        ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50 hover:text-amber-700'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{flagged[currentIndex] ? 'مُميز للمراجعة' : 'علمي للمراجعة'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFinishExam}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-black bg-pink-600 text-white hover:bg-pink-700 shadow-sm"
                  >
                    <span>تسليم الامتحان 🏁</span>
                  </button>
                </div>
              </div>

              {/* QUICK JUMP NAVIGATION BAR (GRID OF NUMBERS) */}
              <div className="bg-white p-3 rounded-2xl border border-pink-100 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-2">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-pink-500" /> شريط الوصول السريع للأسئلة:
                  </span>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-pink-500 inline-block"></span> محلول</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-amber-400 inline-block"></span> مراجعة</span>
                    <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-200 inline-block"></span> لم يُحل</span>
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto pb-1.5 max-h-24 scrollbar-thin">
                  {activeQuestions.map((q, idx) => {
                    const isAnswered = answers[idx] !== undefined;
                    const isCurrent = idx === currentIndex;
                    const isFlag = flagged[idx];

                    let btnClass = 'bg-slate-100 text-slate-600 border-slate-200';
                    if (isFlag) {
                      btnClass = 'bg-amber-400 text-slate-900 border-amber-500 font-bold';
                    } else if (isAnswered) {
                      btnClass = 'bg-pink-100 text-pink-700 border-pink-300 font-bold';
                    }

                    if (isCurrent) {
                      btnClass += ' ring-2 ring-pink-500 ring-offset-1 font-black';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`min-w-8 h-8 px-2 rounded-lg text-xs font-mono border transition-all flex items-center justify-center shrink-0 ${btnClass}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* QUESTION CARD */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-pink-100 shadow-md space-y-5">
                
                {/* Topic & Reference Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  {currentQ.topic && (
                    <span className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 font-bold border border-purple-100">
                      موضوع: {currentQ.topic}
                    </span>
                  )}
                  {currentQ.sourceFile && (
                    <span className="max-w-full min-w-0 break-words px-3 py-1 rounded-2xl bg-slate-100 text-slate-600 font-medium border border-slate-200">
                      📄 {currentQ.sourceFile} {currentQ.page ? `• ص ${currentQ.sourcePages || currentQ.page}` : ''}
                    </span>
                  )}
                  {currentQ.lectureTitle && !currentQ.sourceFile && (
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600 font-medium">
                      {currentQ.lectureTitle}
                    </span>
                  )}
                </div>

                {/* Question Text */}
                <div className="space-y-1">
                  <h4 className="text-base sm:text-lg font-bold text-slate-800 leading-relaxed font-sans text-right whitespace-pre-line" dir="auto">
                    {currentQ.question}
                  </h4>
                </div>

                {/* Options List */}
                <div className="space-y-2.5 pt-1">
                  {currentQ.options.map((opt, optIdx) => {
                    const isSelected = answers[currentIndex] === optIdx;
                    const letter = ['A', 'B', 'C', 'D'][optIdx] || `${optIdx + 1}`;
                    const isChecked = examMode === 'practice' && instantChecked[currentIndex];
                    const isOptionCorrect = optIdx === currentQ.correctAnswer;

                    let optStyle = 'border-slate-200 bg-white hover:border-pink-300 text-slate-700';

                    if (isChecked) {
                      if (isOptionCorrect) {
                        optStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-bold ring-2 ring-emerald-300';
                      } else if (isSelected && !isOptionCorrect) {
                        optStyle = 'border-rose-400 bg-rose-50 text-rose-900 font-bold ring-2 ring-rose-300';
                      } else {
                        optStyle = 'border-slate-200 bg-slate-50/50 text-slate-400';
                      }
                    } else if (isSelected) {
                      optStyle = 'border-pink-500 bg-pink-50 text-pink-900 font-bold ring-2 ring-pink-300';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(optIdx)}
                        className={`w-full p-3.5 sm:p-4 rounded-2xl border text-right transition-all flex items-center justify-between gap-3 ${optStyle}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-mono font-bold text-xs shrink-0 ${
                            isSelected ? 'bg-pink-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {letter}
                          </span>
                          <span className="text-xs sm:text-sm font-medium leading-relaxed font-sans" dir="auto">
                            {opt}
                          </span>
                        </div>

                        {isChecked && isOptionCorrect && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        )}
                        {isChecked && isSelected && !isOptionCorrect && (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Instant Feedback & Explanation (PRACTICE MODE ONLY) */}
                {examMode === 'practice' && instantChecked[currentIndex] && (
                  <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-pink-50 via-rose-50 to-purple-50 border border-pink-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-pink-700 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-pink-500" />
                        {answers[currentIndex] === currentQ.correctAnswer
                          ? 'إجابة صحيحة يا روح قلبي! شاطرة جداً 🌸'
                          : 'مش مشكلة يا شيري، اقرأي التفسير وثبتيها في ذهنك ❤️'}
                      </span>
                    </div>

                    {currentQ.explanation && (
                      <div className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white/80 p-3 rounded-xl border border-pink-100">
                        <span className="font-bold text-slate-800 block mb-1">التفسير العلمي:</span>
                        <FormattedMessage text={currentQ.explanation} />
                      </div>
                    )}

                    {currentQ.tarekNote && (
                      <div className="text-xs text-pink-700 bg-pink-100/50 p-2.5 rounded-xl border border-pink-200 flex items-center gap-2">
                        <span>💍</span>
                        <span>{currentQ.tarekNote}</span>
                      </div>
                    )}

                    {onAskChatbot && (
                      <button
                        type="button"
                        onClick={() => {
                          const query = `يا طارق، ممكن تشرحلي السؤال ده أكتر من محاضرة د/ ${doctor.nameAr}؟\nالسؤال: ${currentQ.question}\nالإجابة الصحيحة: ${currentQ.options[currentQ.correctAnswer]}\nالتفسير: ${currentQ.explanation || ''}`;
                          onAskChatbot(query);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-700 bg-white hover:bg-pink-100/70 border border-pink-200 px-3 py-1.5 rounded-xl transition-colors"
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>اسألي حبيبك طارق عن السؤال ده 💬</span>
                      </button>
                    )}
                  </div>
                )}

              </div>

              {/* Bottom Pagination Controls */}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-pink-50 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-2 disabled:opacity-40"
                >
                  <ArrowRight className="w-4 h-4" />
                  <span>السؤال السابق</span>
                </button>

                <div className="text-xs font-bold text-slate-400">
                  {currentIndex + 1} / {activeQuestions.length}
                </div>

                {currentIndex + 1 < activeQuestions.length ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex(prev => prev + 1)}
                    className="px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm"
                  >
                    <span>السؤال التالي</span>
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishExam}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center gap-2 shadow-md"
                  >
                    <span>تسليم الاختبار 🏁</span>
                  </button>
                )}
              </div>

            </div>
          )}


          {/* ==================== 3. RESULT VIEW ==================== */}
          {examState === 'result' && (
            <div className="max-w-3xl mx-auto space-y-6">
              
              {/* Score Card */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-200 shadow-xl text-center space-y-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-400 via-rose-400 to-purple-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-pink-200 animate-bounce">
                  <Award className="w-10 h-10" />
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold text-pink-600 bg-pink-100 px-3 py-1 rounded-full">
                    تم بحمد الله إنهاء الاختبار 🌸
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-800">
                    {calculatedScore.percent >= 85
                      ? 'بسم الله ما شاء الله يا دكتورة قلبي! عبقرية ورفعتي راسي 💍❤️'
                      : calculatedScore.percent >= 65
                      ? 'أداء ممتاز يا شيري حبيبتي، وبالمراجعة هتبقي 100% 🌸'
                      : 'بداية جميلة يا روح قلبي، أهم حاجة مراجعة التفسير وتثبيت الأفكار ✨'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    امتحان د/ {doctor.nameAr} • {selectedLectureScope === 'all' ? 'امتحان شامل' : 'محاضرة محددة'}
                  </p>
                </div>

                {/* Score Numbers */}
                <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
                  <div className="p-3 bg-pink-50 rounded-2xl border border-pink-100">
                    <div className="text-2xl font-black text-pink-600">{calculatedScore.percent}%</div>
                    <div className="text-[11px] font-bold text-slate-500 mt-0.5">النسبة المئوية</div>
                  </div>
                  <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100">
                    <div className="text-2xl font-black text-emerald-600">{calculatedScore.correct} / {calculatedScore.total}</div>
                    <div className="text-[11px] font-bold text-slate-500 mt-0.5">الإجابات الصحيحة</div>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100">
                    <div className="text-2xl font-black text-purple-600">+{calculatedScore.correct * 15}</div>
                    <div className="text-[11px] font-bold text-slate-500 mt-0.5">قلوب مكتسبة 💖</div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={handleStartExam}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pink-500 text-white font-bold text-xs sm:text-sm hover:bg-pink-600 transition-colors shadow-sm"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>إعادة نفس الاختبار 🔄</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      clearActiveExamSession();
                      setExamState('config');
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-pink-200 bg-white text-pink-700 font-bold text-xs sm:text-sm hover:bg-pink-50 transition-colors"
                  >
                    <Layers className="w-4 h-4" />
                    <span>اختبار جديد بإعدادات أخرى 📝</span>
                  </button>
                </div>
              </div>

              {/* COMPREHENSIVE QUESTION-BY-QUESTION REVIEW LIST */}
              <div className="bg-white rounded-3xl p-5 sm:p-7 border border-pink-100 shadow-md space-y-4">
                <h4 className="text-base font-black text-slate-800 flex items-center justify-between border-b border-pink-100 pb-3">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-pink-500" />
                    <span>مراجعة وتصحيح كل الأسئلة مع التفسير العلمي:</span>
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {activeQuestions.length} سؤال
                  </span>
                </h4>

                <div className="space-y-4 pt-1">
                  {activeQuestions.map((q, idx) => {
                    const studentAns = answers[idx];
                    const isCorrect = studentAns === q.correctAnswer;
                    const isAnswered = studentAns !== undefined;

                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-2xl border transition-all text-right space-y-3 ${
                          isCorrect
                            ? 'border-emerald-200 bg-emerald-50/40'
                            : 'border-rose-200 bg-rose-50/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold flex items-center gap-1.5">
                            {isCorrect ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-500" />
                            )}
                            <span className={isCorrect ? 'text-emerald-800' : 'text-rose-800'}>
                              سؤال {idx + 1} {isCorrect ? '(صحيح ✓)' : '(خاطئ ✗)'}
                            </span>
                          </span>

                          {q.page && (
                            <span className="text-[11px] text-slate-500 bg-white/70 px-2.5 py-0.5 rounded-md border border-slate-200">
                              ص {q.page} في المرجع
                            </span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm font-bold text-slate-800 leading-relaxed font-sans" dir="auto">
                          {q.question}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          <div className={`p-2.5 rounded-xl border ${
                            isCorrect ? 'bg-emerald-100/60 border-emerald-300 text-emerald-900' : 'bg-rose-100/60 border-rose-300 text-rose-900'
                          }`}>
                            <span className="font-bold block mb-0.5">إجابتك:</span>
                            <span>{isAnswered ? q.options[studentAns] : 'لم تتم الإجابة'}</span>
                          </div>

                          {!isCorrect && (
                            <div className="p-2.5 rounded-xl border bg-emerald-100/60 border-emerald-300 text-emerald-900">
                              <span className="font-bold block mb-0.5">الإجابة الصحيحة:</span>
                              <span>{q.options[q.correctAnswer]}</span>
                            </div>
                          )}
                        </div>

                        {q.explanation && (
                          <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200 leading-relaxed">
                            <span className="font-bold text-slate-700 block mb-1">💡 التفسير العلمي:</span>
                            <FormattedMessage text={q.explanation} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
