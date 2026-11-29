import React from 'react';

/**
 * ChemicalDiagram
 * Pure SVG vector chemical structure and stereochemistry diagram renderer.
 * Crisp, ultra-clean, mobile-responsive, and scientifically precise for Organic Chemistry Master's level.
 */
export default function ChemicalDiagram({ type, caption, showDetails = true }) {
  switch (type) {
    // 1. Fischer Projection: (R) and (S) Lactic Acid with CIP Priorities
    case 'fischer-lactic':
    case 'lactic-acid':
      return (
        <div className="my-3 p-3.5 sm:p-5 rounded-2xl bg-white border border-pink-200 shadow-xs max-w-xl mx-auto">
          <div className="text-xs font-bold text-center text-pink-700 mb-2 flex items-center justify-center gap-1.5">
            <span>🧪 إسقاط فيشر (Fischer Projection) — حمض اللاكتيك وتحديد R / S</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* (R)-Lactic acid */}
            <div className="p-3 rounded-xl bg-pink-50/50 border border-pink-100 flex flex-col items-center">
              <span className="text-xs font-black text-slate-700 mb-1">(R)-Lactic acid</span>
              <svg viewBox="0 0 200 200" className="w-40 h-40">
                {/* Cross lines */}
                <line x1="100" y1="40" x2="100" y2="160" stroke="var(--diagram-ink)" strokeWidth="3" strokeLinecap="round" />
                <line x1="40" y1="100" x2="160" y2="100" stroke="var(--diagram-ink)" strokeWidth="3" strokeLinecap="round" />
                {/* Central C */}
                <circle cx="100" cy="100" r="5" fill="#ec4899" />
                {/* Top: COOH (Priority 2) */}
                <text x="100" y="30" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">COOH</text>
                <circle cx="100" cy="12" r="9" fill="#1d4ed8" />
                <text x="100" y="16" textAnchor="middle" className="text-[10px] font-bold fill-white">2</text>
                {/* Bottom: CH3 (Priority 3) */}
                <text x="100" y="180" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">CH₃</text>
                <circle cx="100" cy="195" r="9" fill="#047857" />
                <text x="100" y="199" textAnchor="middle" className="text-[10px] font-bold fill-white">3</text>
                {/* Left: H (Priority 4 - on horizontal!) */}
                <text x="25" y="104" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">H</text>
                <circle cx="12" cy="100" r="9" fill="#be123c" />
                <text x="12" y="104" textAnchor="middle" className="text-[10px] font-bold fill-white">4</text>
                {/* Right: OH (Priority 1) */}
                <text x="175" y="104" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">OH</text>
                <circle cx="190" cy="100" r="9" fill="#a16207" />
                <text x="190" y="104" textAnchor="middle" className="text-[10px] font-bold fill-white">1</text>
                {/* Arc showing 1 -> 2 -> 3 counter-clockwise, inverted by H horizontal -> R */}
                <path d="M 160 85 A 60 60 0 0 0 100 45" fill="none" stroke="#ec4899" strokeWidth="2" strokeDasharray="3,3" markerEnd="url(#arrow)" />
              </svg>
              <div className="text-[11px] text-center text-slate-600 mt-1 leading-snug">
                المسار يبدو عكس عقارب الساعة (S)، لكن لأن H على خط أفقي يُقلب لـ <strong>(R)</strong>!
              </div>
            </div>

            {/* (S)-Lactic acid */}
            <div className="p-3 rounded-xl bg-pink-50/50 border border-pink-100 flex flex-col items-center">
              <span className="text-xs font-black text-slate-700 mb-1">(S)-Lactic acid</span>
              <svg viewBox="0 0 200 200" className="w-40 h-40">
                {/* Cross lines */}
                <line x1="100" y1="40" x2="100" y2="160" stroke="var(--diagram-ink)" strokeWidth="3" strokeLinecap="round" />
                <line x1="40" y1="100" x2="160" y2="100" stroke="var(--diagram-ink)" strokeWidth="3" strokeLinecap="round" />
                {/* Central C */}
                <circle cx="100" cy="100" r="5" fill="#ec4899" />
                {/* Top: COOH (Priority 2) */}
                <text x="100" y="30" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">COOH</text>
                <circle cx="100" cy="12" r="9" fill="#1d4ed8" />
                <text x="100" y="16" textAnchor="middle" className="text-[10px] font-bold fill-white">2</text>
                {/* Bottom: CH3 (Priority 3) */}
                <text x="100" y="180" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">CH₃</text>
                <circle cx="100" cy="195" r="9" fill="#047857" />
                <text x="100" y="199" textAnchor="middle" className="text-[10px] font-bold fill-white">3</text>
                {/* Left: OH (Priority 1) */}
                <text x="25" y="104" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">OH</text>
                <circle cx="12" cy="100" r="9" fill="#a16207" />
                <text x="12" y="104" textAnchor="middle" className="text-[10px] font-bold fill-white">1</text>
                {/* Right: H (Priority 4) */}
                <text x="175" y="104" textAnchor="middle" className="text-xs font-bold fill-slate-800 font-mono">H</text>
                <circle cx="190" cy="100" r="9" fill="#be123c" />
                <text x="190" y="104" textAnchor="middle" className="text-[10px] font-bold fill-white">4</text>
              </svg>
              <div className="text-[11px] text-center text-slate-600 mt-1 leading-snug">
                المسار يبدو مع عقارب الساعة (R)، ومع H على الأفقي يُقلب لـ <strong>(S)</strong>!
              </div>
            </div>
          </div>
          {caption && <div className="text-xs text-center text-slate-500 mt-2">{caption}</div>}
        </div>
      );

    // 2. 3D Representations: Wedge-Dash Tetrahedral
    case 'wedge-dash':
    case 'wedge-dash-tetrahedral':
      return (
        <div className="my-3 p-4 sm:p-5 rounded-2xl bg-white border border-pink-200 shadow-xs max-w-lg mx-auto">
          <div className="text-xs font-bold text-center text-pink-700 mb-2">
            📐 تمثيل الوتد والخط المنقط في الفراغ (Wedge-Dash Representation)
          </div>
          <div className="flex justify-center">
            <svg viewBox="0 0 280 200" className="w-64 h-48">
              {/* Central C */}
              <text x="140" y="105" textAnchor="middle" className="text-sm font-bold fill-slate-800 font-mono">C*</text>
              
              {/* Top in-plane bond (solid line) */}
              <line x1="140" y1="90" x2="140" y2="35" stroke="var(--diagram-ink)" strokeWidth="3" />
              <text x="140" y="25" textAnchor="middle" className="text-xs font-bold fill-slate-700 font-mono">A (في مستوى الصفحة)</text>

              {/* Left in-plane bond (solid line) */}
              <line x1="130" y1="105" x2="65" y2="135" stroke="var(--diagram-ink)" strokeWidth="3" />
              <text x="45" y="145" textAnchor="middle" className="text-xs font-bold fill-slate-700 font-mono">B (في مستوى الصفحة)</text>

              {/* Wedge bond coming forward (solid triangle) */}
              <polygon points="145,108 200,145 190,160" fill="#ec4899" />
              <text x="220" y="155" textAnchor="middle" className="text-xs font-bold fill-pink-600 font-mono">C (بارز نحوك ▾)</text>

              {/* Dash bond going backward (hatched lines) */}
              <line x1="148" y1="98" x2="195" y2="70" stroke="var(--diagram-muted)" strokeWidth="3" strokeDasharray="4,4" />
              <text x="215" y="70" textAnchor="middle" className="text-xs font-bold fill-slate-500 font-mono">D (للداخل بعيداً ◂)</text>
            </svg>
          </div>
          <div className="text-[11px] text-center text-slate-600 bg-pink-50/60 p-2 rounded-xl mt-2 leading-relaxed">
            الخط العادي = في مستوى الورقة • <strong>الوتد المصمت (Solid Wedge)</strong> = متجه نحوك إلى الأمام • <strong>الخط المنقط (Dash)</strong> = متجه للخلف بعيداً عنك.
          </div>
        </div>
      );

    // 3. Newman Projection: Staggered vs Eclipsed
    case 'newman':
    case 'newman-conformations':
      return (
        <div className="my-3 p-4 sm:p-5 rounded-2xl bg-white border border-pink-200 shadow-xs max-w-xl mx-auto">
          <div className="text-xs font-bold text-center text-pink-700 mb-2">
            🔄 إسقاط نيومان (Newman Projection) — المقيد والمتباعد
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Staggered (Anti) */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center">
              <span className="text-xs font-bold text-emerald-700 mb-1">Staggered (متباعد - أكثر استقراراً)</span>
              <svg viewBox="0 0 180 180" className="w-36 h-36">
                {/* Back Carbon circle */}
                <circle cx="90" cy="90" r="45" fill="none" stroke="var(--diagram-muted)" strokeWidth="3" />
                {/* Back carbon bonds (extending outside circle) */}
                <line x1="90" y1="45" x2="90" y2="15" stroke="var(--diagram-muted)" strokeWidth="3" />
                <text x="90" y="10" textAnchor="middle" className="text-[11px] font-bold fill-slate-500">H</text>

                <line x1="129" y1="112" x2="155" y2="128" stroke="var(--diagram-muted)" strokeWidth="3" />
                <text x="165" y="135" textAnchor="middle" className="text-[11px] font-bold fill-slate-500">H</text>

                <line x1="51" y1="112" x2="25" y2="128" stroke="var(--diagram-muted)" strokeWidth="3" />
                <text x="15" y="135" textAnchor="middle" className="text-[11px] font-bold fill-slate-500">H</text>

                {/* Front carbon Y-bonds (meeting at center) */}
                <circle cx="90" cy="90" r="4" fill="#ec4899" />
                <line x1="90" y1="90" x2="90" y2="145" stroke="#ec4899" strokeWidth="3" />
                <text x="90" y="160" textAnchor="middle" className="text-[11px] font-bold fill-pink-600">H (أمامي)</text>

                <line x1="90" y1="90" x2="40" y2="60" stroke="#ec4899" strokeWidth="3" />
                <text x="30" y="55" textAnchor="middle" className="text-[11px] font-bold fill-pink-600">H</text>

                <line x1="90" y1="90" x2="140" y2="60" stroke="#ec4899" strokeWidth="3" />
                <text x="150" y="55" textAnchor="middle" className="text-[11px] font-bold fill-pink-600">H</text>
              </svg>
              <span className="text-[11px] text-slate-500 font-mono mt-1">زاوية ثنائية السطح = 60° (أقل تنافر)</span>
            </div>

            {/* Eclipsed */}
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center">
              <span className="text-xs font-bold text-rose-700 mb-1">Eclipsed (مقيد - أعلى طاقة)</span>
              <svg viewBox="0 0 180 180" className="w-36 h-36">
                <circle cx="90" cy="90" r="45" fill="none" stroke="var(--diagram-muted)" strokeWidth="3" />
                
                {/* Back carbon bonds (slightly offset) */}
                <line x1="95" y1="45" x2="95" y2="15" stroke="var(--diagram-muted)" strokeWidth="3" />
                <text x="100" y="10" textAnchor="middle" className="text-[11px] font-bold fill-slate-400">H</text>

                <line x1="130" y1="108" x2="156" y2="124" stroke="var(--diagram-muted)" strokeWidth="3" />
                <text x="165" y="135" textAnchor="middle" className="text-[11px] font-bold fill-slate-400">H</text>

                <line x1="50" y1="108" x2="24" y2="124" stroke="var(--diagram-muted)" strokeWidth="3" />
                <text x="15" y="135" textAnchor="middle" className="text-[11px] font-bold fill-slate-400">H</text>

                {/* Front carbon bonds right next to them */}
                <circle cx="90" cy="90" r="4" fill="#be123c" />
                <line x1="90" y1="90" x2="90" y2="20" stroke="#f43f5e" strokeWidth="3" />
                <text x="80" y="12" textAnchor="middle" className="text-[11px] font-bold fill-rose-600">H</text>

                <line x1="90" y1="90" x2="148" y2="120" stroke="#f43f5e" strokeWidth="3" />
                <text x="150" y="145" textAnchor="middle" className="text-[11px] font-bold fill-rose-600">H</text>

                <line x1="90" y1="90" x2="32" y2="120" stroke="#f43f5e" strokeWidth="3" />
                <text x="30" y="145" textAnchor="middle" className="text-[11px] font-bold fill-rose-600">H</text>
              </svg>
              <span className="text-[11px] text-slate-500 font-mono mt-1">زاوية ثنائية السطح = 0° (تنافر تجاذبي)</span>
            </div>
          </div>
        </div>
      );

    // 4. Tartaric Acid: Meso vs Active Enantiomers
    case 'tartaric-acid':
    case 'tartaric-meso':
      return (
        <div className="my-3 p-4 sm:p-5 rounded-2xl bg-white border border-pink-200 shadow-xs max-w-2xl mx-auto">
          <div className="text-xs font-bold text-center text-pink-700 mb-2">
            🍇 حمض الطرطريك ومفهوم مركب Meso (مرآة داخلية ملغية للنشاط الضوئي)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            {/* (2R, 3R) */}
            <div className="p-2.5 rounded-xl bg-pink-50/50 border border-pink-100 flex flex-col items-center">
              <span className="text-[11px] font-bold text-slate-700 mb-1">(2R, 3R)-(+) نشط ضوئياً</span>
              <svg viewBox="0 0 120 160" className="w-28 h-36">
                <line x1="60" y1="20" x2="60" y2="140" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <line x1="25" y1="60" x2="95" y2="60" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <line x1="25" y1="100" x2="95" y2="100" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <text x="60" y="15" textAnchor="middle" className="text-[10px] font-bold fill-slate-800">COOH</text>
                <text x="60" y="152" textAnchor="middle" className="text-[10px] font-bold fill-slate-800">COOH</text>
                <text x="15" y="64" textAnchor="middle" className="text-[10px] font-bold fill-slate-700">H</text>
                <text x="105" y="64" textAnchor="middle" className="text-[10px] font-bold fill-pink-600">OH</text>
                <text x="15" y="104" textAnchor="middle" className="text-[10px] font-bold fill-pink-600">OH</text>
                <text x="105" y="104" textAnchor="middle" className="text-[10px] font-bold fill-slate-700">H</text>
              </svg>
              <span className="text-[10px] text-pink-700 font-bold mt-1">يدير الضوء (+) دكسترو</span>
            </div>

            {/* (2S, 3S) */}
            <div className="p-2.5 rounded-xl bg-pink-50/50 border border-pink-100 flex flex-col items-center">
              <span className="text-[11px] font-bold text-slate-700 mb-1">(2S, 3S)-(-) نشط ضوئياً</span>
              <svg viewBox="0 0 120 160" className="w-28 h-36">
                <line x1="60" y1="20" x2="60" y2="140" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <line x1="25" y1="60" x2="95" y2="60" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <line x1="25" y1="100" x2="95" y2="100" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <text x="60" y="15" textAnchor="middle" className="text-[10px] font-bold fill-slate-800">COOH</text>
                <text x="60" y="152" textAnchor="middle" className="text-[10px] font-bold fill-slate-800">COOH</text>
                <text x="15" y="64" textAnchor="middle" className="text-[10px] font-bold fill-pink-600">OH</text>
                <text x="105" y="64" textAnchor="middle" className="text-[10px] font-bold fill-slate-700">H</text>
                <text x="15" y="104" textAnchor="middle" className="text-[10px] font-bold fill-slate-700">H</text>
                <text x="105" y="104" textAnchor="middle" className="text-[10px] font-bold fill-pink-600">OH</text>
              </svg>
              <span className="text-[10px] text-pink-700 font-bold mt-1">يدير الضوء (-) ليفو</span>
            </div>

            {/* Meso */}
            <div className="p-2.5 rounded-xl bg-purple-50/70 border-2 border-dashed border-purple-300 flex flex-col items-center">
              <span className="text-[11px] font-black text-purple-800 mb-1">Meso (غير نشط ضوئياً 🛑)</span>
              <svg viewBox="0 0 120 160" className="w-28 h-36">
                <line x1="60" y1="20" x2="60" y2="140" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <line x1="25" y1="60" x2="95" y2="60" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                <line x1="25" y1="100" x2="95" y2="100" stroke="var(--diagram-ink)" strokeWidth="2.5" />
                {/* Internal plane of symmetry */}
                <line x1="10" y1="80" x2="110" y2="80" stroke="#a855f7" strokeWidth="2" strokeDasharray="3,3" />
                <text x="60" y="15" textAnchor="middle" className="text-[10px] font-bold fill-slate-800">COOH</text>
                <text x="60" y="152" textAnchor="middle" className="text-[10px] font-bold fill-slate-800">COOH</text>
                <text x="15" y="64" textAnchor="middle" className="text-[10px] font-bold fill-slate-700">H</text>
                <text x="105" y="64" textAnchor="middle" className="text-[10px] font-bold fill-purple-600">OH</text>
                <text x="15" y="104" textAnchor="middle" className="text-[10px] font-bold fill-slate-700">H</text>
                <text x="105" y="104" textAnchor="middle" className="text-[10px] font-bold fill-purple-600">OH</text>
              </svg>
              <span className="text-[10px] text-purple-700 font-bold mt-1">مستوى تماثل داخلي (σ)</span>
            </div>
          </div>
          <div className="text-[11px] text-slate-600 bg-white p-2 rounded-xl border border-slate-100 mt-2 text-center">
            مركب <strong>Meso</strong> يحتوي على مركزين كيراليين ولكن يمتلك مستوى تماثل داخلي يقسم الجزيء لنصفين متطابقين، فيلغي النصف العلوي دوران النصف السفلي (Internal Compensation).
          </div>
        </div>
      );

    // 5. CIP Priority Rules Summary
    case 'cip-rules':
    case 'cip':
      return (
        <div className="my-3 p-4 rounded-2xl bg-white border border-pink-200 shadow-xs max-w-xl mx-auto">
          <div className="text-xs font-bold text-center text-pink-700 mb-2">
            🥇 ترتيب أولويات CIP (Cahn-Ingold-Prelog Rules) حسب العدد الذري (Z)
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-mono font-bold text-slate-700">
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-300">I (53)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-300">Br (35)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300">Cl (17)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-yellow-100 text-yellow-800 border border-yellow-300">S (16)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-800 border border-blue-300">F (9)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-800 border border-rose-300">O (8)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-800 border border-purple-300">N (7)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-300">C (6)</span>
            <span>&gt;</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 border border-slate-200">H (1)</span>
          </div>
          <div className="text-[11px] text-slate-600 bg-pink-50/50 p-2.5 rounded-xl border border-pink-100 mt-2.5 space-y-1">
            <div>• <strong>قاعدة الروابط المتعددة:</strong> الرابطة المزدوجة C=O تُعامل كأن الكربون مرتبط بذرتي أكسجين (O, O).</div>
            <div>• <strong>قاعدة النظائر:</strong> التريتيوم (³H) &gt; الديوتيريوم (²H) &gt; الهيدروجين (¹H).</div>
          </div>
        </div>
      );

    // 6. E / Z Alkenes
    case 'ez-alkene':
    case 'alkene-ez':
      return (
        <div className="my-3 p-4 rounded-2xl bg-white border border-pink-200 shadow-xs max-w-xl mx-auto">
          <div className="text-xs font-bold text-center text-pink-700 mb-2">
            🔀 تسمية الألكينات بنظام (E / Z) وفق أولويات CIP
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-pink-50/60 border border-pink-200 text-center">
              <span className="text-xs font-black text-pink-700 block mb-1">(Z)-Isomer (Zusammen = معاً)</span>
              <svg viewBox="0 0 160 100" className="w-36 h-24 mx-auto">
                <line x1="60" y1="50" x2="100" y2="50" stroke="var(--diagram-ink)" strokeWidth="5" />
                <line x1="60" y1="44" x2="100" y2="44" stroke="var(--diagram-ink)" strokeWidth="3" />
                {/* Left C branches */}
                <line x1="60" y1="50" x2="30" y2="25" stroke="#ec4899" strokeWidth="3" />
                <text x="20" y="25" textAnchor="middle" className="text-xs font-bold fill-pink-600">Br (1)</text>
                <line x1="60" y1="50" x2="30" y2="75" stroke="var(--diagram-muted)" strokeWidth="2.5" />
                <text x="20" y="80" textAnchor="middle" className="text-xs font-bold fill-slate-400">H (2)</text>
                {/* Right C branches */}
                <line x1="100" y1="50" x2="130" y2="25" stroke="#ec4899" strokeWidth="3" />
                <text x="140" y="25" textAnchor="middle" className="text-xs font-bold fill-pink-600">Cl (1)</text>
                <line x1="100" y1="50" x2="130" y2="75" stroke="var(--diagram-muted)" strokeWidth="2.5" />
                <text x="140" y="80" textAnchor="middle" className="text-xs font-bold fill-slate-400">CH₃ (2)</text>
              </svg>
              <span className="text-[10px] text-pink-700 font-bold block mt-1">المجموعتان الأعلى أولوية (1, 1) في نفس الجانب!</span>
            </div>

            <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200 text-center">
              <span className="text-xs font-black text-purple-700 block mb-1">(E)-Isomer (Entgegen = متعاكسان)</span>
              <svg viewBox="0 0 160 100" className="w-36 h-24 mx-auto">
                <line x1="60" y1="50" x2="100" y2="50" stroke="var(--diagram-ink)" strokeWidth="5" />
                <line x1="60" y1="44" x2="100" y2="44" stroke="var(--diagram-ink)" strokeWidth="3" />
                {/* Left C branches */}
                <line x1="60" y1="50" x2="30" y2="25" stroke="#a855f7" strokeWidth="3" />
                <text x="20" y="25" textAnchor="middle" className="text-xs font-bold fill-purple-600">Br (1)</text>
                <line x1="60" y1="50" x2="30" y2="75" stroke="var(--diagram-muted)" strokeWidth="2.5" />
                <text x="20" y="80" textAnchor="middle" className="text-xs font-bold fill-slate-400">H (2)</text>
                {/* Right C branches */}
                <line x1="100" y1="50" x2="130" y2="25" stroke="var(--diagram-muted)" strokeWidth="2.5" />
                <text x="140" y="25" textAnchor="middle" className="text-xs font-bold fill-slate-400">CH₃ (2)</text>
                <line x1="100" y1="50" x2="130" y2="75" stroke="#a855f7" strokeWidth="3" />
                <text x="140" y="80" textAnchor="middle" className="text-xs font-bold fill-purple-600">Cl (1)</text>
              </svg>
              <span className="text-[10px] text-purple-700 font-bold block mt-1">المجموعتان الأعلى أولوية (1, 1) على جانبين متقابلين!</span>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
