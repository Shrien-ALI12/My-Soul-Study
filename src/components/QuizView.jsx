import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { trackActivity } from '../services/auditService.js';
import { HelpCircle, CheckCircle2, XCircle, Award, Sparkles, Heart, ChevronLeft, RotateCcw, Lightbulb, Bot } from 'lucide-react';

export default function QuizView({ questions = [], courseTitle, onEarnPoints, onAskChatbot }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [userAnswers, setUserAnswers] = useState({});

  if (!questions || questions.length === 0) {
    return (
      <div className="glass-card rounded-3xl p-6 sm:p-12 text-center border border-pink-200">
        <HelpCircle className="w-16 h-16 text-pink-300 mx-auto mb-4 animate-float" />
        <h3 className="text-lg font-bold text-slate-700 mb-2">لا توجد أسئلة مضافة في هذا القسم بعد</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          الباشمهندس طارق يقدر يرفع ملف JSON للأسئلة أو يضيف أسئلة جديدة من لوحة التحكم في ثواني! 🌸
        </p>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const isCorrect = selectedOption === currentQ.correctAnswer;

  const triggerConfetti = () => {
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#f472b6', '#fb7185', '#fda4af', '#f43f5e']
    });
  };

  const handleSelectOption = (idx) => {
    if (isSubmitted) return;
    setSelectedOption(idx);
  };

  const handleSubmitAnswer = () => {
    if (selectedOption === null || isSubmitted) return;
    setIsSubmitted(true);
    const correct = selectedOption === currentQ.correctAnswer;
    trackActivity('exam_answer', { mode: 'review', examTitle: courseTitle, question: currentQ.question, selected: currentQ.options?.[selectedOption], correct: currentQ.options?.[currentQ.correctAnswer], isCorrect: correct, questionIndex: currentIndex + 1 });

    if (correct) {
      setScore((prev) => prev + 1);
      triggerConfetti();
      if (onEarnPoints) onEarnPoints(20, 'quiz', { title: courseTitle, detail: currentQ.question });
    }

    setUserAnswers((prev) => ({
      ...prev,
      [currentIndex]: {
        selected: selectedOption,
        isCorrect: correct
      }
    }));
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsSubmitted(false);
    } else {
      setQuizFinished(true);
      trackActivity('exam_completed', { mode: 'review', examTitle: courseTitle, score, total: questions.length, percentage: Math.round(score / questions.length * 100), answers: questions.map((question, index) => ({ question: question.question, selected: question.options?.[userAnswers[index]?.selected], isCorrect: userAnswers[index]?.isCorrect })) }, { immediate: true });
      triggerConfetti();
    }
  };

  const handleRestartQuiz = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setIsSubmitted(false);
    setScore(0);
    setQuizFinished(false);
    setUserAnswers({});
  };

  if (quizFinished) {
    const percentage = Math.round((score / questions.length) * 100);
    return (
      <div className="max-w-xl mx-auto glass-card rounded-3xl p-4 sm:p-10 border border-pink-200 text-center shadow-xl">
        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-400 to-rose-300 mx-auto flex items-center justify-center text-white mb-5 shadow-lg shadow-pink-200">
          <Award className="w-10 h-10 animate-bounce" />
        </div>

        <h3 className="text-2xl font-black text-slate-800 mb-2">
          {percentage >= 80 ? 'ما شاء الله يا روح قلبي! دكتورة متألقة 🌸' : 'أداء جميل يا شيري، والممارسة بتصنع العباقرة! ❤️'}
        </h3>
        <p className="text-sm text-slate-500 mb-6">
          خلصتي اختبار: {courseTitle}
        </p>

        <div className="bg-pink-50/70 rounded-2xl p-6 border border-pink-100 mb-6">
          <div className="text-4xl font-black text-pink-600 mb-1">
            {score} / {questions.length}
          </div>
          <div className="text-xs font-semibold text-pink-500">
            النسبة: {percentage}% • حصلتي على +{score * 20} نقطة حب جديدة!
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white/90 border border-pink-200 text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
          "طارق فخور بيكي يا شيري في كل خطوة، حتى لو سؤال وقع منك ده بيعلمنا ونثبت المعلومة أكتر.. كملي يا بطلة الماستر!" 💕
        </div>

        <button
          onClick={handleRestartQuiz}
          className="w-full py-3 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-pink-200 transition-all hover:scale-102"
        >
          <RotateCcw className="w-4 h-4" />
          <span>إعادة الاختبار مرة تانية</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Progress header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500 px-2">
        <span>السؤال {currentIndex + 1} من {questions.length}</span>
        <div className="flex items-center gap-1 text-pink-600">
          <Heart className="w-4 h-4 fill-pink-500 text-pink-500" />
          <span>النقاط المكتسبة: {score * 20}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2.5 bg-pink-100 rounded-full overflow-hidden">
        <div 
          className="h-full bg-gradient-to-r from-pink-500 to-rose-400 transition-all duration-300 rounded-full"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="glass-card rounded-3xl p-4 sm:p-8 border border-pink-200 shadow-md">
        <div className="flex items-start gap-3 mb-6">
          <span className="w-8 h-8 rounded-xl bg-pink-100 text-pink-700 font-bold text-sm flex items-center justify-center shrink-0 border border-pink-200">
            {currentIndex + 1}
          </span>
          <h3 className="text-base sm:text-lg font-bold text-slate-800 leading-relaxed">
            {currentQ.question}
          </h3>
        </div>

        {/* Options list */}
        <div className="space-y-3 mb-6">
          {currentQ.options?.map((opt, idx) => {
            let optionStyle = "border-pink-100 hover:border-pink-300 bg-white/70 text-slate-700";

            if (selectedOption === idx) {
              optionStyle = "border-pink-500 bg-pink-50/80 text-pink-900 font-semibold shadow-xs";
            }

            if (isSubmitted) {
              if (idx === currentQ.correctAnswer) {
                optionStyle = "border-emerald-500 bg-emerald-50/90 text-emerald-900 font-bold shadow-xs";
              } else if (selectedOption === idx && idx !== currentQ.correctAnswer) {
                optionStyle = "border-rose-500 bg-rose-50/90 text-rose-900 font-bold";
              } else {
                optionStyle = "opacity-50 border-slate-100 bg-white/40 text-slate-400";
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isSubmitted}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-right p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 text-sm sm:text-base ${optionStyle}`}
              >
                <span>{opt}</span>
                {isSubmitted && idx === currentQ.correctAnswer && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                )}
                {isSubmitted && selectedOption === idx && idx !== currentQ.correctAnswer && (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Result & Explanation Box */}
        {isSubmitted && (
          <div className="space-y-4 pt-4 border-t border-pink-100 animate-fadeIn">
            {/* Scientific Explanation */}
            {currentQ.explanation && (
              <div className="p-4 rounded-2xl bg-pink-50/70 border border-pink-200/80 text-xs sm:text-sm text-slate-700 leading-relaxed">
                <div className="font-bold text-pink-700 mb-1 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-pink-500" />
                  <span>الشرح والتفسير العلمي:</span>
                </div>
                <p>{currentQ.explanation}</p>
              </div>
            )}

            {/* Tarek's Loving Note */}
            {currentQ.tarekNote && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-100/70 via-pink-100/60 to-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-900 leading-relaxed">
                <div className="font-bold text-rose-700 mb-1 flex items-center gap-1.5">
                  <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                  <span>رسالة حب وفخر من طارق:</span>
                </div>
                <p className="font-medium italic">"{currentQ.tarekNote}"</p>
              </div>
            )}

            {/* Ask Tarek Directly */}
            {onAskChatbot && (
              <button
                type="button"
                onClick={() => {
                  const prompt = `حبيبي طارق، أنا براجع أسئلة ملف ${courseTitle || 'الكيمياء العضوية'}، والسؤال ده محتاجة تفهمني فكرته وميكانيزم حله بالتفصيل يا روحي:\n• السؤال: ${currentQ.question}\n• الخيارات: ${currentQ.options?.join(' | ')}\n• الإجابة الصحيحة: ${currentQ.options?.[currentQ.correctAnswer]}\n• الشرح المذكور: ${currentQ.explanation || 'غير محدد'}\nاشرحلي الميكانيزم والقاعدة اللي بنحل بيها خطوة بخطوة يا حبيبي 🌸`;
                  onAskChatbot(prompt);
                }}
                className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-pink-100/80 via-rose-100 to-pink-50 hover:from-pink-200 hover:to-rose-200 text-pink-800 text-xs sm:text-sm font-bold border border-pink-300/80 flex items-center justify-center gap-2 shadow-2xs transition-all hover:scale-101 cursor-pointer"
              >
                <Heart className="w-4 h-4 fill-pink-600 text-pink-600 animate-pulse" />
                <span>مش فاهمة السؤال كويس؟ اسألي حبيبك طارق يفهّمهالك خطوة بخطوة 💡❤️</span>
              </button>
            )}
          </div>
        )}

        {/* Action button */}
        <div className="mt-6 pt-4 border-t border-pink-100">
          {!isSubmitted ? (
            <button
              onClick={handleSubmitAnswer}
              disabled={selectedOption === null}
              className={`w-full py-3 rounded-2xl font-bold text-sm transition-all shadow-md ${
                selectedOption !== null
                  ? 'bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white shadow-pink-200 hover:scale-102 cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
              }`}
            >
              تأكيد الإجابة والتحقق ✓
            </button>
          ) : (
            <button
              onClick={handleNextQuestion}
              className="w-full py-3 rounded-2xl font-bold text-sm bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white flex items-center justify-center gap-2 shadow-md shadow-pink-200 transition-all hover:scale-102"
            >
              <span>{currentIndex + 1 === questions.length ? 'إنهاء الاختبار وعرض النتيجة 🎉' : 'السؤال التالي'}</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
