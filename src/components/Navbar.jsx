import React, { useState } from 'react';
import { Heart, Sparkles, Gamepad2, Lock, BookMarked, Mic, Timer, Menu, X, Calendar, Mail, Phone, Sun, Moon } from 'lucide-react';

export default function Navbar({
  points, notesCount = 0, isDarkMode = false, onToggleDarkMode, onOpenRewards, onOpenEntertainment, onOpenEmergencyHug,
  onOpenNotebook, onOpenVoiceNotes, onOpenFocusTimer, onOpenSchedule, onOpenWelcomeLetter, onOpenAdmin, onOpenContact, onGoHome,
  hasAnnouncement = false, onOpenAnnouncement
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const tools = [
    { label: 'إشعار المنظومة', title: 'إشعار وتوجيهات المنظومة الذكية 🌸', icon: Sparkles, onClick: onOpenAnnouncement, highlight: hasAnnouncement },
    { label: 'جواب طارق', title: 'رسائل حب وإهداءات طارق لشيري 💌', icon: Mail, onClick: onOpenWelcomeLetter },
    { label: 'الجدول', title: 'جدول المحاضرات والامتحانات التفاعلي 📅', icon: Calendar, onClick: onOpenSchedule },
    { label: 'زرار الدلع', title: 'لو المذاكرة تقلت عليكي دوسي هنا', icon: Sparkles, onClick: onOpenEmergencyHug, highlight: true },
    { label: 'الكشكول', title: 'كشكول ملاحظات وميكانيزمات شيري', icon: BookMarked, onClick: onOpenNotebook, count: notesCount },
    { label: 'صوت طارق', title: 'رسائل طارق الصوتية', icon: Mic, onClick: onOpenVoiceNotes },
    { label: 'تايمر التركيز', title: 'تايمر التركيز والرواقان (بومودورو وأصوات هدوء)', icon: Timer, onClick: onOpenFocusTimer },
    { label: 'فرفشة وألعاب', title: 'ألغاز ونكت وألعاب خفيفة', icon: Gamepad2, onClick: onOpenEntertainment },
    { label: 'لوحة التحكم', title: 'لوحة تحكم الباشمهندس طارق (محمية برقم سري)', icon: Lock, onClick: onOpenAdmin }
  ];

  return (
    <header className="site-header sticky top-0 z-40 glass-nav shadow-sm">
      <nav aria-label="التنقل الرئيسي" className="site-nav mx-auto flex flex-wrap items-center gap-2 sm:gap-3 px-3 py-3 sm:px-6 lg:px-8 2xl:flex-nowrap">
        <button
          type="button"
          onClick={() => { setIsMenuOpen(false); onGoHome(); }}
          className="flex min-w-0 flex-1 items-center gap-2 text-right group sm:gap-3"
          aria-label="الصفحة الرئيسية لمنصة شيري"
        >
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl overflow-hidden border-2 border-pink-300 shadow-md shadow-pink-200 sm:h-11 sm:w-11 sm:rounded-2xl group-hover:scale-105 transition-transform bg-pink-100">
            <img 
              src="/tarek_shery_avatar.jpg" 
              alt="طارق وشيري" 
              className="w-full h-full object-cover" 
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border border-white" />
          </span>
          <span className="min-w-0">
            <span dir="ltr" className="block text-base font-black bg-gradient-to-r from-pink-600 via-rose-500 to-pink-700 bg-clip-text text-transparent sm:text-xl">Shery's World</span>
            <span className="hidden text-xs text-rose-400 font-medium sm:block">ماجستير كيمياء عضوية 🧪</span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-pink-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:bg-pink-50 dark:hover:bg-slate-700 px-2.5 text-xs font-bold transition-all shadow-2xs"
            title={isDarkMode ? 'التبديل إلى الوضع النهاري ☀️' : 'التبديل إلى الوضع الليلي 🌙'}
            aria-label="تبديل الوضع الليلي والنهاري"
            aria-pressed={isDarkMode}
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-amber-400 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 text-purple-600 shrink-0" />
            )}
            <span className="hidden sm:inline font-bold">
              {isDarkMode ? 'نهاري ☀️' : 'ليلي 🌙'}
            </span>
          </button>

          {/* Direct Contact Button in Header */}
          <button
            type="button"
            onClick={() => { setIsMenuOpen(false); onOpenContact?.(); }}
            className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-100/70 px-2.5 text-xs sm:text-sm font-bold text-emerald-700 hover:from-emerald-100 hover:to-teal-200/80 sm:px-3 shadow-2xs"
            title="رني على طارق أو ابعتيله واتساب 01061258009"
            aria-label="رني على طارق أو ابعتي واتساب"
          >
            <Phone className="h-4 w-4 shrink-0 text-emerald-600 animate-bounce" />
            <span className="hidden sm:inline">كلمي طارق 📞</span>
          </button>

          {/* Smart Announcement Trigger Button in Header */}
          {hasAnnouncement && (
            <button
              type="button"
              onClick={() => { setIsMenuOpen(false); onOpenAnnouncement?.(); }}
              className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-pink-300 bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 px-2.5 text-xs sm:text-sm font-black text-white hover:opacity-95 sm:px-3 shadow-md shadow-pink-200/50 cursor-pointer animate-pulse"
              title="إشعار المنظومة الأكاديمية الذكية لدكتورة شيرين 🌸"
              aria-label="إشعار المنظومة الأكاديمية الذكية"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-white" />
              <span className="hidden sm:inline">إشعار المنظومة 🌸</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => { setIsMenuOpen(false); onOpenRewards(); }}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-pink-200 dark:border-slate-700 bg-gradient-to-r from-pink-50 to-rose-100/70 dark:from-pink-950/60 dark:to-rose-900/60 px-2.5 text-sm font-bold text-pink-700 dark:text-pink-300 hover:from-pink-100 hover:to-rose-200/80 sm:px-3.5"
            title="متجر مكافآت طارق"
            aria-label={`متجر المكافآت، رصيدك ${points} نقطة`}
          >
            <Heart className="h-4 w-4 shrink-0 fill-pink-500 text-pink-500" />
            <span>{points}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-expanded={isMenuOpen}
            aria-controls="site-tools"
            aria-label={isMenuOpen ? 'إغلاق قائمة الأدوات' : 'فتح قائمة الأدوات'}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-pink-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-pink-700 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-slate-700 2xl:hidden"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div
          id="site-tools"
          className={`${isMenuOpen ? 'grid' : 'hidden'} w-full grid-cols-2 gap-2 border-t border-pink-100 dark:border-slate-800 pt-3 sm:grid-cols-3 2xl:flex 2xl:w-auto 2xl:border-0 2xl:pt-0`}
        >
          {tools.map(({ label, title, icon: Icon, onClick, highlight, count }) => (
            <button
              type="button"
              key={label}
              onClick={() => { setIsMenuOpen(false); onClick?.(); }}
              title={title}
              className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                highlight
                  ? 'border-emerald-400 bg-gradient-to-r from-emerald-500 to-teal-500 text-white hover:from-emerald-600 hover:to-teal-600 shadow-xs'
                  : 'border-pink-200 dark:border-slate-700 bg-white/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-pink-50 dark:hover:bg-slate-700 hover:text-pink-600 dark:hover:text-pink-300'
              }`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${highlight ? 'text-white' : 'text-pink-500 dark:text-pink-400'}`} />
              <span>{label}</span>
              {count > 0 && <span className="min-w-5 rounded-full bg-pink-500 px-1 text-[10px] text-white">{count}</span>}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
