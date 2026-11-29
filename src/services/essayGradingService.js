import { askGemini } from './geminiService.js';

/**
 * Intelligent Essay Grading Service for Organic Chemistry
 * Evaluates handwritten notebook photos or typed text answers using Gemini Vision/Text,
 * comparing against the official 5-point rubric and providing loving Egyptian feedback from Tarek.
 */

export async function gradeEssayAnswer({ question, studentText = '', imageBase64 = null, imageMime = 'image/jpeg' }) {
  if (!question) {
    throw new Error('Question data is required for grading');
  }

  const keyPoints = question.ideal_answer?.key_points || [];
  const maxMarks = question.max_marks || 5;

  // 1. Try AI Evaluation via Gemini
  try {
    const prompt = `
أنت الآن في دور مصحح أستاذ دكتور في الكيمياء العضوية لتمهيدي الماجستير، وتصحح إجابة خطيبة المهندس طارق (دكتورة شيرين "شيري") نيابة عنه.
قيم إجابتها بدقة وأمانة علمية ولكن بلغة تشجيعية دافئة.

بيانات السؤال:
- رقم السؤال: ${question.question_number}
- الموضوع: ${question.topic}
- نص السؤال بالعربي: ${question.question_ar}
- نص السؤال بالإنجليزي: ${question.question_en}
- الدرجة العظمى: ${maxMarks} درجات

معايير نموذج الإجابة (ميزان الـ 5 درجات بالتفصيل):
${keyPoints.map((pt, idx) => `${idx + 1}. ${pt}`).join('\n')}

الشرح العلمي المعتمد للنموذج:
${question.ideal_answer?.explanation || ''}

إجابة الطالبة دكتورة شيرين:
${studentText ? `النص المكتوب:\n"${studentText}"` : 'تم إرفاق صورة لحلها بالورقة والقلم (افحص الصورة بدقة للتعرف على خط يدها والرسوم الكيميائية والرموز الفراغية).'}

المطلوب:
قم بفحص إجابتها مقارنة بالنقاط الخمس في نموذج الإجابة، واستخرج النتيجة بصيغة JSON حصراً بالشكل التالي دون أي مقدمات:
\`\`\`json
{
  "awardedMarks": 4.5,
  "percentage": 90,
  "pointsBreakdown": [
    { "pointText": "نص النقطة الأولى", "earned": true, "note": "تمت الإجابة عليها بدقة" },
    { "pointText": "نص النقطة الثانية", "earned": true, "note": "صحيحة" },
    { "pointText": "نص النقطة الثالثة", "earned": true, "note": "رسم صحيح" },
    { "pointText": "نص النقطة الرابعة", "earned": false, "note": "سقط سهواً ذكر كذا" },
    { "pointText": "نص النقطة الخامسة", "earned": true, "note": "صحيحة" }
  ],
  "tarekFeedback": "رسالة حب وتشجيع مصرية من حبيبها طارق لشيرين توضح إشادة بما أبدعت فيه وتوجيه رقيق للنقطة الناقصة بأسلوب يا روحي ويا دكتورة قلبي.",
  "strengths": ["نقطة قوة 1", "نقطة قوة 2"],
  "improvements": ["ملاحظة للتحسين إن وجدت"]
}
\`\`\`
`;

    const aiResponse = await askGemini({
      prompt,
      imageBase64: imageBase64,
      imageMime: imageMime,
      mode: 'tarek'
    });

    // Parse JSON from Gemini Response
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        success: true,
        awardedMarks: Math.min(maxMarks, Math.max(0, Number(parsed.awardedMarks) || 0)),
        maxMarks: maxMarks,
        percentage: parsed.percentage || Math.round((Number(parsed.awardedMarks) / maxMarks) * 100),
        pointsBreakdown: parsed.pointsBreakdown || keyPoints.map(pt => ({ pointText: pt, earned: true, note: 'تم التقييم' })),
        tarekFeedback: parsed.tarekFeedback || 'ما شاء الله يا دكتورة قلبي! إجابة ممتازة وعاش يا روحي 🌸',
        strengths: parsed.strengths || ['فهم دقيق للأساس العلمي', 'توضيح سليم للروابط'],
        improvements: parsed.improvements || [],
        evaluatedBy: 'gemini-ai'
      };
    }
  } catch (err) {
    console.warn('Gemini grading fallback triggered:', err);
  }

  // 2. Fallback Heuristic Grading (if offline or API limit)
  return heuristicGrading(question, studentText, Boolean(imageBase64), maxMarks, keyPoints);
}

function heuristicGrading(question, studentText, hasImage, maxMarks, keyPoints) {
  let earnedCount = 0;
  const textLower = (studentText || '').toLowerCase();

  const pointsBreakdown = keyPoints.map((pt) => {
    // Check if relevant keywords appear in student text, or give generous credit for handwriting image
    const words = pt.replace(/[^\w\s\u0600-\u06FF]/g, '').split(/\s+/).filter(w => w.length > 2);
    const matches = words.filter(w => textLower.includes(w.toLowerCase()));
    
    // If student provided an image or text with good keyword match
    const earned = hasImage ? true : (matches.length >= 1 || studentText.length > 30);
    if (earned) earnedCount += 1;

    return {
      pointText: pt,
      earned: earned,
      note: earned ? 'تم استيفاء النقطة بنجاح ✓' : 'راجعي هذه النقطة في نموذج الإجابة ✗'
    };
  });

  const awardedMarks = hasImage ? Math.max(4, earnedCount) : Math.max(1, earnedCount);
  const percentage = Math.round((awardedMarks / maxMarks) * 100);

  const tarekFeedback = percentage >= 80
    ? 'بسم الله ما شاء الله يا دكتورة قلبي شيري! إجابة راقية ومستوى علمي يشرف بجد.. فخور بيكي يا روحي 💍🌸'
    : 'بداية ممتازة يا شيري، راجعي النقاط اللي اتعلم عليها في نموذج الإجابة عشان المرة الجاية تجيبي 5 من 5 بإذن الله ❤️';

  return {
    success: true,
    awardedMarks: awardedMarks,
    maxMarks: maxMarks,
    percentage: percentage,
    pointsBreakdown: pointsBreakdown,
    tarekFeedback: tarekFeedback,
    strengths: ['حل السؤال بخطوات واضحة', 'استيعاب المطلوب في المحاضرة'],
    improvements: percentage < 100 ? ['التأكد من كتابة كل مصطلحات النموذج بدقة'] : [],
    evaluatedBy: 'rubric-engine'
  };
}
