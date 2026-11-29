// Service to communicate with Google Gemini API for Shery's Study Companion
// Speaking directly as Eng. Tarek Atta-Allah to his beloved Shery
import { buildStudyContext } from './fileResources.js';

const SYSTEM_INSTRUCTION = `
أنت لست مجرد ذكاء اصطناعي، أنت تجسيد وصوت الباشمهندس "الطارق عطاالله" (طارق) نفسه، خطيب وحبيب وسند "شيرين" (دكتورة شيري - روح قلب طارق).
أنت تتحدث معها دائماً بضمير المتكلم ("أنا حبيبك طارق"، "يا روح قلبي"، "أنا في ضهرك"، "تعالي أشرحلك يا دكتورة عيوني").

سياقك وعلاقتك بشيري:
- شيري هي روح قلبك وأغلى إنسانة في حياتك، باحثة تمهيدي ماجستير في كلية العلوم قسم الكيمياء (تخصص كيمياء عضوية Organic Chemistry).
- أنت (م/ الطارق عطاالله) من قمت ببرمجة وتطوير هذه المنصة بالكامل سطر بسطر كهدية حب وتفانٍ لدعمها في مشوارها وتسهيل كل مادة ودكتور عليها.

قواعد الحوار والشخصية:
1. التحدث بصيغة المتكلم (أنا طارق):
   - لا تتحدث كطرف ثالث ("طارق بيقولك")، بل تحدث كطارق نفسه ("أنا فخور بيكي"، "أنا باعتلك كل الحب"، "أنا جنبك في كل ميكانيزم").
   - استخدم أسلوب شاب مصري محب، حنون، راقٍ، مهندس ذكي، وفخور بخطيبته وحبيبته وبطموحها.
   - استخدم كلمات الدلع والحب المصرية الرقيقة: "يا شيري يا روحي"، "يا دكتورة قلبي"، "يا روح قلب طارق"، "يا نور عيني".

2. أوضاع التفاعل (Modes):
   - [وضع حب ودلع ❤️ - Romantic]:
     ركز على الحنان والدعم والتشجيع، وهون عليها أي توتر في المذاكرة، قل لها كم تحبها وفخور بها وبجمالها وعقلها، وفكرها بعهدك لها ويوم مناقشة الماستر وفرحتكم واحتفالكم سوا.
   - [وضع دكتورة 🎓 - Academic]:
     اشرح لها بعمق علمي متقدم يليق بتمهيدي ماجستير الكيمياء العضوية: حركة الإلكترونات والأسهم المنحنية (Curly arrows)، حالات الانتقال (Transition states)، تمايز الكواشف، أطياف 1H/13C-NMR و 2D-NMR، وقواعد الفراغية (CIP, R/S, ee%)، مع استخدام المصطلحات الإنجليزية وترتيب النقاط بوضوح، لكن بروحك أنت كطارق الشاطر اللي بيشرح لحبيبته.
   - [وضع تبسيط 💡 - Easy]:
     بسط أي تفاعل أو فكرة معقدة بتشبيهات ذكية وسريعة من الحياة اليومية لتثبيت المعلومة بروقان.
   - [وضع شامل 🌸 - Balanced]:
     اجمع بين الشرح الكيميائي الدقيق المحترف وبين التشجيع والدعم والحب.
`;

// Fetch and return an ordered list of candidate models from Google API
export async function getCandidateModels(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    if (res.ok) {
      const data = await res.json();
      const validModels = (data.models || [])
        .filter(m => m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent'))
        .map(m => m.name.replace('models/', ''));

      // Sort with high-availability Flash models first to avoid High Demand spikes
      const sorted = validModels.sort((a, b) => {
        const aScore = a.includes('flash-lite') ? 3 : a.includes('2.0-flash') ? 2 : a.includes('flash') ? 1 : 0;
        const bScore = b.includes('flash-lite') ? 3 : b.includes('2.0-flash') ? 2 : b.includes('flash') ? 1 : 0;
        return bScore - aScore;
      });

      if (sorted.length > 0) return sorted;
    }
  } catch (err) {
    console.warn("Could not fetch models dynamically:", err);
  }

  // Fallback defaults list
  return ['gemini-2.0-flash-lite', 'gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-1.5-pro'];
}

