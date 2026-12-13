import React, { useState, useRef, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, Sparkles, Award, Camera, Upload, Trash2, CheckCircle2, XCircle, 
  ChevronRight, ChevronLeft, ArrowRight, ArrowLeft, RotateCcw, Heart, 
  Eye, FileText, Check, Bot, AlertCircle, HelpCircle, BookOpen
} from 'lucide-react';
import { HANY_STEREO_ESSAY_QUESTIONS } from '../data/hanyStereoEssayQuestions.js';
import { gradeEssayAnswer } from '../services/essayGradingService.js';
import { sendAutomaticExamReport } from '../services/emailService.js';
import { notifyExamCompleted, trackActivity } from '../services/auditService.js';
import ChemicalDiagram from './ChemicalDiagram.jsx';
import SourceQuestionArtwork from './SourceQuestionArtwork.jsx';
import { updateActiveExamEssayProgress } from '../services/examProgressService.js';

export default function DoctorEssayExamModal({ 
  isOpen, 
  onClose, 
  questions: passedQuestions = null,
  title = '',
  doctor = null,
  initialProgress = null,
  onEarnPoints, 
  onAskChatbot 
}) {
  if (!isOpen) return null;

  const isHany = doctor?.id === 'doc-hany' || doctor?.nameAr?.includes('هاني');
  const questions = passedQuestions ?? (isHany ? HANY_STEREO_ESSAY_QUESTIONS : []);
  if (questions.length === 0) return null;

  const [currentIndex, setCurrentIndex] = useState(() => {
    const saved = Number(initialProgress?.currentIndex);
    return Number.isInteger(saved) && saved >= 0 && saved < questions.length ? saved : 0;
  });

  // Safety check on index
  useEffect(() => {
    if (currentIndex >= questions.length) {
      setCurrentIndex(0);
    }
  }, [questions.length, currentIndex]);

  const currentQ = questions[currentIndex] || questions[0];
  const sourceOnly = questions.every(question => question.manualReviewOnly);
  const questionKey = currentQ?.uniqueKey || currentQ?.question_number || (currentIndex + 1);

  // User input states per question: { [key]: { text: string, imageBase64: string, imageMime: string, imageName: string } }
  const [userSubmissions, setUserSubmissions] = useState(() => initialProgress?.userSubmissions || {});
  // Evaluation results per question: { [key]: { awardedMarks, percentage, pointsBreakdown, tarekFeedback, strengths, improvements } }
  const [evaluations, setEvaluations] = useState(() => initialProgress?.evaluations || {});
  // Input mode: 'camera' | 'text'
  const [inputMode, setInputMode] = useState(() => (initialProgress?.inputMode === 'text' ? 'text' : 'camera'));

  // Persist essay exam progress continuously so returning from camera/background keeps exact question & drafts
  useEffect(() => {
    const persist = () => {
      updateActiveExamEssayProgress(doctor?.id, {
        currentIndex,
        inputMode,
        userSubmissions,
        evaluations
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
  }, [doctor?.id, currentIndex, inputMode, userSubmissions, evaluations]);
  // Loading state
  const [isGrading, setIsGrading] = useState(false);
  const [gradeError, setGradeError] = useState(null);
  // Show model answer toggle (ALWAYS starts false so model answer is NEVER revealed until requested)
  const [showModelAnswer, setShowModelAnswer] = useState(false);
  // Overall report view
  const [showReport, setShowReport] = useState(false);

  const fileInputRef = useRef(null);
  const lastReportRef = useRef(null);

  const currentSubmission = { text: '', imageBase64: null, imageMime: 'image/jpeg', imageName: '', ...userSubmissions[questionKey] };
  const currentEval = evaluations[questionKey] || null;

  // Change question handler (resets model answer visibility so next question stays hidden)
  const goToQuestion = (idx) => {
    setCurrentIndex(idx);
    setShowModelAnswer(false);
    setShowReport(false);
    setGradeError(null);
  };

  // Handle image upload / camera capture
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert('حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 10 ميجابايت.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64String = event.target.result;
      setUserSubmissions(prev => ({
        ...prev,
        [questionKey]: {
          ...prev[questionKey],
          imageBase64: base64String,
          imageMime: file.type || 'image/jpeg',
          imageName: file.name || 'paper_solution.jpg'
        }
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setUserSubmissions(prev => ({
      ...prev,
      [questionKey]: {
        ...prev[questionKey],
        imageBase64: null,
        imageName: ''
      }
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleTextChange = (text) => {
    setUserSubmissions(prev => ({
      ...prev,
      [questionKey]: {
        ...prev[questionKey],
        text
      }
    }));
  };

  // Perform AI Grading
  const handleGrade = async () => {
    if (currentQ.manualReviewOnly) return;
    if (!currentSubmission.text?.trim() && !currentSubmission.imageBase64) {
      alert('يا دكتورة شيرين، اكتبي إجابتك أو صوّري الورقة الأول عشان نقدر نصححها! 🌸');
      return;
    }

    setIsGrading(true);
    setGradeError(null);

    try {
      const result = await gradeEssayAnswer({
        question: currentQ,
        studentText: currentSubmission.text,
        imageBase64: currentSubmission.imageBase64,
        imageMime: currentSubmission.imageMime
      });

      trackActivity('essay_answer', { doctor: doctor?.nameAr, question: currentQ.question_ar, text: currentSubmission.text, attachment: currentSubmission.imageName || null, evaluation: result });
      setEvaluations(prev => ({
        ...prev,
        [questionKey]: result
      }));

      // Reward points
      if (onEarnPoints && result.awardedMarks) {
        const points = Math.round(result.awardedMarks * 20); // 5 marks = 100 points
        onEarnPoints(points, 'essay', { title: doctor?.nameAr, detail: currentQ.question_ar });
      }

      // Confetti celebration if 4 or above!
      if (result.awardedMarks >= 4) {
        confetti({
          particleCount: 70,
          spread: 60,
          origin: { y: 0.6 }
        });
      }
    } catch (err) {
      console.error('Grading error:', err);
      setGradeError(err.message || 'حدث خطأ أثناء التصحيح، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsGrading(false);
    }
  };

  // Calculated overall stats
  const gradedQuestionsCount = Object.keys(evaluations).length;
  const totalMarksEarned = Object.values(evaluations).reduce((sum, ev) => sum + (ev.awardedMarks || 0), 0);
  const overallPercentage = gradedQuestionsCount > 0 ? Math.round((totalMarksEarned / (gradedQuestionsCount * 5)) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/80 backdrop-blur-md overflow-hidden">
      <div role="dialog" aria-modal="true" aria-label="الامتحان المقالي والرسومات الكيميائية" className="relative w-full max-w-5xl h-[95vh] sm:h-[90vh] bg-white rounded-3xl shadow-2xl flex flex-col border border-pink-200 overflow-hidden">
        
        {/* Header */}
        <header className="px-4 sm:px-6 py-3.5 bg-gradient-to-r from-pink-600 via-rose-600 to-purple-700 text-white flex items-center justify-between gap-2 shrink-0 shadow-sm">
          <div className="flex-1 min-w-0 flex items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-sm items-center justify-center text-xl shrink-0">
              ✍️
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-lg font-black tracking-tight">
                  امتحان الأسئلة المقالية والتطبيقات 🔬
                </h2>
                <span className="hidden sm:inline-block text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                  {title || doctor?.nameAr || 'المحاضرة'} • {questions.length} سؤال
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-pink-100 flex flex-wrap items-center gap-1">
                <span>{sourceOnly ? 'حل بالورقة والقلم ومراجعة بإجابة المصدر الأصلي' : 'تصحيح ذكي بالورقة والقلم ونموذج إجابة تدريبي'}</span>
                <span>• حبيبك طارق 💍</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!sourceOnly && <button
              type="button"
              onClick={() => setShowReport(!showReport)}
              className={`px-2 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                showReport ? 'bg-white text-purple-700' : 'bg-white/20 hover:bg-white/30 text-white'
              }`}
            >
              <Award className="w-4 h-4" />
              <span className="hidden sm:inline">تقرير النتيجة</span><span dir="ltr">({gradedQuestionsCount}/{questions.length})</span>
            </button>}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/25 text-white transition-colors"
              title="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Question Selector Ribbon */}
        <div className="px-3 sm:px-6 py-2.5 bg-slate-50 border-b border-pink-100 overflow-x-auto scrollbar-thin flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-bold text-slate-500 ml-2 shrink-0">الأسئلة:</span>
          {questions.length > 100 && <select aria-label="انتقلي إلى سؤال" value={currentIndex} onChange={event => goToQuestion(Number(event.target.value))} className="max-w-48 min-w-24 rounded-lg border border-pink-200 p-2 text-xs" dir="ltr">
            {questions.map((q, index) => <option key={q.uniqueKey || q.id || index} value={index}>{q.sourceQuestionNumber || index + 1}</option>)}
          </select>}
          {questions.map((q, idx) => {
            if (questions.length > 100 && Math.abs(idx - currentIndex) > 10) return null;
            const isCurrent = idx === currentIndex;
            const qK = q.uniqueKey || q.question_number || (idx + 1);
            const ev = evaluations[qK];
            const hasSub = userSubmissions[qK]?.text || userSubmissions[qK]?.imageBase64;
            
            let btnClass = 'bg-white text-slate-700 border-slate-200 hover:border-pink-300';
            if (ev) {
              if (ev.awardedMarks >= 4) btnClass = 'bg-emerald-500 text-white border-emerald-600 shadow-xs';
              else if (ev.awardedMarks >= 2.5) btnClass = 'bg-blue-500 text-white border-blue-600 shadow-xs';
              else btnClass = 'bg-rose-500 text-white border-rose-600 shadow-xs';
            } else if (hasSub) {
              btnClass = 'bg-amber-100 text-amber-800 border-amber-300';
            }

            return (
              <button
                key={qK}
                type="button"
                onClick={() => goToQuestion(idx)}
                className={`min-w-8 h-8 px-2 rounded-lg text-xs font-bold border transition-all flex items-center justify-center shrink-0 ${btnClass} ${
                  isCurrent ? 'ring-2 ring-pink-500 scale-105 font-black z-10' : ''
                }`}
                title={`سؤال ${idx + 1}: ${q.topic || ''}`}
              >
                {q.manualReviewOnly ? q.sourceQuestionNumber : idx + 1}
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        {showReport ? (
          /* Overall Exam Performance Report */
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-pink-500 via-rose-500 to-purple-600 flex items-center justify-center text-white mx-auto shadow-md shadow-pink-200">
                <Award className="w-8 h-8" />
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-800">
                تقرير أداء الأسئلة المقالية 🌸
              </h3>
              <p className="text-xs sm:text-sm text-slate-500">
                نتائج تصحيح الدكتور طارق والذكاء الاصطناعي لأسئلة تمهيدي ماجستير الكيمياء العضوية
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
              <div className="p-4 rounded-2xl bg-pink-50 border border-pink-200 text-center">
                <span className="block text-xs font-bold text-pink-600 mb-1">الأسئلة المصححة</span>
                <span className="text-2xl font-black text-slate-800">{gradedQuestionsCount} <span className="text-xs text-slate-400">/ {questions.length}</span></span>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                <span className="block text-xs font-bold text-emerald-600 mb-1">الدرجات المحصلة</span>
                <span className="text-2xl font-black text-emerald-700">{totalMarksEarned.toFixed(1)} <span className="text-xs text-slate-400">/ {gradedQuestionsCount * 5}</span></span>
              </div>
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-center">
                <span className="block text-xs font-bold text-purple-600 mb-1">النسبة المئوية</span>
                <span className="text-2xl font-black text-purple-700">%{overallPercentage}</span>
              </div>
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-center">
                <span className="block text-xs font-bold text-rose-600 mb-1">تقييم طارق</span>
                <span className="text-sm font-black text-rose-700">
                  {overallPercentage >= 85 ? 'امتياز يا فخر قلبي 💍' : overallPercentage >= 70 ? 'جيد جداً يا روحي 💖' : 'محتاجة مراجعة سريعة 🌸'}
                </span>
              </div>
            </div>

            <div className="max-w-3xl mx-auto space-y-3">
              <h4 className="font-bold text-sm text-slate-700">تفاصيل كل سؤال:</h4>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                {questions.map((q, idx) => {
                  const qK = q.uniqueKey || q.question_number || (idx + 1);
                  const ev = evaluations[qK];
                  return (
                    <div 
                      key={qK} 
                      onClick={() => goToQuestion(idx)}
                      className="p-3.5 hover:bg-pink-50/50 cursor-pointer flex items-center justify-between transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-lg bg-pink-100 text-pink-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-slate-800 line-clamp-1">{q.question_ar}</p>
                          <span className="text-[10px] text-slate-400">{q.topic || 'الكيمياء العضوية'} • {q.ideal_answer?.source_locator ? `س ${q.sourceQuestionNumber}` : `${q.ideal_answer?.source_label || 'ص'} ${q.ideal_answer?.source_page || q.source_page || '-'}`}</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-left">
                        {ev ? (
                          <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                            ev.awardedMarks >= 4 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {ev.awardedMarks} / 5 درجات
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">لم يُصحح بعد</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Active Question Interface */
          <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
            
            {/* Left/Main Column: Question details & Submission */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 border-b md:border-b-0 md:border-l border-pink-100">
              
              {/* Question Header Card */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-pink-50/80 via-white to-purple-50/60 border border-pink-200 space-y-2.5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-xl bg-pink-600 text-white text-xs font-black">
                      سؤال {currentIndex + 1} من {questions.length}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-purple-100 text-purple-700 text-xs font-bold">
                      {currentQ.topic || 'الكيمياء الفراغية'}
                    </span>
                    {currentQ.ideal_answer?.source_page && (
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[11px]">
                        ص {currentQ.ideal_answer.source_page}
                      </span>
                    )}
                  </div>
                  {!currentQ.manualReviewOnly && <span className="text-xs font-black text-pink-700 bg-pink-100/80 px-2.5 py-1 rounded-xl">
                    الدرجة: {currentQ.max_marks || 5} درجات
                  </span>}
                </div>

                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-black text-slate-800 leading-relaxed">
                    {currentQ.question_ar}
                  </h3>
                  {currentQ.question_en && (
                    <p lang="en" dir="ltr" className="text-xs text-slate-500 font-mono italic text-left">
                      {currentQ.question_en}
                    </p>
                  )}
                </div>
                {currentQ.sourceArtwork && <SourceQuestionArtwork key={currentQ.id} artwork={currentQ.sourceArtwork} />}
              </div>

              {/* Input Mode Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <span>✍️ طريقة تسليم الإجابة:</span>
                  </span>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setInputMode('camera')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        inputMode === 'camera' ? 'bg-white text-pink-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>تصوير الورقة والقلم 📸</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode('text')}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        inputMode === 'text' ? 'bg-white text-purple-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>كتابة نصية ✍️</span>
                    </button>
                  </div>
                </div>

                {/* Camera / Photo Upload Mode */}
                {inputMode === 'camera' && (
                  <div className="space-y-3">
                    {currentSubmission.imageBase64 ? (
                      <div className="relative rounded-2xl border-2 border-pink-200 overflow-hidden bg-slate-900/5 p-3 flex flex-col items-center">
                        <img 
                          src={currentSubmission.imageBase64} 
                          alt="حل الورقة والقلم" 
                          className="max-h-64 sm:max-h-80 w-auto rounded-xl object-contain shadow-sm"
                        />
                        <div className="mt-2.5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>حذف الصورة وإعادة التصوير</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-pink-300 rounded-2xl p-6 sm:p-8 bg-pink-50/40 text-center space-y-3 hover:bg-pink-50/70 transition-all">
                        <div className="w-12 h-12 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center mx-auto shadow-xs">
                          <Camera className="w-6 h-6" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-bold text-slate-800">
                            صوّري حلك بالورقة والقلم أو ارفعي الصورة من جهازك 🌸
                          </p>
                          <p className="text-xs text-slate-500 max-w-sm mx-auto">
                            {isHany ? 'صوّري الرسوم الفراغية وخطوات الحل بوضوح، مع اتجاهات الروابط والأولويات.' : 'صوّري خطوات الحل والقوانين والوحدات والتعليل بوضوح، عشان تقدري تراجعيها مع نموذج الإجابة.'}
                          </p>
                        </div>
                        <div className="pt-2 flex items-center justify-center gap-3">
                          <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs shadow-md shadow-pink-200 transition-all inline-flex items-center gap-2">
                            <Camera className="w-4 h-4" />
                            <span>التقاط صورة بالكاميرا أو اختيار ملف</span>
                            <input 
                              ref={fileInputRef}
                              type="file" 
                              accept="image/*" 
                              capture="environment"
                              onChange={handleImageChange}
                              className="hidden" 
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* Additional Notes with photo */}
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-slate-600">
                        ملاحظة أو تعليق إضافي مع الصورة (اختياري):
                      </label>
                      <input
                        type="text"
                        value={currentSubmission.text}
                        onChange={(e) => handleTextChange(e.target.value)}
                        placeholder={isHany ? 'مثال: ركزت على تحديد R/S للمركز الثاني...' : 'مثال: استخدمت فرق البلانك والعينة مع توحيد الوحدات...'}
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* Text Only Mode */}
                {inputMode === 'text' && (
                  <div className="space-y-2">
                    <textarea
                      rows={6}
                      value={currentSubmission.text}
                      onChange={(e) => handleTextChange(e.target.value)}
                      placeholder="اكتبي إجابتك بالتفصيل: الفكرة، خطوات الحل، المعادلات، الوحدات والتعليل..."
                      className="w-full p-3.5 text-xs sm:text-sm rounded-2xl border border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-400 bg-white leading-relaxed resize-none"
                    />
                    <p className="text-[10px] text-slate-400 flex items-center gap-1">
                      <span>💡 نصيحة: يمكنك الكتابة بالعربي أو الإنجليزي أو دمج الرموز الكيميائية بحرية.</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                {!currentQ.manualReviewOnly && <button
                  type="button"
                  onClick={handleGrade}
                  disabled={isGrading}
                  className={`px-5 py-3 rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 ${
                    isGrading 
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-pink-600 via-rose-600 to-purple-600 text-white shadow-pink-200 hover:shadow-lg hover:opacity-95'
                  }`}
                >
                  {isGrading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>طارق والذكاء الاصطناعي بيصححوا الورقة... ⏳</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{currentEval ? 'إعادة التصحيح والتقييم 🤖' : 'تصحيح الإجابة بالذكاء الاصطناعي 🤖✨'}</span>
                    </>
                  )}
                </button>}

                <button
                  type="button"
                  onClick={() => setShowModelAnswer(!showModelAnswer)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    showModelAnswer 
                      ? 'border-purple-300 bg-purple-100 text-purple-800' 
                      : 'border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showModelAnswer ? 'إخفاء نموذج الإجابة ✕' : isHany ? 'عرض نموذج الإجابة والميكانيزم 🧪' : 'عرض نموذج الإجابة 🧪'}</span>
                </button>
              </div>
              {currentQ.manualReviewOnly && <div className="rounded-xl border border-purple-200 bg-purple-50 p-3 text-xs text-slate-700 space-y-2">
                <p>قارني إجابتك بحل الدليل، بما فيه الشحنات والروابط والاتجاهات الفراغية. المراجعة ذاتية لهذه الأسئلة.</p>
                <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(currentSubmission.reviewed)} onChange={event => setUserSubmissions(previous => ({ ...previous, [questionKey]: { ...previous[questionKey], reviewed: event.target.checked } }))} />راجعت إجابتي مع حل المصدر</label>
              </div>}

              {gradeError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{gradeError}</span>
                </div>
              )}
            </div>

            {/* Right Column: AI Grading Results & Model Answer */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/70">
              
              {/* If Graded: Show Evaluation Card */}
              {currentEval && (
                <div className="space-y-4">
                  {/* Score Banner */}
                  <div className="p-4 rounded-2xl bg-white border border-pink-200 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-[11px] font-bold text-slate-500">الدرجة المستحقة في السؤال:</span>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-black text-pink-700">{currentEval.awardedMarks}</span>
                        <span className="text-xs font-bold text-slate-400">/ 5 درجات</span>
                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          %{currentEval.percentage}
                        </span>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-2xl bg-pink-100 flex items-center justify-center text-pink-600">
                      {currentEval.awardedMarks >= 4 ? '🌟' : currentEval.awardedMarks >= 2.5 ? '👍' : '📖'}
                    </div>
                  </div>

                  {/* Tarek's Romantic Message */}
                  {currentEval.tarekFeedback && (
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50 via-rose-50 to-purple-50 border border-pink-200 shadow-xs space-y-2">
                      <div className="flex items-center gap-2 text-xs font-black text-pink-700">
                        <Heart className="w-4 h-4 fill-pink-500 text-pink-500" />
                        <span>رسالة حب وتشجيع من طارق 💖:</span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                        "{currentEval.tarekFeedback}"
                      </p>
                      <div className="text-left">
                        <span className="text-[10px] font-bold text-pink-600">حبيبك ومهندسك طارق 💍</span>
                      </div>
                    </div>
                  )}

                  {/* Rubric Points Checklist */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <span>📋 ميزان الدرجات الخمس (Rubric):</span>
                    </h4>
                    <div className="space-y-2">
                      {currentEval.pointsBreakdown?.map((pt, i) => (
                        <div 
                          key={i} 
                          className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-all ${
                            pt.earned 
                              ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' 
                              : 'bg-rose-50/60 border-rose-200 text-rose-900'
                          }`}
                        >
                          <div className="shrink-0 mt-0.5">
                            {pt.earned ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <XCircle className="w-4 h-4 text-rose-500" />
                            )}
                          </div>
                          <div className="space-y-0.5 flex-1">
                            <span className="font-bold">{pt.pointText}</span>
                            {pt.note && (
                              <p className="text-[11px] opacity-80 leading-relaxed">
                                {pt.note}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths & Improvements */}
                  {(currentEval.strengths?.length > 0 || currentEval.improvements?.length > 0) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {currentEval.strengths?.length > 0 && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                          <span className="text-[11px] font-bold text-emerald-800">نقاط القوة والإتقان:</span>
                          <ul className="text-[10px] text-emerald-700 space-y-0.5">
                            {currentEval.strengths.map((str, idx) => (
                              <li key={idx}>• {str}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {currentEval.improvements?.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                          <span className="text-[11px] font-bold text-amber-800">نصائح للتحسين:</span>
                          <ul className="text-[10px] text-amber-700 space-y-0.5">
                            {currentEval.improvements.map((imp, idx) => (
                              <li key={idx}>• {imp}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Waiting State: Shown ONLY when NOT evaluated yet and model answer is NOT revealed */}
              {!currentEval && !showModelAnswer && (
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center p-6 text-center space-y-3 rounded-2xl border-2 border-dashed border-pink-200 bg-white/70">
                  <div className="w-14 h-14 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center text-2xl shadow-xs">
                    🌸
                  </div>
                  <div className="space-y-1.5 max-w-sm">
                    <h4 className="text-sm font-black text-slate-800">
                      في انتظار إجابتك الجميلة يا دكتورة شيرين 💖
                    </h4>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {currentQ.manualReviewOnly ? 'حلي بالورقة والقلم أو اكتبي إجابتك، ثم اكشفي حل الدليل وقارني كل جزء ورسمة. تقدري تعلّمي على السؤال بعد المراجعة.' : <>صوّري حلك بالورقة والقلم أو اكتبي إجابتك، واضغطي <strong>«تصحيح الإجابة بالذكاء الاصطناعي»</strong> عشان تظهر النتيجة وميزان الـ 5 درجات ورسالة طارق هنا فوراً!</>}
                    </p>
                  </div>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setShowModelAnswer(true)}
                      className="px-3.5 py-1.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs font-bold transition-colors inline-flex items-center gap-1.5 shadow-xs"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>عايزة تشوفي نموذج الإجابة الآن؟ 🧪</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Model Answer (ONLY when explicitly requested by user) */}
              {showModelAnswer && (
                <div className="space-y-3 p-4 sm:p-5 rounded-2xl bg-white border border-purple-200 shadow-xs animate-in fade-in duration-200">
                  <div className="flex items-center justify-between border-b border-purple-100 pb-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-purple-700">
                      <BookOpen className="w-4 h-4" />
                      <span>{currentQ.sourceArtwork ? 'الحل الأصلي من دليل الحلول' : `نموذج الإجابة التدريبي — ${doctor?.nameAr || 'المحاضرة'}:`}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowModelAnswer(false)}
                      className="text-slate-400 hover:text-slate-600 text-[11px] font-bold"
                    >
                      إخفاء ✕
                    </button>
                  </div>

                  {currentQ.ideal_answer?.source_file && <div className="text-xs text-slate-500 space-y-1"><p>المصدر:</p><p dir="ltr" className="break-words text-left">{currentQ.ideal_answer.source_file}</p>{currentQ.ideal_answer.source_locator ? <p dir="ltr" className="text-left break-words">{currentQ.ideal_answer.source_locator}</p> : <p>{currentQ.ideal_answer.source_label || 'صفحات PDF'}: <bdi dir="ltr">{currentQ.ideal_answer.source_pages || currentQ.ideal_answer.source_page}</bdi></p>}</div>}
                  {currentQ.sourceArtwork && <SourceQuestionArtwork key={`${currentQ.id}-answer`} artwork={currentQ.sourceArtwork} answer />}
                  {/* Key Rubric Points */}
                  {currentQ.ideal_answer?.key_points?.length > 0 && <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-600">نقاط مراجعة الإجابة النموذجية:</span>
                    <ol className="text-xs space-y-1 text-slate-700 pr-4 list-decimal">
                      {currentQ.ideal_answer?.key_points?.map((pt, idx) => (
                        <li key={idx} className="leading-relaxed">{pt}</li>
                      ))}
                    </ol>
                  </div>}

                  {/* Official Explanation */}
                  {currentQ.ideal_answer?.explanation && <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5 leading-relaxed">
                    <span className="font-bold text-slate-800 block">الشرح والتفاصيل:</span>
                    {currentQ.ideal_answer?.explanation?.split(/\n\s*\n/).map((paragraph, index) => <p key={index} dir={paragraph.startsWith('English:') ? 'ltr' : 'auto'} className={`whitespace-pre-line text-xs ${paragraph.startsWith('English:') ? 'text-left' : ''}`}>{paragraph}</p>)}
                  </div>}

                  {/* Render Visual Mechanism/Diagram if available */}
                  {currentQ.ideal_answer?.diagram_type && (
                    <div className="pt-2">
                      <ChemicalDiagram type={currentQ.ideal_answer.diagram_type} />
                    </div>
                  )}
                </div>
              )}

              {/* Bot consultation shortcut */}
              {onAskChatbot && !currentQ.sourceArtwork && (
                <div className="p-3 rounded-xl bg-pink-50 border border-pink-200 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-pink-800">
                    <Bot className="w-4 h-4 text-pink-600" />
                    <span>عايزة تسألي شات بوت الكيمياء عن السؤال ده؟</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAskChatbot(`اشرح لي بالتفصيل إجابة سؤال ${doctor?.nameAr || 'المحاضرة'} في موضوع ${currentQ.topic}: ${currentQ.question_ar}`);
                      onClose();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-pink-600 text-white font-bold hover:bg-pink-700 transition-colors"
                  >
                    اسألي الشات بوت 🤖
                  </button>
                </div>
              )}
            </div>

          </div>
        )}

        {/* Footer Navigation */}
        <footer className="px-4 sm:px-6 py-3 bg-white border-t border-pink-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => {
              if (currentIndex > 0) {
                goToQuestion(currentIndex - 1);
              }
            }}
            disabled={currentIndex === 0}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
              currentIndex === 0 
                ? 'opacity-40 border-slate-200 text-slate-400 cursor-not-allowed'
                : 'border-pink-200 text-slate-700 hover:bg-pink-50'
            }`}
          >
            <ArrowRight className="w-4 h-4" />
            <span>السؤال السابق</span>
          </button>

          <span dir="ltr" className="text-xs font-bold text-slate-500">
            {currentIndex + 1} / {questions.length}
          </span>

          <button
            type="button"
            onClick={() => {
              if (currentIndex < questions.length - 1) {
                goToQuestion(currentIndex + 1);
              } else {
                if (sourceOnly) { onClose(); return; }
                setShowReport(true);
                // Dispatch auto report email
                try {
                  const signature = JSON.stringify(evaluations);
                  if (gradedQuestionsCount > 0 && signature !== lastReportRef.current) {
                    lastReportRef.current = signature;
                    void sendAutomaticExamReport({
                      doctorName: doctor?.nameAr || 'الكيمياء العضوية',
                      examTitle: title || 'امتحان الأسئلة المقالية والميكانيزمات',
                      examType: 'أسئلة مقالية وميكانيزمات (ورقة وقلم)',
                      score: totalMarksEarned.toFixed(1),
                      maxMarks: gradedQuestionsCount * 5,
                      percentage: overallPercentage
                    }).catch(() => {});

                    // Dispatch instant push notification to Tarek's Telegram
                    notifyExamCompleted({
                      doctorName: doctor?.nameAr || 'الكيمياء العضوية',
                      examTitle: title || 'امتحان الأسئلة المقالية والميكانيزمات',
                      score: totalMarksEarned.toFixed(1),
                      total: gradedQuestionsCount * 5,
                      percentage: overallPercentage,
                      examType: 'أسئلة مقالية وميكانيزمات'
                    });
                  }
                } catch (e) {
                  console.warn('Auto email error:', e);
                }
              }
            }}
            className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-pink-200 transition-all"
          >
            <span>{currentIndex === questions.length - 1 ? (sourceOnly ? 'إنهاء المراجعة' : 'عرض التقرير النهائي 📊') : 'السؤال التالي'}</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </footer>

      </div>
    </div>
  );
}
