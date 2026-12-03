import { trackActivity } from '../services/auditService.js';
import React, { useState } from 'react';
import { RotateCw, ChevronRight, ChevronLeft, Sparkles, CheckCircle2, Bookmark, Lightbulb, BookOpen } from 'lucide-react';

export default function FlashcardsView({ flashcards = [], summaries = [], onEarnPoints }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredCards, setMasteredCards] = useState(new Set());
  const [showHint, setShowHint] = useState(false);
  const [activeTab, setActiveTab] = useState('flashcards'); // 'flashcards' | 'summaries'

  const currentCard = flashcards[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setShowHint(false);
    setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
  };

  const toggleMastered = (cardId) => {
    trackActivity("action", { action: "flashcard_mastered", cardId, front: currentCard?.front, mastered: !masteredCards.has(cardId) });
    if (!masteredCards.has(cardId)) onEarnPoints?.(15, 'flashcard', { title: currentCard?.front });
    setMasteredCards((prev) => {
      const next = new Set(prev);
      if (next.has(cardId)) {
        next.delete(cardId);
      } else {
        next.add(cardId);
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      {/* Sub-tabs: Flashcards vs Capsules */}
      <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3">
        <button
          onClick={() => setActiveTab('flashcards')}
          className={`min-w-0 flex-1 px-3 sm:px-5 py-2.5 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'flashcards'
              ? 'bg-pink-500 text-white shadow-md shadow-pink-200'
              : 'bg-white/80 text-slate-600 hover:bg-pink-50 border border-pink-200'
          }`}
        >
          <RotateCw className="w-4 h-4" />
          <span>كروت المذاكرة السريعة (Flashcards)</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-white/20 text-white">
            {flashcards.length}
          </span>
        </button>

        {summaries.length > 0 && <button
          onClick={() => setActiveTab('summaries')}
          className={`min-w-0 flex-1 px-3 sm:px-5 py-2.5 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
            activeTab === 'summaries'
              ? 'bg-pink-500 text-white shadow-md shadow-pink-200'
              : 'bg-white/80 text-slate-600 hover:bg-pink-50 border border-pink-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>كبسولات الملف والقواعد الذهبية</span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-pink-100 text-pink-700">
            {summaries.length}
          </span>
        </button>}
      </div>

      {activeTab === 'flashcards' ? (
        flashcards.length === 0 ? (
          <div className="glass-card rounded-3xl p-6 sm:p-12 text-center border border-pink-200">
            <Sparkles className="w-12 h-12 text-pink-300 mx-auto mb-3" />
            <h4 className="text-base font-bold text-slate-700">لا توجد كروت مضافة حتى الآن</h4>
            <p className="text-xs text-slate-400 mt-1">
              يقدر طارق يضيف كروت للملف ده من لوحة التحكم.
            </p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-4">
            {/* Progress & Card count */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500 px-2">
              <span>كارت {currentIndex + 1} من {flashcards.length}</span>
              <span className="text-pink-600">
                حفظتي {masteredCards.size} كروت حتى الآن ✨
              </span>
            </div>

            {/* 3D Flip Card */}
            <div 
              role="button"
              tabIndex={0}
              aria-label="قلب كارت المراجعة"
              onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.currentTarget.click(); } }}
              onClick={() => { trackActivity('action', { action: 'flashcard_flipped', front: currentCard?.front, cardId: currentCard?.id, showAnswer: !isFlipped }); setIsFlipped(!isFlipped); }}
              className="relative w-full min-h-[320px] sm:min-h-[360px] cursor-pointer perspective-1000 group"
            >
              <div 
                className={`w-full h-full min-h-[320px] sm:min-h-[360px] duration-500 transform-style-3d transition-transform rounded-3xl p-4 sm:p-8 flex flex-col justify-between relative shadow-lg ${
                  isFlipped ? 'rotate-y-180 bg-gradient-to-br from-rose-50 via-pink-100 to-pink-200/90 border-2 border-pink-300' : 'bg-white/95 border-2 border-pink-200/80 hover:border-pink-300'
                }`}
              >
                {/* Front Side */}
                <div className={`flex flex-col justify-between h-full backface-hidden ${isFlipped ? 'hidden' : 'flex'}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <span className="px-3 py-1 rounded-xl bg-pink-100 text-pink-700 text-xs font-bold">
                        سؤال / مفهوم عضوي 💡
                      </span>
                      <span className="text-xs text-slate-400 flex items-center gap-1">
                        <RotateCw className="w-3.5 h-3.5" />
                        اضغطي لقلب الكارت
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-slate-800 leading-relaxed mt-4">
                      {currentCard?.front}
                    </h3>
                  </div>

                  <div>
                    {currentCard?.hint && (
                      <div className="mt-4">
                        {showHint ? (
                          <div className="p-3 rounded-xl bg-amber-50 text-amber-800 text-xs border border-amber-200 flex items-center gap-2">
                            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>تلميح: {currentCard.hint}</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShowHint(true);
                            }}
                            className="text-xs text-pink-500 hover:text-pink-700 font-semibold flex items-center gap-1"
                          >
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>عايزة تلميح؟</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Back Side */}
                <div className={`flex flex-col justify-between h-full backface-hidden rotate-y-180 ${!isFlipped ? 'hidden' : 'flex'}`}>
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                      <span className="px-3 py-1 rounded-xl bg-pink-500 text-white text-xs font-bold">
                        الناتج والتفسير العلمي ✨
                      </span>
                      <span className="text-xs text-pink-600 font-semibold flex items-center gap-1">
                        <RotateCw className="w-3.5 h-3.5" />
                        قلب للوجه الآخر
                      </span>
                    </div>

                    <p className="text-base sm:text-lg font-semibold text-slate-800 leading-relaxed whitespace-pre-line mt-2">
                      {currentCard?.back}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-pink-200/60 flex items-center justify-between">
                    <span className="text-xs text-pink-600 font-medium">
                      برافو يا شيري، المذاكرة الذكية بتفرق! ❤️
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Navigation & Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-[auto_minmax(0,1fr)_auto] gap-2 sm:gap-3 pt-2">
              <button
                onClick={handlePrev}
                className="order-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white hover:bg-pink-50 text-slate-700 text-sm font-semibold border border-pink-200 shadow-sm transition-all"
              >
                <ChevronRight className="w-4 h-4" />
                <span>السابق</span>
              </button>

              <button
                onClick={() => currentCard && toggleMastered(currentCard.id)}
                className={`order-3 col-span-2 sm:order-2 sm:col-span-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-bold border transition-all ${
                  currentCard && masteredCards.has(currentCard.id)
                    ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                    : 'bg-white hover:bg-pink-50 text-slate-700 border-pink-200'
                }`}
              >
                <CheckCircle2 className={`w-4 h-4 ${currentCard && masteredCards.has(currentCard.id) ? 'text-white' : 'text-slate-400'}`} />
                <span>
                  {currentCard && masteredCards.has(currentCard.id) ? 'حفظتها خلاص ✓ (+15 قلوب)' : 'علمي عليها لما تحفظيها'}
                </span>
              </button>

              <button
                onClick={handleNext}
                className="order-2 sm:order-3 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-white hover:bg-pink-50 text-slate-700 text-sm font-semibold border border-pink-200 shadow-sm transition-all"
              >
                <span>التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )
      ) : (
        /* Summaries / Capsules View */
        <div className="space-y-4 max-w-3xl mx-auto">
          {summaries.length === 0 ? (
            <div className="glass-card rounded-3xl p-6 sm:p-12 text-center border border-pink-200">
              <BookOpen className="w-12 h-12 text-pink-300 mx-auto mb-3" />
              <h4 className="text-base font-bold text-slate-700">لا توجد كبسولات مضافة حتى الآن</h4>
              <p className="text-xs text-slate-400 mt-1">
                الباشمهندس طارق يقدر يضيف ملخصات وكبسولات سريعة من لوحة التحكم!
              </p>
            </div>
          ) : (
            summaries.map((sum) => (
              <div 
                key={sum.id}
                className="glass-card rounded-3xl p-4 sm:p-7 border border-pink-200/80 hover:shadow-lg transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="px-3 py-1 rounded-xl bg-pink-100 text-pink-700 text-xs font-bold">
                    {sum.type === 'capsule' ? 'كبسولة ذهبية 💊' : 'ملخص محاضرة 📝'}
                  </span>
                  <span className="text-xs text-slate-400">
                    {sum.doctorId || 'كيمياء عضوية'}
                  </span>
                </div>
                <h4 className="text-lg font-bold text-slate-800 mb-3">
                  {sum.title}
                </h4>
                <div className="bg-pink-50/40 rounded-2xl p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-line border border-pink-100">
                  {sum.content}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