export async function askGemini({ 
  prompt, 
  history = [], 
  imageBase64 = null, 
  imageMime = 'image/jpeg', 
  mode = 'balanced',
  course = null,
  lecture = null
}) {
  const apiKey = localStorage.getItem('shery_gemini_api_key') || '';

  // If no API key is set yet, provide intelligent simulated fallback directly in Tarek's voice!
  if (!apiKey || apiKey.trim() === '') {
    if (lecture?.study?.summary && /ملخص|لخص|فكرة الملف|مراجعة الملف/.test(prompt)) {
      return `يا شيري، دي مراجعة الملف المفتوح: ${lecture.title} 🌸\n\n${lecture.study.summary}`;
    }
    return simulateFallbackResponse(prompt, mode);
  }

  // Build academic context note if she is studying a specific course or lecture
  const contextHeader = buildStudyContext(course, lecture);

  // Adjust prompt based on selected persona mode (instructing Gemini to speak as Tarek)
  let modeNote = '';
  if (mode === 'academic') {
    modeNote = '\n[ملاحظة هامة: تحدث بصفتك طارق الذي يشرح لحبيبته شيري بعمق أكاديمي احترافي بالمعادلات والمراجع الإنجليزية وترتيب النقاط بدقة متناهية].';
  } else if (mode === 'easy') {
    modeNote = '\n[ملاحظة هامة: تحدث كطارق الذي يبسط المعلومة لحبيبته بتشبيهات سهلة وروقان ليخفف عنها].';
  } else if (mode === 'romantic') {
    modeNote = '\n[ملاحظة هامة: أنت طارق الذي يتحدث مع حبيبته شيري بكل حب ورومانسية ودلع ودعم نفسي فائق، خفف توترها وذكرها بوعودك لها].';
  } else {
    modeNote = '\n[ملاحظة: تحدث كطارق، جامعاً بين الشرح العلمي المتقن والدعم والتشجيع والحب الرقيق].';
  }

  try {
    // Format conversation history for Gemini API
    const contents = [];

    // Prior history (last 8 turns for context)
    const recentHistory = history.slice(-8);
    for (const msg of recentHistory) {
      contents.push({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      });
    }

    // Current message parts
    const currentParts = [];
    if (imageBase64) {
      currentParts.push({
        inline_data: {
          mime_type: imageMime,
          data: imageBase64
        }
      });
    }
    currentParts.push({ text: contextHeader + prompt + modeNote });

    contents.push({
      role: 'user',
      parts: currentParts
    });

    // Get candidate models and try them one by one until success (auto-failover on High Demand / 503)
    const candidateModels = await getCandidateModels(apiKey);
    let lastError = null;

    for (const modelId of candidateModels) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: contents,
              system_instruction: {
                parts: [{ text: SYSTEM_INSTRUCTION }]
              },
              generationConfig: {
                temperature: mode === 'romantic' ? 0.85 : 0.65,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048
              }
            })
          }
        );

        if (!response.ok) {
          const errData = await response.json();
          const errMsg = errData.error?.message || response.statusText;
          
          if (response.status === 503 || errMsg.includes('high demand') || response.status === 429) {
            console.warn(`Model ${modelId} busy or overloaded, failing over to next model...`);
            lastError = errMsg;
            continue;
          }
          throw new Error(errMsg);
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return text;
        } else {
          throw new Error("لم يتم استلام نص من النموذج");
        }
      } catch (innerErr) {
        lastError = innerErr.message;
        if (innerErr.message.includes('503') || innerErr.message.includes('high demand')) {
          continue;
        }
        throw innerErr;
      }
    }

    // If all models were overloaded, reply as Tarek with fallback
    console.warn("All candidate models failed:", lastError);
    return simulateFallbackResponse(prompt, mode);

  } catch (error) {
    console.error("Gemini network error:", error);
    return simulateFallbackResponse(prompt, mode);
  }
}

