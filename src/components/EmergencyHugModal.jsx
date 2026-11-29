import React, { useState } from 'react';
import { X, Heart, Sparkles, Smile, RefreshCw, Volume2, Mic, Phone, MessageCircle } from 'lucide-react';
import { HUG_MESSAGES } from '../data/entertainmentData.js';

const TAREK_INT_PHONE = "201061258009";
const TAREK_WHATSAPP_MSG = encodeURIComponent("حبيبي طارق، أنا في زرار الدلع وحاسة بتوتر ومحتاجة أكلمك أو أسمع صوتك يا روحي ❤️");

export default function EmergencyHugModal({ isOpen, onClose, onOpenVoiceNotes }) {
  const [messageIndex, setMessageIndex] = useState(0);

  if (!isOpen) return null;

  const nextMessage = () => {
    setMessageIndex((prev) => (prev + 1) % HUG_MESSAGES.length);
  };

  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 bg-pink-950/40 backdrop-blur-sm animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="رسالة تشجيع من طارق" className="modal-panel glass-card bg-white/95 rounded-3xl max-w-lg w-full p-6 sm:p-8 border-2 border-pink-300 shadow-2xl relative overflow-hidden">
        
        {/* Soft background glow */}
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-pink-200/60 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-rose-200/60 rounded-full blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="إغلاق النافذة"
          className="modal-close absolute top-4 left-4 p-2 rounded-full bg-pink-50 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon */}
        <div className="text-center mb-5">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-pink-400 to-rose-300 mx-auto flex items-center justify-center text-white mb-3 shadow-lg shadow-pink-200 animate-bounce">
            <Heart className="w-10 h-10 fill-white" />
          </div>
          <span className="px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-xs font-bold border border-pink-200">
            Emergency Hug Zone 🌸
          </span>
          <h3 className="text-2xl font-black text-slate-800 mt-2">
            هدي أعصابك يا روح قلبي ❤️
          </h3>
          <p className="text-xs text-rose-500 font-medium mt-1">
            أنا جنبك وفي ضهرك ومفيش أي حاجة في الدنيا تستاهل زعلك أو توترك
          </p>
        </div>

        {/* The Loving Message Box */}
        <div className="p-4 sm:p-6 rounded-3xl bg-gradient-to-br from-pink-50 via-rose-50/70 to-pink-100/50 border border-pink-200 text-center mb-5 shadow-xs">
          <p className="text-base sm:text-lg font-bold text-slate-800 leading-relaxed">
            "{HUG_MESSAGES[messageIndex]}"
          </p>
          <div className="mt-4 pt-3 border-t border-pink-200/60 flex items-center justify-center gap-2 text-xs font-bold text-pink-600">
            <span>من: المهندس طارق عطاالله</span>
            <span>💍</span>
          </div>
        </div>

        {/* Advice checklist */}
        <div className="space-y-2 mb-5 text-xs sm:text-sm text-slate-600 font-medium">
          <div className="flex items-center gap-2 p-2 rounded-xl bg-pink-50/50">
            <span>💧</span>
            <span>قومي اشربي كوباية مية ساقعة واغسلي وشك.</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-pink-50/50">
            <span>☕</span>
            <span>اعملي مشروب بتحبيه (شوكولاتة سخنة أو قهوة بروقان).</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-pink-50/50">
            <span>🛋️</span>
            <span>استرخي على كرسيك المريح أو سريرك، وريحي ضهرك 5 دقايق في هدوء تام.</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded-xl bg-pink-50/50">
            <span>🥰</span>
            <span>غمضي عينيكي وافتكري ضحكة طارق وفرحتنا الكبيرة يوم مناقشة الماستر!</span>
          </div>
        </div>

        {/* Listen to Voice Note */}
        {onOpenVoiceNotes && (
          <button
            onClick={() => {
              onClose();
              onOpenVoiceNotes();
            }}
            className="w-full mb-3 py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-100 via-rose-100 to-pink-50 hover:from-pink-200 hover:to-rose-200 text-rose-800 font-bold text-xs sm:text-sm border border-rose-300 flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Mic className="w-4 h-4 text-rose-600 animate-pulse" />
            <span>عايزة أسمع صوت طارق يطمني 🎙️❤️</span>
          </button>
        )}

        {/* Direct Call & WhatsApp Buttons to Tarek */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
          <a
            href={`tel:+${TAREK_INT_PHONE}`}
            className="py-3 px-3 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-transform active:scale-95 no-underline"
          >
            <Phone className="w-4 h-4 animate-bounce" />
            <span>رني على طارق علطول 📞</span>
          </a>
          <a
            href={`https://wa.me/${TAREK_INT_PHONE}?text=${TAREK_WHATSAPP_MSG}`}
            target="_blank"
            rel="noreferrer"
            className="py-3 px-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-transform active:scale-95 no-underline"
          >
            <MessageCircle className="w-4 h-4" />
            <span>واتساب سريع لطارق 💬</span>
          </a>
        </div>

        {/* Bottom Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch gap-3">
          <button
            onClick={nextMessage}
            className="flex-1 py-3 px-4 rounded-2xl bg-white hover:bg-pink-50 text-pink-600 font-bold text-xs sm:text-sm border border-pink-200 shadow-2xs transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>رسالة تانية من طارق</span>
          </button>

          <button
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-pink-200 transition-all"
          >
            أنا أحسن دلوقتي، شكراً يا حبيبي 💕
          </button>
        </div>
      </div>
    </div>
  );
}
