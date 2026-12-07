// Authored against the linked course files. Checks are written individually;
// the builder only supplies stable IDs, source links and exam/card formats.
export const check = (ar, en, answer, distractors, whyAr, whyEn) =>
  [ar, en, [answer, ...distractors], 0, whyAr, whyEn];

export const alternatives = (values, correct, start = 0) => {
  const pool = [...new Set(values)].filter(value => value !== correct);
  return [0, 1, 2].map(i => pool[(start + i) % pool.length]);
};

export function buildPack({ fileId, fileName, title, pageCount, pageLabel = 'صفحة', focus, sections, pageNotes = [], references = [] }) {
  let questionNumber = 0;
  const numbered = sections.map((section, i) => ({ ...section, id: `complete-${fileId}-section-${i + 1}`, number: i + 1 }));
  const questions = numbered.flatMap(section => section.checks.map((row, i) => {
    const [ar, en, options, correct, whyAr, whyEn] = row;
    const explanationAr = whyAr || section.ar, explanationEn = whyEn || section.en;
    const offset = questionNumber++ % 4;
    return {
      id: `complete-${fileId}-q-${section.number}-${i + 1}`, studyFileId: fileId, sourceFileId: fileId,
      sectionId: section.id, objectiveId: `${section.id}-objective-${i + 1}`, topic: section.title,
      question: `${ar}\n${en}`, options: options.map((_, j) => options[(j + offset) % 4]),
      correctAnswer: (correct - offset + 4) % 4, explanationAr, explanationEn,
      explanation: `${explanationAr}\n\n${explanationEn}\n المصدر: ${fileName}، ${pageLabel} ${section.pages}.`,
      page: parseInt(section.pages, 10), sourcePages: section.pages, sourceFile: fileName,
      tarekNote: 'فسّري السبب وراجعي صفحة المصدر، خصوصًا الرسومات 🌸'
    };
  }));
  const essayQuestions = numbered.map((section, i) => ({
    id: `complete-${fileId}-essay-${i + 1}`, studyFileId: fileId, sourceFileId: fileId,
    sectionId: section.id, question_number: i + 1, topic: section.title,
    question_ar: section.essay.ar, question_en: section.essay.en, max_marks: 5,
    ideal_answer: {
      key_points: section.essay.points.map(point => `${point} (درجة واحدة)`),
      explanation: `العربي: ${section.ar}\n\n مثال: ${section.example}\n\nEnglish: ${section.en}\n\n تنبيه: ${section.pitfall}`,
      source_page: parseInt(section.pages, 10), source_pages: section.pages, source_file: fileName, source_label: pageLabel
    }
  }));
  const flashcards = questions.map(q => ({
    id: q.id.replace('-q-', '-card-'), studyFileId: fileId, sourceFileId: fileId,
    sectionId: q.sectionId, objectiveId: q.objectiveId, front: q.question,
    back: `${q.options[q.correctAnswer]}\n\n${q.explanationAr}\n${q.explanationEn}`,
    hint: `${q.topic} — ${pageLabel} ${q.sourcePages}`, sourcePages: q.sourcePages, sourceFile: fileName
  }));
  const sessions = [];
  for (let start = 0; start < numbered.length; start += 3) {
    const group = numbered.slice(start, start + 3);
    sessions.push({ title: group.map(s => s.title.split('|')[0].trim()).join(' • '), sections: group.map(s => s.number),
      task: `افتحي ${pageLabel} ${group[0].pages} إلى ${group.at(-1).pages} من الأصل. اقرئي شرح المحاور مع الرسومات والجداول، واكتبي المصطلحات والمعادلات، ثم أعيدي الأمثلة دون النظر للحل.`,
      recall: 'قدري تشرحي كل محور وتفسري إجابات أسئلته، وتقارني البدائل وتكتبي إجابة المقالي بنقاطها الخمس.' });
  }
  const studyPlan = { focus, sessions, checkpoints: [
    'راجعت كل المحاور وصفحات الرسومات والجداول في الملف الأصلي، وحددت أي نقطة محتاجة سؤال للدكتور.',
    'حليت أسئلة كل محور قبل كشف التفسير، وفصلت الأخطاء العلمية عن أخطاء الحساب أو قراءة الرسم.',
    'كتبت إجابات المقالي وراجعتها بالنموذج، وحددت موعدًا لإعادة الأسئلة التي أخطأت فيها.'
  ] };
  const sourceNote = `شرح وتدريبات أُعدت للموقع من ${fileName}. الإحالات بأرقام ${pageLabel} المصدر، والأسئلة الجديدة تدريبية وليست امتحانات رسمية. راجعي الأصل للرسومات والتفاصيل؛ التغطية الموضحة خريطة مراجعة وليست ضمانًا لشكل الامتحان.`;
  return {
    title, pageCount, pageLabel, sections: numbered, questions, essayQuestions, flashcards, studyPlan, sourceNote, references,
    coverage: { pageNotes, objectives: questions.map(q => ({ id: q.objectiveId, sectionId: q.sectionId, questionId: q.id, pages: q.sourcePages })) },
    summary: `## ${title}\n\n${focus}\n\n${numbered.map(s => `### ${s.number}. ${s.title} — ${pageLabel} ${s.pages}\n\n${s.ar}\n\n${s.en}\n\n**مثال:** ${s.example}\n\n**تنبيه:** ${s.pitfall}`).join('\n\n---\n\n')}`
  };
}

export function preserveStudy(previous, expanded) {
  if (!previous) return expanded;
  const combine = key => [...new Map([...(previous[key] || []), ...(expanded[key] || [])].map(entry => [entry.id, entry])).values()];
  return { ...previous, ...expanded,
    summary: `${expanded.summary}\n\n---\n\n### المراجعة السابقة المحفوظة\n\n${previous.summary || ''}`,
    retainedReview: { summary: previous.summary, sourceNote: previous.sourceNote },
    questions: combine('questions'), flashcards: combine('flashcards'), essayQuestions: combine('essayQuestions')
  };
}
