// Authored revision material, tied to the page numbering of each uploaded PDF.
import { WAGDY_STUDY_PLANS } from './studyPlans.js';
// Tuple format for MCQs: Arabic, English, four bilingual options, correct index,
// Arabic explanation, English explanation. No random or duplicated question variants.
export function buildStudyPack({ fileId, fileName, title, pageCount, sections }) {
  const sourceNote = `شرح وتدريبات أُعدت للموقع بالاستناد إلى ${fileName} (${pageCount} صفحة). أرقام الصفحات هي صفحات ملف PDF. ترتيب الملفات للمذاكرة ولا يمثل ترقيم محاضرات رسمي. الأسئلة ونماذج الإجابة تدريبية وليست امتحانات رسمية للدكتور.`;
  const numbered = sections.map((section, index) => ({ ...section, id: `wagdy-${fileId}-section-${index + 1}`, number: index + 1 }));
  const studyPlan = WAGDY_STUDY_PLANS[fileId];
  const planText = studyPlan ? `**هدف الملف:** ${studyPlan.focus}\n\n${studyPlan.sessions.map((session, index) => `${index + 1}. ${session.title} (المحاور ${session.sections.join('، ')}): ${session.task} للتأكد من الفهم: ${session.recall}`).join('\n')}\n\nبعد الانتهاء: حلي10MCQ في التدريب الفوري، ثم امتحان الملف كاملاً دون كشف الحل. استهدفي80% مع تفسير الإجابات، واختاري5أسئلة مقالي من أجزاء مختلفة واستهدفي4/5 في كل منها بالمقارنة بالنموذج. سجلي الأخطاء وراجعيها في اليوم التالي ثم بعد3أيام.` : '';
  const sectionText = section => `### ${section.number}. ${section.title} — ص ${section.pages}\n\n**الشرح بالعربي:**\n${section.ar}\n\n**English explanation:**\n${section.en}\n\n**مثال محلول / Worked example:**\n${section.example}\n\n**خطأ شائع / Common mistake:**\n${section.pitfall}`;
  const questions = numbered.flatMap(section => section.mcqs.map((row, index) => {
    const [ar, en, options, correctAnswer, explanationAr, explanationEn] = row;
    // Balance answer positions without changing the authored scientific choices.
    const offset = ((section.number - 1) * section.mcqs.length + index) % options.length;
    const orderedOptions = options.map((_, optionIndex) => options[(optionIndex + offset) % options.length]);
    return {
      id: `wagdy-${fileId}-q-${section.number}-${index + 1}`, studyFileId: fileId, sourceFileId: fileId,
      topic: section.title, question: `${ar}\n${en}`, options: orderedOptions,
      correctAnswer: (correctAnswer - offset + options.length) % options.length,
      explanationAr, explanationEn, explanation: `${explanationAr}\n\n${explanationEn}\nالمصدر: ${fileName}، ص ${section.pages}.`,
      page: Number(String(section.pages).split('–')[0]), sourcePages: section.pages, sourceFile: fileName,
      tarekNote: 'راجعي التفسير، وبعده ارجعي للمحور المرتبط بالسؤال 🌸'
    };
  }));
  const essayQuestions = numbered.flatMap(section => section.essays.map((essay, index) => ({
    id: `wagdy-${fileId}-essay-${section.number}-${index + 1}`, studyFileId: fileId, sourceFileId: fileId,
    question_number: (section.number - 1) * section.essays.length + index + 1,
    topic: section.title, question_ar: essay.ar, question_en: essay.en, max_marks: 5,
    ideal_answer: {
      key_points: essay.points.map(point => `${point} (درجة واحدة)`),
      explanation: `العربي: ${essay.answerAr}\n\nEnglish: ${essay.answerEn}`,
      source_page: Number(String(section.pages).split('–')[0]), source_pages: section.pages, source_file: fileName
    }
  })));
  const flashcards = numbered.flatMap(section => section.cards.map(([front, back], index) => ({
    id: `wagdy-${fileId}-card-${section.number}-${index + 1}`, studyFileId: fileId, sourceFileId: fileId,
    front, back, hint: `${section.title} — ص ${section.pages}`, sourcePages: section.pages, sourceFile: fileName
  })));
  return {
    title, pageCount, sections: numbered, studyPlan, sourceNote, questions, essayQuestions, flashcards,
    summary: `## ${title}\n\n**خطة المذاكرة المقترحة:**\n${planText}\n\n${numbered.map(sectionText).join('\n\n---\n\n')}`
  };
}
