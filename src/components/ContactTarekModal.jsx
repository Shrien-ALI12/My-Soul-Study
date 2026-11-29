import React, { useState, useEffect } from 'react';
import { X, Phone, MessageCircle, Heart, Sparkles, Copy, Check, MessageSquareHeart, RefreshCw } from 'lucide-react';
import { LOVE_MESSAGES } from '../data/loveMessagesData.js';

const TAREK_PHONE = "01061258009";
const TAREK_INT_PHONE = "201061258009";
const WHATSAPP_MESSAGE = encodeURIComponent("حبيبي طارق، أنا في منصة المذاكرة ووحشتني أوي.. محتاجة أسمع صوتك ودعمك يا روح قلبي ❤️");

export default function ContactTarekModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuoteIndex(Math.floor(Math.random() * LOVE_MESSAGES.length));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyNumber = () => {
    navigator.clipboard?.writeText(TAREK_PHONE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleNextQuote = () => {
    setQuoteIndex((prev) => (prev + 1) % LOVE_MESSAGES.length);
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-pink-950/45 backdrop-blur-md animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="التواصل مع طارق" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-md w-full p-6 sm:p-8 border-2 border-pink-300 shadow-2xl relative text-center">
        
        {/* Soft background glow */}
        <div className="absolute -top-10 -right-10 w-36 h-36 bg-pink-200/50 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-36 h-36 bg-rose-200/50 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
          aria-label="إغلاق"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Tarek & Shery Avatar / Header */}
        <div className="mb-5">
          <div className="relative w-24 h-24 mx-auto mb-3">
            <div className="w-full h-full rounded-3xl overflow-hidden border-3 border-pink-300 shadow-xl shadow-pink-200 animate-float bg-pink-100">
              <img 
                src="/tarek_shery_avatar.jpg" 
                alt="المهندس طارق ودكتورة شيري" 
                className="w-full h-full object-cover" 
              />
            </div>
            <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center text-xs text-white font-bold shadow-sm" title="متاح دايماً لشيري">
              ✓
            </span>
          </div>

          <span className="px-3.5 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-pink-500" />
            الخط الساخن لقلب طارق 🌸
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-2">
            م/ الطارق عطاالله
          </h3>
          <p className="text-xs text-rose-500 font-bold mt-0.5">
            حبيبك وسندك في كل خطوة ومحاضرة ❤️
          </p>
        </div>

        {/* Loving Quote Box (Dynamic & Refreshable) */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-50 via-rose-50/70 to-pink-100/50 border border-pink-200/80 mb-5 text-xs sm:text-sm text-slate-700 leading-relaxed font-medium relative group">
          <p className="pr-1 pl-12">
            "{LOVE_MESSAGES[quoteIndex]}"
          </p>
          <button
            type="button"
            onClick={handleNextQuote}
            className="absolute top-2 left-2 min-h-11 min-w-11 flex items-center justify-center p-1.5 rounded-lg text-pink-400 hover:text-pink-600 hover:bg-pink-100 transition-colors"
            title="رسالة حب تانية من طارق"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Action Buttons: Phone & WhatsApp */}
        <div className="space-y-3 mb-4">
          
          {/* Direct Phone Call Button */}
          <a
            href={`tel:+${TAREK_INT_PHONE}`}
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white font-black text-sm sm:text-base shadow-md shadow-pink-200 hover:scale-102 active:scale-95 transition-all flex items-center justify-center gap-2.5 cursor-pointer no-underline"
          >
            <Phone className="w-5 h-5 animate-bounce" />
            <span>اتصال هاتفي مباشر بطارق 📞</span>
          </a>

          {/* Direct WhatsApp Chat Button */}
          <a
            href={`https://wa.me/${TAREK_INT_PHONE}?text=${WHATSAPP_MESSAGE}`}
            target="_blank"
            rel="noreferrer"
            className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-black text-sm sm:text-base shadow-md shadow-emerald-200 hover:scale-102 active:scale-95 transition-all flex items-center justify-center gap-2.5 cursor-pointer no-underline"
          >
            <MessageCircle className="w-5 h-5" />
            <span>محادثة واتساب سريعة لطارق 💬</span>
          </a>

        </div>

        {/* Phone number display badge & copy button */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 font-mono text-xs font-bold">
            <span>رقم طارق:</span>
            <span className="text-pink-600 tracking-wider font-black" dir="ltr">{TAREK_PHONE}</span>
          </div>

          <button
            type="button"
            onClick={handleCopyNumber}
            className="py-1.5 px-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
            title="نسخ رقم طارق"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">تم النسخ!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
