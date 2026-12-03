import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Heart, Sparkles, Lock, ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import { setVisitorIdentity, getDeviceInfo } from '../services/activityTracker.js';
import { authorizeVisitor } from '../services/auditService.js';

export default function LoveGateModal({ isOpen, onUnlock }) {
  const [nicknameInput, setNicknameInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [welcomeText, setWelcomeText] = useState('');

  useEffect(() => {
    if (isOpen) { setIsSuccess(false);setIsVerifying(false);setErrorMsg('');setNicknameInput(''); }
  }, [isOpen]);
  if (!isOpen) return null;

  const handleVerify = async (e) => {
    e.preventDefault();
    if (isVerifying || isSuccess) return;
    setIsVerifying(true);setErrorMsg('');
    try {
      const devInfo = getDeviceInfo();
      const result = await authorizeVisitor(nicknameInput.trim(), { deviceInfo: devInfo });
      const role = result.visitor.role;
      const label = role === 'tarek' ? 'الباشمهندس طارق' : 'دكتورة شيرين';
      setVisitorIdentity({ role, label, color: role === 'tarek' ? 'red' : 'green' });
      setIsSuccess(true);
      setWelcomeText(role === 'tarek' ? 'أهلاً بيك يا باشمهندس طارق! 👑❤️' : 'أهلاً بروح قلب طارق يا شيري! 💍🌸 ربنا يوفقك في مذاكرتك.');
      confetti({ particleCount: 60, spread: 65, colors: ['#ec4899', '#10b981', '#fb7185'] });
      setTimeout(() => onUnlock(role), 800);
    } catch (error) { setErrorMsg(error.message || 'تعذر تسجيل الدخول؛ حاولي مرة أخرى.'); }
    finally { setIsVerifying(false); }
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
            ادخل كلمة السر الخاصة بيك عشان تفتح المنصة:
          </p>
        </div>

        {/* Form */}
        {!isSuccess ? (
          <form onSubmit={handleVerify} className="space-y-4 pt-1">
            <div>
              <input
                type="password"
                autoComplete="current-password"
                value={nicknameInput}
                onChange={(e) => {
                  setNicknameInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="اكتب كلمة السر هنا..."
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
              disabled={isVerifying || isSuccess}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white font-black text-sm shadow-lg shadow-pink-200 hover:shadow-xl hover:opacity-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{isVerifying ? 'جاري تأكيد الدخول…' : 'دخول المنصة يا روح قلبي 🌸✨'}</span>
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
