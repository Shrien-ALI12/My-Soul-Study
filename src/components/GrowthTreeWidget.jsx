import React from 'react';
import { Sparkles, Heart, Award, Sprout, Flower2, TreeDeciduous, BookOpen, Clock } from 'lucide-react';

export default function GrowthTreeWidget({ points, notesCount = 0, timeUntilReset }) {
  // Determine Growth Level based on points earned
  // Level 1: 0 - 200 points
  // Level 2: 201 - 600 points
  // Level 3: 601 - 1200 points
  // Level 4: 1200+ points
  let level = 1;
  let levelTitle = "بذرة الأمل والبداية 🌱";
  let levelDesc = "بداية موفقة في مشوار الماستر، كل سؤال بتذاكريه بيسقي الشجرة!";
  let treeIcon = "🌱";
  let nextMilestone = 200;
  let currentProgress = (points / 200) * 100;

  if (points >= 1200) {
    level = 4;
    levelTitle = "شجرة الدكتورة المتألقة 🌳💖";
    levelDesc = "ما شاء الله! الشجرة أزهرت بالكامل وحققتي إنجاز أسطوري في الكيمياء العضوية!";
    treeIcon = "🌸🌳🌸";
    nextMilestone = 2000;
    currentProgress = Math.min(100, (points / 2000) * 100);
  } else if (points >= 600) {
    level = 3;
    levelTitle = "شجرة أزهار الساكورا المتفتحة 🌸";
    levelDesc = "أزهار الماستر اتفتحت.. ميكانيزمات وأطياف الكيمياء بقت في جيبك!";
    treeIcon = "🌸🌿";
    nextMilestone = 1200;
    currentProgress = ((points - 600) / 600) * 100;
  } else if (points >= 200) {
    level = 2;
    levelTitle = "برعم الكيمياء النشط 🌿";
    levelDesc = "الشجرة بتكبر وتورّق كل يوم.. شطارتك بتزيد وطارق فخور بيكي!";
    treeIcon = "🌿";
    nextMilestone = 600;
    currentProgress = ((points - 200) / 400) * 100;
  }

  return (
    <div className="glass-card rounded-3xl p-4 sm:p-7 border border-pink-200/90 relative overflow-hidden shadow-sm">
      <div className="absolute top-0 left-0 w-36 h-36 bg-gradient-to-br from-pink-200/40 via-rose-100/20 to-transparent rounded-br-full pointer-events-none" />

      <div className="flex flex-wrap items-center justify-between gap-5 relative z-10">
        
        {/* Tree Visual Avatar */}
        <div className="min-w-0 flex basis-80 grow items-center gap-3 sm:gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-pink-100 via-rose-50 to-pink-200 border-2 border-pink-300/80 flex items-center justify-center text-3xl sm:text-4xl shadow-md shadow-pink-100 shrink-0">
            <span className="animate-float">{treeIcon}</span>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-pink-500 text-white text-[11px] font-bold shadow-2xs">
                المستوى {level}
              </span>
              <span className="text-xs font-bold text-slate-400">
                شجرة إنجاز شيري 🌸
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-800">
              {levelTitle}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 max-w-md leading-relaxed">
              {levelDesc}
            </p>
          </div>
        </div>

        {/* Progress & Stats */}
        <div className="w-full min-w-0 basis-64 grow space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="text-slate-600">التقدم نحو المرحلة التالية:</span>
            <span className="text-pink-600">{points} / {nextMilestone} نقطة</span>
          </div>

          <div className="w-full h-3 bg-pink-100 rounded-full overflow-hidden p-0.5 border border-pink-200/60">
            <div 
              className="h-full bg-gradient-to-r from-pink-500 via-rose-400 to-pink-400 rounded-full transition-all duration-500"
              style={{ width: `${Math.max(8, currentProgress)}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-medium pt-1">
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3 text-pink-500 fill-pink-500" />
              <span>{points} نقطة حب (دورة 8 ساعات)</span>
            </span>
            {timeUntilReset && (
              <span className="flex items-center gap-1 text-rose-500 font-semibold" title="تتصفر النقاط تلقائياً كل 8 ساعات لتحدي مذاكرة جديد">
                <Clock className="w-3 h-3 text-rose-400" />
                <span>إعادة التصفير بعد: {timeUntilReset}</span>
              </span>
            )}
            <span className="flex items-center gap-1">
              <BookOpen className="w-3 h-3 text-pink-500" />
              <span>{notesCount} ملاحظة في الكشكول</span>
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
