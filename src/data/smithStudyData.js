import manifest from '../../public/study/smith/manifest.json' with { type: 'json' };

export const SMITH_FILE_ID = 'smith-organic-3e-2011';
export const SMITH_PDF_URL = manifest.pdfUrl;
export const SMITH_CHAPTERS = manifest.chapters;
export const SMITH_STUDY = {
  title: 'Organic Chemistry — Smith 3rd Edition: الأسئلة والحلول',
  sourceArtworkBank: true,
  chapters: SMITH_CHAPTERS,
  summary: `${manifest.questionCount} سؤالًا أصليًا موزعة على 30 فصلًا من الطبعة الثالثة (2011). كل سؤال مرتبط بحله برقم الفصل والسؤال، مع الرسومات والشحنات والأسهم كما تظهر في المصدر. اختاري الفصل من قاعة المقالي، حلي أولًا ثم اكشفي إجابة دليل الحلول.`,
  sourceNote: 'المرجع: Janice G. Smith، وليس تأليف د/ محمد حسين. أُضيف إلى مجموعة الدكتور حسب تصنيف ملفات المقرر. النص والرسومات بالإنجليزية كما في الأصل؛ لا توجد ترجمة أو درجات مستحدثة. الأمثلة المحلولة داخل الشرح ليست ضمن عدد التمارين المرقمة.',
  questions: [],
  flashcards: [],
  essayQuestions: manifest.questions.map(q => ({
    id: q.id,
    studyFileId: SMITH_FILE_ID,
    sourceFileId: SMITH_FILE_ID,
    question_number: q.key,
    sourceQuestionNumber: q.key,
    chapter: q.chapter,
    topic: `${q.chapter}. ${SMITH_CHAPTERS[q.chapter - 1].title}`,
    question_ar: `السؤال الأصلي ${q.key} — الفصل ${q.chapter}`,
    question_en: '',
    manualReviewOnly: true,
    sourceArtwork: {
      questionImages: q.questionImages,
      answerImages: q.answerImages,
      contextImages: q.contextImages || [],
      relatedQuestions: q.relatedQuestions || [],
      textbookPages: q.textbookPages,
      solutionPages: q.solutionPages,
      pairedUrl: `${SMITH_PDF_URL}#page=${q.pdfPage}`,
    },
    ideal_answer: {
      source_file: 'Janice G. Smith — Organic Chemistry, 3rd Edition (2011) + Study Guide / Solutions Manual',
      source_locator: `Problem ${q.key} | Textbook PDF p. ${q.textbookPages.join(', ')} | Solutions PDF p. ${q.solutionPages.join(', ')}`,
      key_points: [],
      explanation: '',
    },
  })),
};

export const SMITH_LECTURE = {
  id: SMITH_FILE_ID,
  doctorId: 'doc-hussein',
  source: 'bundled-pdf',
  title: `Smith — ${manifest.questionCount} سؤال بإجاباتها الأصلية — 30 فصلًا`,
  fileName: 'smith-questions-and-solutions.pdf',
  mimeType: 'application/pdf',
  fileType: 'PDF',
  kind: 'question-bank',
  url: SMITH_PDF_URL,
  date: '2026-12-14',
  study: SMITH_STUDY,
};
