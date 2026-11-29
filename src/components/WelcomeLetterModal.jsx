import React, { useState, useEffect } from 'react';
import { X, Heart, Sparkles, Gift, Mail, Check, Feather, ChevronRight, ChevronLeft, Shuffle, BookOpen } from 'lucide-react';
import confetti from 'canvas-confetti';
import { LOVE_LETTERS } from '../data/loveLettersData.js';

export default function WelcomeLetterModal({ isOpen, onClose }) {
  const [isOpened, setIsOpened] = useState(false);
  const [activeLetterIndex, setActiveLetterIndex] = useState(0);
  const [showArchive, setShowArchive] = useState(false);

  // Pick a fresh letter index on open
  useEffect(() => {
    if (isOpen) {
      try {
        const savedIndex = localStorage.getItem('shery_last_letter_idx');
        const parsedIndex = savedIndex === null ? -1 : Number(savedIndex);
        const lastIdx = Number.isInteger(parsedIndex) && parsedIndex >= 0 && parsedIndex < LOVE_LETTERS.length
          ? parsedIndex : -1;
        const nextIdx = (lastIdx + 1) % LOVE_LETTERS.length;
        setActiveLetterIndex(nextIdx);
      } catch {
        setActiveLetterIndex(0);
      }
      setIsOpened(false);
      setShowArchive(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !isOpened) return;
    try {
      localStorage.setItem('shery_last_letter_idx', activeLetterIndex.toString());
    } catch {
      // Reading letters remains available if browser storage is full or disabled.
    }
  }, [isOpen, isOpened, activeLetterIndex]);

  if (!isOpen) return null;

  const currentLetter = LOVE_LETTERS[activeLetterIndex] || LOVE_LETTERS[0];

  const handleOpenLetter = () => {
    setIsOpened(true);
    confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#f43f5e', '#fb7185', '#fda4af', '#f472b6']
    });
  };

  const handleNextLetter = () => {
    setActiveLetterIndex((prev) => (prev + 1) % LOVE_LETTERS.length);
  };

  const handlePrevLetter = () => {
    setActiveLetterIndex((prev) => (prev - 1 + LOVE_LETTERS.length) % LOVE_LETTERS.length);
  };

  const handleRandomLetter = () => {
    let rand = Math.floor(Math.random() * LOVE_LETTERS.length);
    if (rand === activeLetterIndex && LOVE_LETTERS.length > 1) {
      rand = (rand + 1) % LOVE_LETTERS.length;
    }
    setActiveLetterIndex(rand);
    confetti({ particleCount: 30, spread: 45 });
  };

  const handleAcceptGift = () => {
    localStorage.setItem('shery_welcome_letter_seen', 'true');
    confetti({ particleCount: 70, spread: 60 });
    onClose();
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-pink-950/50 backdrop-blur-md animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="جواب طارق لشيري" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-xl w-full p-5 sm:p-8 border-2 border-pink-300 shadow-2xl relative overflow-hidden text-center max-h-[92vh] overflow-y-auto">
        
        {/* Soft decorative background glows */}
        <div className="absolute -top-10 -right-10 w-44 h-44 bg-pink-200/50 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-rose-200/50 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!isOpened ? (
          /* ENVELOPE / SEALED VIEW */
          <div className="py-8 space-y-6 animate-fadeIn">
            <div className="relative w-28 h-28 mx-auto">
              <div className="w-full h-full rounded-3xl bg-gradient-to-tr from-pink-500 via-rose-400 to-pink-400 flex items-center justify-center text-white shadow-xl shadow-pink-300 animate-float">
                <Mail className="w-14 h-14" />
              </div>
              <span className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-rose-600 text-white flex items-center justify-center text-sm shadow-md border-2 border-white">
                💌
              </span>
            </div>

            <div>
              <span className="px-3.5 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200">
                إهداء خاص وحصري 💍
              </span>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-800 mt-2">
                جواب حب جديد مخصوص لـ شيري 🌸
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                رسالة سرية متجددة مجهزهالك الباشمهندس طارق عطاالله لدعمك في مشوار ماجستير الكيمياء
              </p>
            </div>

            <button
              onClick={handleOpenLetter}
              className="py-3.5 px-8 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-black text-sm sm:text-base shadow-lg shadow-pink-200 hover:scale-105 active:scale-95 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
            >
              <Heart className="w-5 h-5 fill-white" />
              <span>افتحي جواب طارق 💕</span>
            </button>
          </div>
        ) : (
          /* UNSEALED / ROMANTIC LETTER VIEW */
          <div className="space-y-5 text-right animate-fadeIn">
            
            {/* Letter Header with Portrait & Navigation */}
            <div className="text-center pb-3 border-b border-pink-100 flex flex-col items-center">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden border-3 border-pink-300 shadow-lg shadow-pink-200 mb-2 bg-pink-100">
                <img 
                  src="/tarek_shery_avatar.jpg" 
                  alt="المهندس طارق ودكتورة شيري" 
                  className="w-full h-full object-cover" 
                />
              </div>

              {/* Letter Counter Badge */}
              <div className="flex flex-wrap justify-center items-center gap-2 mb-1">
                <span className="px-3 py-0.5 rounded-full bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200">
                  💌 جواب {activeLetterIndex + 1} من {LOVE_LETTERS.length}
                </span>
                <span className="text-xs text-rose-400 font-bold">
                  {currentLetter.date}
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-black text-slate-800">
                {currentLetter.title}
              </h3>
              <span className="text-xs font-bold text-pink-600 mt-0.5">
                من: م/ الطارق عطاالله • حبيبك وسندك 💍
              </span>
            </div>

            {/* Letter Body */}
            <div className="p-3 sm:p-6 rounded-3xl bg-gradient-to-br from-pink-50/80 via-rose-50/50 to-pink-100/40 border border-pink-200/90 text-xs sm:text-sm text-slate-800 leading-loose space-y-3 font-medium">
              {currentLetter.content.map((paragraph, i) => (
                <p key={i}>
                  {paragraph}
                </p>
              ))}
              
              <div className="pt-3 border-t border-pink-200/60 font-bold text-pink-700 flex items-center justify-between flex-wrap gap-2">
                <span>{currentLetter.closing}</span>
                <Heart className="w-4 h-4 fill-pink-500 text-pink-500" />
              </div>
            </div>

            {/* Letter Controls: Next, Prev, Random */}
            <div className="grid grid-cols-[44px_minmax(0,1fr)_44px] sm:grid-cols-[auto_minmax(0,1fr)_auto] items-stretch gap-2 p-1.5 bg-pink-50/80 rounded-2xl border border-pink-200">
              <button
                type="button"
                onClick={handlePrevLetter}
                className="min-h-11 flex items-center justify-center gap-1 py-2 px-2 sm:px-3 rounded-xl bg-white hover:bg-pink-100 text-pink-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="الجواب السابق"
              >
                <ChevronRight className="w-4 h-4" />
                <span className="hidden sm:inline">السابق</span>
              </button>

              <button
                type="button"
                onClick={handleRandomLetter}
                className="min-h-11 flex items-center justify-center gap-1.5 py-2 px-2 sm:px-3 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                title="سحب جواب حب عشوائي آخر"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>سحب جواب تاني 🎲</span>
              </button>

              <button
                type="button"
                onClick={handleNextLetter}
                className="min-h-11 flex items-center justify-center gap-1 py-2 px-2 sm:px-3 rounded-xl bg-white hover:bg-pink-100 text-pink-700 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="الجواب التالي"
              >
                <span className="hidden sm:inline">التالي</span>
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* All Letters Archive Drawer Trigger */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => setShowArchive(!showArchive)}
                className="text-xs text-pink-600 hover:text-pink-700 font-bold underline inline-flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{showArchive ? 'إخفاء قائمة كل الجوابات' : `عرض قائمة كل جوابات طارق الـ (${LOVE_LETTERS.length}) 💌`}</span>
              </button>

              {showArchive && (
                <div className="mt-3 p-3 rounded-2xl bg-white border border-pink-200 shadow-sm max-h-48 overflow-y-auto space-y-1.5 text-right text-xs">
                  {LOVE_LETTERS.map((letItem, idx) => (
                    <button
                      key={letItem.id}
                      onClick={() => {
                        setActiveLetterIndex(idx);
                        setShowArchive(false);
                      }}
                      className={`w-full text-right p-2 rounded-xl transition-colors flex items-center justify-between cursor-pointer ${
                        idx === activeLetterIndex
                          ? 'bg-pink-100 text-pink-800 font-bold border border-pink-200'
                          : 'hover:bg-pink-50 text-slate-700'
                      }`}
                    >
                      <span className="truncate">{idx + 1}. {letItem.title}</span>
                      <span className="text-[10px] text-pink-500 font-mono shrink-0 mr-2">{letItem.date}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Accept / Close Button */}
            <button
              onClick={handleAcceptGift}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-200 hover:scale-102 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>شكراً يا حبيبي على كلامك الجميل.. يلا أذاكر بقلب جامد! 🌸</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
