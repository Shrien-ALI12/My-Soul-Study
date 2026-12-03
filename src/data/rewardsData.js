export const INITIAL_REWARDS = [
  {
    id: "rew-1",
    title: "خروجة عشاء راقية على ذوقك يا روحي 🍽️❤️",
    description: "في أي مطعم تختاريه، والتحلية وكل طلباتك أوامر على حسابي!",
    pointsRequired: 500,
    icon: "UtensilsCrossed",
    claimed: false
  },
  {
    id: "rew-2",
    title: "أحلى بوكيه ورد طبيعي مخصوص ليكي 💐",
    description: "ورد يوصل لحد عندك عشان يفكرك قد إيه أنتِ رقيقة وجميلة وأغلى حاجة في حياتي.",
    pointsRequired: 800,
    icon: "Flower2",
    claimed: false
  },
  {
    id: "rew-3",
    title: "يوم فري كامل ودلع بدون سيرة المذاكرة 💆‍♀️",
    description: "يوم كامل راحة وهدوء ودلع معايا، نخرج أو نتفرج على فيلم سوا وننسى الكيمياء والدكاترة!",
    pointsRequired: 1200,
    icon: "Sparkles",
    claimed: false
  },
  {
    id: "rew-4",
    title: "فنجان قهوتك المظبوط وحاجة حلوة من إيدي ☕🍫",
    description: "جلسة رواقان وكوباية قهوة متظبطة أعملهالك بكل حب لتعديل المزاج بعد السهر.",
    pointsRequired: 300,
    icon: "Coffee",
    claimed: false
  },
  {
    id: "rew-5",
    title: "هدية الماستر الكبيرة (المفاجأة السرية) 🎁✨",
    description: "مفاجأة غالية جداً مجهزهالك بإيدي أول ما تخلصي امتحانات التمهيدي بامتياز يا دكتورة قلبي!",
    pointsRequired: 2000,
    icon: "Gift",
    claimed: false
  }
  ,{ id: 'rew-6', title: 'رسالة حب مخصوص ليكي 💌', description: 'رسالة جديدة من طارق تحتفل بتعبك وإنجازك.', pointsRequired: 50, icon: 'Heart', claimed: false },
  { id: 'rew-7', title: 'شوكولاتة على ذوقك 🍫', description: 'اختاري الشوكولاتة اللي بتحبيها وهتوصلك من طارق.', pointsRequired: 100, icon: 'Gift', claimed: false },
  { id: 'rew-8', title: 'آيس كريم وحاجة حلوة 🍦', description: 'استراحة حلوة تستاهليها بعد مجهودك.', pointsRequired: 150, icon: 'Coffee', claimed: false },
  { id: 'rew-9', title: 'مكالمة فضفضة ورواقان 📞', description: 'نص ساعة ليكي مع طارق تحكي فيها براحتك.', pointsRequired: 200, icon: 'Heart', claimed: false },
  { id: 'rew-10', title: 'سهرة فيلم من اختيارك 🎬', description: 'الفيلم والسناكس على ذوقك، وليلة لطيفة سوا.', pointsRequired: 400, icon: 'Sparkles', claimed: false },
  { id: 'rew-11', title: 'كتاب جديد تختاريه 📚', description: 'كتاب نفسك فيه هدية على اجتهادك.', pointsRequired: 650, icon: 'Gift', claimed: false },
  { id: 'rew-12', title: 'صندوق مفاجآت صغير 🎀', description: 'حاجات بتحبيها متجمعة في هدية مخصوص ليكي.', pointsRequired: 1000, icon: 'Gift', claimed: false }
];

export function mergeRewards(saved = []) {
  return INITIAL_REWARDS.map(reward => ({ ...reward, claimed: Boolean(saved.find(item => item.id === reward.id)?.claimed) }))
    .sort((a, b) => a.pointsRequired - b.pointsRequired);
}

export const POINTS_CYCLE_MS = 8 * 60 * 60 * 1000;
export const POINT_SOURCES = {
  quiz: { label: 'إجابة صحيحة في المراجعة', points: 20 },
  practice: { label: 'إجابة صحيحة في تدريب الامتحان', points: 10 },
  exam: { label: 'إنهاء امتحان اختيار من متعدد', max: 15000, unit: 15 },
  essay: { label: 'تقييم إجابة مقالية', max: 1000, unit: 1 },
  flashcard: { label: 'إتقان كارت مراجعة', points: 15 },
  focus: { label: 'إكمال جلسة تركيز 25 دقيقة', points: 25 },
  shortBreak: { label: 'إكمال استراحة 5 دقائق', points: 5 },
  longBreak: { label: 'إكمال استراحة 15 دقيقة', points: 15 },
  memory: { label: 'الفوز في لعبة الذاكرة', points: 50 },
  tictactoe: { label: 'الفوز في إكس أو', points: 30 }
};
