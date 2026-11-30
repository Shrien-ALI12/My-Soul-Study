import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { Heart, Sparkles, Lock, ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import { setVisitorIdentity, getDeviceInfo, fetchIpLocation } from '../services/activityTracker.js';
import { notifySheryLogin } from '../services/telegramService.js';

export default function LoveGateModal({ isOpen, onUnlock }) {
  const [nicknameInput, setNicknameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [welcomeText, setWelcomeText] = useState('');

  if (!isOpen) return null;

  const handleVerify = (e) => {
    e.preventDefault();
    const clean = nicknameInput.trim().toLowerCase();

    // Normalizations for Arabic letters
    const normalized = clean
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/أ|إ|آ/g, 'ا');

    // 1. Dr. Shireen (Shery) -> entered "توتي"
    if (normalized === 'توتي') {
      setIsSuccess(true);
      setWelcomeText('أهلاً بروح قلب وعيون حبيبك طارق! 💍🌸 نورتي عالمك الخاص يا شيري.. ربنا يوفقك وتكوني أشطر دكتورة في الدنيا!');
      setVisitorIdentity({
        role: 'shery',
        nickname: 'توتي',
        label: 'دكتورة شيرين (توتي)',
        color: 'green'
      });

      // Send instant push notification to Tarek's Telegram
      try {
        const dev = getDeviceInfo();
        fetchIpLocation().then(ipData => {
          notifySheryLogin({
            role: 'shery',
            nickname: 'توتي',
            deviceInfo: dev,
            location: ipData.location,
            ip: ipData.ip
          });
        });
      } catch (e) {}

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#ec4899', '#f43f5e', '#10b981', '#fb7185']
      });

      setTimeout(() => {
        onUnlock('shery');
      }, 1400);
      return;
    }

    // 2. Eng. Tarek -> entered "شوشي"
    if (normalized === 'شوشي') {
      setIsSuccess(true);
      setWelcomeText('أهلاً بيك يا باشمهندس طارق! 👑❤️ تم تأكيد هويتك، وجلساتك مسجلة باللون الأحمر المميز.');
      setVisitorIdentity({
        role: 'tarek',
        nickname: 'شوشي',
        label: 'الباشمهندس طارق (شوشي)',
        color: 'red'
      });

      // Send instant push notification to Tarek's Telegram
      try {
        const dev = getDeviceInfo();
        fetchIpLocation().then(ipData => {
          notifySheryLogin({
            role: 'tarek',
            nickname: 'شوشي',
            deviceInfo: dev,
            location: ipData.location,
            ip: ipData.ip
          });
        });
      } catch (e) {}

      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#ef4444', '#dc2626', '#b91c1c']
      });

      setTimeout(() => {
        onUnlock('tarek');
      }, 1200);
      return;
    }

    // Invalid input
    setErrorMsg('اسم دلع حبيبك مش مظبوط يا روحي! 🌸 افتكري بتناديله بإيه وماتنسيش حبيبك 💍');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-lg animate-fadeIn">
      <div role="dialog" aria-modal="true" aria-label="بوابة عالم شيري" className="relative w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border-2 border-pink-300 shadow-2xl text-center space-y-5">
        
        {/* Heart Avatar */}
        <div className="relative w-24 h-24 mx-auto">
          <div className="w-24 h-24 rounded-3xl overflow-hidden border-4 border-pink-300 shadow-xl shadow-pink-200 bg-pink-100">
            <img
              src="/tarek_shery_avatar.jpg"
              alt="شيري وطارق"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-pink-500 text-white flex items-center justify-center shadow-md border-2 border-white">
            <Heart className="w-4 h-4 fill-white" />
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-pink-100 text-pink-700">
            <Sparkles className="w-3.5 h-3.5" /> بوابة عالم شيري الخاصة 💍
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-800">
            مين اللي داخل يذاكر النهاردة؟ 🌸
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
            عشان نتأكد إنك دكتورة قلب طارق، ادخلي اسم الدلع السري لحبيبك:
          </p>
        </div>

        {/* Form */}
        {!isSuccess ? (
          <form onSubmit={handleVerify} className="space-y-4 pt-1">
            <div>
              <input
                type="text"
                value={nicknameInput}
                onChange={(e) => {
                  setNicknameInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="اكتبي اسم دلع حبيبك هنا..."
                className={`w-full text-center py-3.5 px-4 rounded-2xl border text-base font-bold text-slate-800 focus:outline-none transition-all ${
                  errorMsg
                    ? 'border-rose-400 bg-rose-50/50'
                    : 'border-pink-200 bg-pink-50/40 focus:border-pink-500 focus:bg-white focus:ring-2 focus:ring-pink-200'
                }`}
                autoFocus
                required
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-500 font-bold bg-rose-50 p-2.5 rounded-xl border border-rose-200 animate-shake">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white font-black text-sm shadow-lg shadow-pink-200 hover:shadow-xl hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>دخول المنصة يا روح قلبي 🌸✨</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="py-4 space-y-3 animate-fadeIn">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-700 leading-relaxed">
              {welcomeText}
            </p>
          </div>
        )}

        <div className="text-[11px] text-slate-400 border-t border-pink-100 pt-3">
          المنصة مصممة بكل الحب لدكتورة الكيمياء العضوية شيرين روح قلب طارق 💍❤️
        </div>

      </div>
    </div>
  );
}
