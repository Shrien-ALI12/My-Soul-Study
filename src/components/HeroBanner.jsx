import React from 'react';
import { Sparkles, Heart, RefreshCw, Mail, Phone } from 'lucide-react';

export default function HeroBanner({
  loveMessage,
  onRefreshLoveMessage,
  onOpenContact,
  onOpenWelcomeLetter,
  isDarkMode = false
}) {
  return (
    <div className="relative w-full mb-8">
      {/* Main Unified Hero Card */}
      <div className="relative overflow-hidden rounded-3xl sm:rounded-[2.5rem] bg-gradient-to-br from-pink-50 via-rose-50/70 to-pink-100/40 dark:from-slate-900 dark:via-purple-950/30 dark:to-slate-900 border border-pink-200/90 dark:border-pink-900/40 shadow-xl shadow-pink-100/40 dark:shadow-none">
        
        {/* Ambient Glows */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-gradient-to-bl from-pink-300/30 via-rose-200/20 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-72 h-72 bg-rose-200/25 dark:bg-pink-950/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-stretch min-h-[420px] lg:min-h-[460px]">
          
          {/* Right Column: Prominent Couple Portrait (First child in RTL = Appears on the Right) */}
          <div className="md:col-span-5 lg:col-span-5 relative min-h-[280px] sm:min-h-[340px] md:min-h-full overflow-hidden order-1 md:order-1">
            <div 
              className="relative w-full h-full group cursor-pointer"
              onClick={onOpenContact}
              title="شيري وطارق ❤️ (اضغطي للتواصل مع حبيبك طارق)"
            >
              <img
                src="/tarek_shery_avatar.jpg"
                alt="المهندس طارق ودكتورة شيري"
                className="w-full h-full object-cover object-[center_16%] transition-transform duration-700 group-hover:scale-105"
                loading="eager"
              />

              {/* Subtle visual gradient blend between image and content */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent md:bg-gradient-to-l md:from-transparent md:via-transparent md:to-pink-50/40 dark:md:to-slate-900/60 pointer-events-none" />

              {/* Floating Couple Badge */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 md:left-auto md:right-4 md:translate-x-0 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md px-4 py-1.5 rounded-full border border-pink-200 dark:border-pink-800 shadow-md flex items-center gap-1.5 whitespace-nowrap z-20 group-hover:scale-105 transition-transform">
                <Heart className="w-3.5 h-3.5 fill-pink-500 text-pink-500 animate-pulse" />
                <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-pink-100">شيري & طارق 💍</span>
                <span className="text-[10px] text-pink-600 dark:text-pink-400 font-bold hidden sm:inline">• مع بعض دايماً</span>
              </div>
            </div>
          </div>

          {/* Left Column: Loving Message & Study Intro (Second child in RTL = Appears on the Left) */}
          <div className="md:col-span-7 lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-center order-2 md:order-2">
            
            {/* Faculty / Degree Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pink-100/90 dark:bg-pink-950/60 text-pink-700 dark:text-pink-300 font-bold text-xs mb-3.5 border border-pink-200 dark:border-pink-800 w-fit shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-pink-500" />
              <span>كلية العلوم • تمهيدي ماجستير الكيمياء العضوية 🧪</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-[clamp(1.5rem,3.2vw,2.5rem)] font-black text-slate-900 dark:text-white tracking-tight leading-snug mb-3">
              مرحباً يا <span className="bg-gradient-to-r from-pink-600 via-rose-500 to-pink-500 bg-clip-text text-transparent">شيري روح قلب طارق</span> 🌸
            </h1>

            {/* Loving Description */}
            <p className="text-xs sm:text-sm lg:text-base text-slate-700 dark:text-slate-300 font-medium leading-relaxed mb-5">
              المنصة دي برمجتهالك سطر بسطر بكل حب يا روح قلبي.. عشان أسهل عليكي ملفات ومحاضرات كل دكتور، تذاكري وتراجعي وتفرفشي براحتك.. وافتكري دايماً إني في ضهرك وسندك في كل ثانية، وفخور بيكي وواثق إنك هتكوني أشطر وأحلى دكتورة كيمياء في الدنيا! 💕💍
            </p>

            {/* Dynamic & Refreshable Romantic Quote from Tarek */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white/95 dark:bg-slate-800/90 border border-pink-200/90 dark:border-pink-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs sm:text-sm text-pink-900 dark:text-pink-200 font-medium shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-pink-100 dark:bg-pink-950/80 text-pink-600 dark:text-pink-400 flex items-center justify-center shrink-0 shadow-2xs">
                  <Heart className="w-4 h-4 fill-pink-500 text-pink-500 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-pink-700 dark:text-pink-400">رسالة حب من طارق ليكي: </span>
                  <span className="italic break-words">"{loveMessage}"</span>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={onRefreshLoveMessage}
                  className="py-1.5 px-3 rounded-xl bg-pink-50 dark:bg-slate-700 hover:bg-pink-100 dark:hover:bg-slate-600 text-pink-700 dark:text-pink-300 text-xs font-bold border border-pink-200 dark:border-slate-600 flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                  title="تغيير رسالة الحب من طارق"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>رسالة تانية</span>
                </button>
                {onOpenWelcomeLetter && (
                  <button
                    type="button"
                    onClick={onOpenWelcomeLetter}
                    className="py-1.5 px-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs hover:opacity-95"
                    title="قراءة جواب طارق المفتوح"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>جواب طارق 💌</span>
                  </button>
                )}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Decorative Wave at the Bottom */}
      <div className="w-full overflow-hidden leading-none -mt-1 pointer-events-none opacity-40 dark:opacity-20">
        <svg 
          viewBox="0 0 1200 120" 
          preserveAspectRatio="none" 
          className="relative block w-full h-6 sm:h-8 text-pink-200 dark:text-purple-900 fill-current"
        >
          <path d="M0,0 C150,90 350,-40 500,40 C650,120 900,20 1200,60 L1200,0 L0,0 Z"></path>
        </svg>
      </div>
    </div>
  );
}