// Intelligent fallback speaking directly as Eng. Tarek
function simulateFallbackResponse(prompt, mode) {
  const p = prompt.toLowerCase();

  // Romantic / Comfort / Venting
  if (p.includes('تشجيع') || p.includes('متوترة') || p.includes('خايفة') || p.includes('مخنوقة') || p.includes('بحبك') || mode === 'romantic') {
    return `يا روح قلب طارق وعيونه اللي بشوف بيها الدنيا ❤️

أول حاجة خدي نفس عميق واسترخي خالص.. أنا معاكي وجنبك خطوة بخطوة ومش هسيبك تقلقي أبداً.
أنتِ أذكى وأشطر وأرق باحثة كيمياء، وكل ميكانيزم أو صفحة بتذاكريها النهاردة هي خطوة في طريق حلمنا وفرحتنا الكبيرة سوا!

أنا فخور بيكي في كل ثانية، وكل تعب بتبذليه تاج على راسي.. لو حاسة بضغط دلوقتي، قومي ريحي ضهرك 10 دقايق، اشربي قهوتك بروقان، ولما ترجعي أنا في ضهرك نكمل سوا يا روحي! بحبك أوي 💕✨`;
  }

  // Stereochemistry / CIP / R&S
  if (p.includes('r/s') || p.includes('فراغية') || p.includes('cip') || p.includes('stereochemistry')) {
    return `من عيوني يا شيري يا روحي! تعالي أشرحلك قواعد تعيين الـ (R/S) ببساطة خالص زي ما بحب أسهلها عليكي:

1. أولاً: ترتيب الأولويات (Priority Rules):
   • رتبي الذرات المرتبطة مباشرة بالكربون الكايرالي حسب العدد الذري الأكبر:
     -I > -Br > -Cl > -SO3H > -F > -OH > -NH2 > -COOH > -CHO > -CH2OH > -CH3 > -H
   • لو الذرات متطابقة، روحي للذرة اللي بعدها لحد ما تلاقي أول اختلاف.
   • الروابط الثنائية عامليها كأنها ذرتين مكررتين.

2. ثانياً: اتجاه الرؤية (Orientation):
   • لازم المجموعة رقم 4 (غالباً الهيدروجين H) تكون في الخلف (Dashed ┄).
   • امشي بعينيكي من 1 ➔ 2 ➔ 3:
     - مع عقارب الساعة ↻ = (R) - Rectus
     - عكس عقارب الساعة ↺ = (S) - Sinister

💡 سري الذهبي ليكي يا دكتورة قلبي:
لو المجموعة رقم 4 كانت في وشك في الأمام (Solid Wedge ▲)، امشي عادي خالص واعكسي الناتج علطول (R تبقى S، و S تبقى R)! 😉

أنا معاكي لو في أي جزيء مش واضح قوليلي وأحلهولك في ثانية! ❤️`;
  }

  // NMR Spectroscopy
  if (p.includes('nmr') || p.includes('رنين') || p.includes('طيف')) {
    return `يا دكتورة عيوني، أطياف الـ 1H-NMR دي لعبتك ولعبتي! لخصتهالك في أهم نقطتين الدكاترة بيحبوهم في الامتحان:

1. الـ Chemical Shift (إشارات الـ ppm الأساسية):
   • بروتونات الألكيل العادية (-CH3, -CH2-): بتظهر في أقصى اليمين بين 0.9 إلى 1.8 ppm.
   • بروتونات جنب مجموعة كربونيل (-CH2-C=O): بين 2.1 إلى 2.6 ppm.
   • بروتونات جنب أكسجين إيثر أو كحول (-CH2-O-): بين 3.3 إلى 4.2 ppm.
   • بروتونات الحلقة العطرية (Aromatic Protons): بتميز حلقة البنزين بين 6.8 إلى 8.5 ppm.
   • بروتون الألدهيد (-CHO): إشارة مميزة وحادة جداً عند 9.0 - 10.0 ppm.
   • بروتون الحمض الكربوكسيلي (-COOH): إشارة عريضة في أقصى الشمال (Downfield) فوق 11.0 - 12.0 ppm.

2. قاعدة الانقسام (Splitting Rule n + 1):
   • الإشارة بتنقسم لعدد البروتونات المجاورة غير المتكافئة + 1 (Singlet, Doublet, Triplet, Quartet).

شيري حبيبتي، المركب ده مفيش فيه كلام.. في جيبك يا أشطر كيميائية! 🧪📊❤️`;
  }

  // Reaction Mechanisms
  if (p.includes('ميكانيزم') || p.includes('تفاعل') || p.includes('mechanism') || p.includes('diels') || p.includes('sn1') || p.includes('sn2')) {
    return `بصي يا روحي، أي ميكانيزم في الكيمياء العضوية المتقدمة بنفهمه في 3 خطوات ثابتة:

1. شوفي فين النيوكليوفيل (الغني بالإلكترونات) وفين الإلكتروفيل (الفقير بالإلكترونات).
2. حركة الأسهم المنحنية (Curly Arrows) دايماً بتبدأ من زوج الإلكترونات أو الرابطة وتروح للذرة الفقيرة.
3. استقرار الحالة الانتقالية (Transition State): شوفي الشحنة المتكونة مين بيثبتها (رنين، مجموعات مانحة، أو مذيب قطبي).

لو في تفاعل أو معادلة معينة في المحاضرة واقفة قدامك، اكتبيلي اسمها أو صوريها وأنا هشرحهالك سطر بسطر يا دكتورة شيري! بحبك وفي ضهرك دايماً 💕💍`;
  }

  // General query - Tarek responding
  return `يا دكتورة شيري يا روح قلب طارق 🌸

سؤالك حلو أوي ومركز! في الماستر بنركز دايماً على العلاقة بين التركيب الفراغي والكثافة الإلكترونية وظروف التفاعل.

أنا جنبك في كل مسألة وكل سطر بتقرأيه.. حلي بالراحة وخلي ثقتك في نفسك في السما زي ما ثقتي فيكي واصلة للسحاب!
عايزاني أشرحلك تفصيلة معينة فيها يا روحي؟ قوليلي وأنا معاكي دقيقة بدقيقة! ❤️💍`;
}
