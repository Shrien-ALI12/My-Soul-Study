import React, { useState } from 'react';
import { Heart, Sparkles, Gamepad2, Lock, BookMarked, Mic, Timer, Menu, X, Calendar, Mail, Phone, Sun, Moon } from 'lucide-react';

export default function Navbar({
  points, notesCount = 0, isDarkMode = false, onToggleDarkMode, onOpenRewards, onOpenEntertainment, onOpenEmergencyHug,
  onOpenNotebook, onOpenVoiceNotes, onOpenFocusTimer, onOpenSchedule, onOpenWelcomeLetter, onOpenAdmin, onOpenContact, onGoHome,
  hasAnnouncement = false, onOpenAnnouncement
}) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  const tools = [
    ...(hasAnnouncement ? [{ 
      label: 'إشعار المنظومة', 
      title: 'إشعار وتوجيهات المنظومة الذكية 🌸', 
      icon: Sparkles, 
      onClick: onOpenAnnouncement, 
      highlight: true 
    }] : []),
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
      <nav aria-label="التنقل الرئيسي" className="site-nav mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-4 px-3 py-2.5 sm:px-6 lg:px-8">
        
        {/* Brand Logo & Name - Shrink 0 to prevent any squishing */}
        <button
          type="button"
          onClick={() => { setIsMenuOpen(false); onGoHome(); }}
          className="flex shrink-0 items-center gap-2.5 text-right group sm:gap-3 cursor-pointer select-none whitespace-nowrap"
          aria-label="الصفحة الرئيسية لمنصة شيري"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl overflow-hidden border-2 border-pink-300 shadow-md shadow-pink-200 sm:h-11 sm:w-11 group-hover:scale-105 transition-transform bg-pink-100">
            <img 
              src="/tarek_shery_avatar.jpg" 
              alt="طارق وشيري" 
              className="w-full h-full object-cover" 
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full border border-white" />
          </span>
          <span className="shrink-0 text-right whitespace-nowrap">
            <span dir="ltr" className="block text-base font-black bg-gradient-to-r from-pink-600 via-rose-500 to-pink-700 bg-clip-text text-transparent sm:text-xl whitespace-nowrap">Shery's World</span>
            <span className="hidden text-xs text-rose-400 font-bold sm:block whitespace-nowrap">ماجستير كيمياء عضوية 🧪</span>
          </span>
        </button>

        {/* Action Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="flex min-h-10 min-w-10 sm:min-h-11 sm:min-w-11 items-center justify-center gap-1.5 rounded-xl border border-pink-200 dark:border-[var(--outline)] bg-white/90 dark:bg-[var(--surface-raised)] text-slate-700 dark:text-[var(--amber-ink)] hover:bg-pink-50 dark:hover:bg-[var(--surface-muted)] px-2.5 text-xs font-bold transition-all shadow-2xs cursor-pointer"
            title={isDarkMode ? 'التبديل إلى الوضع النهاري ☀️' : 'التبديل إلى الوضع الليلي 🌙'}
            aria-label="تبديل الوضع الليلي والنهاري"
            aria-pressed={isDarkMode}
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-amber-400 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 text-purple-600 shrink-0" />
            )}
            <span className="hidden md:inline font-bold">
              {isDarkMode ? 'نهاري ☀️' : 'ليلي 🌙'}
            </span>
          </button>

          {/* Direct Contact Button in Header */}
          <button
            type="button"
            onClick={() => { setIsMenuOpen(false); onOpenContact?.(); }}
            className="flex min-h-10 min-w-10 sm:min-h-11 sm:min-w-11 items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-gradient-to-r from-emerald-50 to-teal-100/70 px-2.5 text-xs sm:text-sm font-bold text-emerald-700 hover:from-emerald-100 hover:to-teal-200/80 sm:px-3 shadow-2xs cursor-pointer"
            title="رني على طارق أو ابعتيله واتساب 01061258009"
            aria-label="رني على طارق أو ابعتي واتساب"
          >
            <Phone className="h-4 w-4 shrink-0 text-emerald-600 animate-bounce" />
            <span className="hidden sm:inline">كلمي طارق 📞</span>
          </button>

          {/* Points / Rewards */}
          <button
            type="button"
            onClick={() => { setIsMenuOpen(false); onOpenRewards(); }}
            className="flex min-h-10 sm:min-h-11 items-center justify-center gap-1.5 rounded-xl border border-pink-200 dark:border-[var(--outline)] bg-gradient-to-r from-pink-50 to-rose-100/70 dark:from-[var(--pink-tint)] dark:to-[var(--rose-tint)] px-2.5 text-sm font-bold text-pink-700 dark:text-[var(--pink-ink)] hover:from-pink-100 hover:to-rose-200/80 sm:px-3.5 cursor-pointer shadow-2xs"
            title="متجر مكافآت طارق"
            aria-label={`متجر المكافآت، رصيدك ${points} نقطة`}
          >
            <Heart className="h-4 w-4 shrink-0 fill-pink-500 text-pink-500" />
            <span>{points}</span>
          </button>

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-expanded={isMenuOpen}
            aria-controls="site-tools"
            aria-label={isMenuOpen ? 'إغلاق قائمة الأدوات' : 'فتح قائمة الأدوات'}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl border border-pink-200 dark:border-[var(--outline)] bg-white dark:bg-[var(--surface-raised)] text-pink-700 dark:text-[var(--pink-ink)] hover:bg-pink-50 dark:hover:bg-[var(--surface-muted)] xl:hidden cursor-pointer shadow-2xs"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Tools Bar - Responsive & Graceful wrapping */}
        <div
          id="site-tools"
          className={`${isMenuOpen ? 'grid' : 'hidden'} w-full grid-cols-2 gap-2 border-t border-pink-100 dark:border-[var(--outline)] pt-3 sm:grid-cols-3 xl:flex xl:w-auto xl:flex-wrap xl:border-0 xl:pt-0`}
        >
          {tools.map(({ label, title, icon: Icon, onClick, highlight, count }) => (
            <button
              type="button"
              key={label}
              onClick={() => { setIsMenuOpen(false); onClick?.(); }}
              title={title}
              className={`flex min-h-10 sm:min-h-11 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
                highlight
                  ? 'border-emerald-400 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-white hover:opacity-95 shadow-xs'
                  : 'border-pink-200 dark:border-[var(--outline)] bg-white/90 dark:bg-[var(--surface-raised)] text-slate-700 dark:text-[var(--ink-secondary)] hover:bg-pink-50 dark:hover:bg-[var(--surface-muted)] hover:text-pink-600 dark:hover:text-[var(--pink-ink)]'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${highlight ? 'text-white' : 'text-pink-500 dark:text-[var(--pink-ink)]'}`} />
              <span>{label}</span>
              {count > 0 && <span className="min-w-5 rounded-full bg-pink-500 px-1 text-[10px] text-white">{count}</span>}
            </button>
          ))}
        </div>

      </nav>
    </header>
  );
}
