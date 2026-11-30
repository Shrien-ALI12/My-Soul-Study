import React, { useEffect } from 'react';
import { Sparkles, Heart, Award, GraduationCap, X, CheckCircle, Flame } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function SmartAnnouncementModal({ isOpen, onClose, announcement }) {
  useEffect(() => {
    if (isOpen && announcement) {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.5 },
        colors: ['#ec4899', '#f43f5e', '#8b5cf6', '#10b981']
      });
    }
  }, [isOpen, announcement]);

  if (!isOpen || !announcement) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div 
        role="dialog" 
        aria-modal="true" 
        aria-label="إشعار المنظومة الأكاديمية" 
        className="relative w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 border-2 border-pink-300 shadow-2xl text-center space-y-5 animate-scaleUp overflow-hidden"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 left-4 p-2 rounded-full bg-slate-100 hover:bg-pink-100 text-slate-400 hover:text-pink-600 transition-colors cursor-pointer"
          title="إغلاق الإشعار"
          aria-label="إغلاق الإشعار"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Decorative Top Glow */}
        <div className="absolute -top-12 -right-12 w-32 h-32 bg-pink-200/50 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-purple-200/50 rounded-full blur-2xl pointer-events-none" />

        {/* Badge & Icon */}
        <div className="relative mx-auto w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-tr from-pink-500 via-rose-500 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-pink-200">
          <GraduationCap className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
          <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center border-2 border-white shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Titles */}
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-pink-100 text-pink-700 border border-pink-200">
            <Sparkles className="w-3 h-3 text-pink-600" />
            {announcement.badge || 'إشعار صادر عن المنظومة الأكاديمية الذكية 🌸'}
          </span>
          <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-snug">
            {announcement.headline || 'مرحباً دكتورة شيرين 🌸'}
          </h3>
          <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
            تمهيدي ماجستير الكيمياء العضوية • منظومة المتابعة والتفوق الأكاديمي
          </p>
        </div>

        {/* Message Body Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-pink-50/70 via-white to-purple-50/40 border border-pink-200/80 shadow-xs text-right space-y-3">
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-bold whitespace-pre-line">
            {announcement.message}
          </p>
          <div className="text-[10px] text-pink-500 font-semibold border-t border-pink-100/80 pt-2 flex items-center justify-between">
            <span>✨ توجيه أكاديمي مخصص</span>
            <span>💍 فخورين بكل خطوة بتعمليها</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white font-black text-xs sm:text-sm shadow-lg shadow-pink-200 hover:shadow-xl hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle className="w-4 h-4" />
          <span>فهمت وجاهزة أكمل المذاكرة يا منظومة 🌸💪</span>
        </button>

        <div className="text-[10px] text-slate-400">
          تم تصميم المنصة بكل الحب والفخر بدكتورة الكيمياء العضوية شيرين روح قلب طارق 💍❤️
        </div>
      </div>
    </div>
  );
}
