import assert from 'node:assert/strict';
import { INITIAL_COURSES } from '../src/data/coursesData.js';
import { WAGDY_STUDY_DATA } from '../src/data/wagdy/index.js';
import { getFileStudy, mergeDoctorCatalog } from '../src/services/catalogService.js';
import { buildStudyContext } from '../src/services/fileResources.js';

const doctor = INITIAL_COURSES.find(item => item.id === 'doc-fandij');
assert.equal(doctor.lectures.length, 5);
const ids = new Set();
const ar = /[\u0621-\u064a]/;
const en = /[a-zA-Z]{3}/;
for (const file of doctor.lectures) {
  const pack = getFileStudy(doctor, file);
  assert.equal(file.study, WAGDY_STUDY_DATA[file.driveFileId]);
  assert.equal(pack.sections.length, 10);
  assert.equal(pack.questions.length, 50);
  assert.equal(pack.essayQuestions.length, 20);
  assert.equal(pack.flashcards.length, 20);
  assert.deepEqual(pack.studyPlan.sessions.flatMap(session => session.sections), pack.sections.map(section => section.number), 'The plan must cover every section once, in order');
  assert.equal(pack.studyPlan.checkpoints.length, 3);
  assert.ok(pack.studyPlan.sessions.every(session => session.task && session.recall));
  assert.ok(buildStudyContext(doctor, file).includes(pack.studyPlan.focus));
  assert.ok(pack.sourceNote.includes('ليست امتحانات رسمية'));
  assert.ok(buildStudyContext(doctor, file).includes(pack.sections.at(-1).en));
  const prompts = new Set();
  const answerPositions = [0, 0, 0, 0];
  for (const section of pack.sections) {
    const pages = section.pages.split('–').map(Number);
    assert.ok(pages.every(page => page > 0 && page <= pack.pageCount));
    assert.ok(ar.test(section.ar) && section.ar.length > 190);
    assert.ok(en.test(section.en) && section.en.length > 170);
    assert.ok(section.example && section.pitfall);
  }
  for (const entry of [...pack.questions, ...pack.flashcards, ...pack.essayQuestions]) {
    assert.ok(!ids.has(entry.id), `Duplicate ID: ${entry.id}`); ids.add(entry.id);
    assert.equal(entry.studyFileId, file.driveFileId);
    assert.equal(entry.sourceFileId, file.driveFileId);
  }
  for (const q of pack.questions) {
    assert.ok(ar.test(q.question) && en.test(q.question));
    assert.ok(!prompts.has(q.question), `Duplicate prompt: ${q.question}`); prompts.add(q.question);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.correctAnswer >= 0 && q.correctAnswer < 4);
    assert.ok(ar.test(q.explanationAr) && en.test(q.explanationEn));
    assert.ok(q.sourcePages && q.sourceFile);
    answerPositions[q.correctAnswer]++;
  }
  assert.ok(answerPositions.every(count => count >= 5), `Unbalanced answers: ${answerPositions}`);
  for (const q of pack.essayQuestions) {
    assert.ok(ar.test(q.question_ar) && en.test(q.question_en));
    assert.equal(q.max_marks, 5);
    assert.equal(q.ideal_answer.key_points.length, 5);
    assert.ok(q.ideal_answer.explanation.includes('English:'));
    assert.ok(q.ideal_answer.explanation.includes('العربي:'));
    assert.ok(q.ideal_answer.source_file && q.ideal_answer.source_pages);
  }
}

// Existing installations may contain the old small packs. The current canonical
// file study must win, without mixing another lecture's questions into its exam.
const saved = structuredClone(INITIAL_COURSES);
const old = saved.find(item => item.id === doctor.id);
old.lectures.forEach(file => { file.study = { summary: 'old', questions: [] }; });
old.questions.push({ id: `study-${old.lectures[0].driveFileId}-question-1`, studyFileId: old.lectures[0].driveFileId, question: 'Old shipped question', options: ['A','B'], correctAnswer: 0 });
old.flashcards.push({ id: `study-${old.lectures[0].driveFileId}-card-1`, studyFileId: old.lectures[0].driveFileId, front: 'Old card', back: 'Old answer' });
const custom = { id: 'manual-wagdy-question', studyFileId: old.lectures[1].driveFileId, question: 'Manual question', options: ['A','B'], correctAnswer: 1 };
old.questions.push(custom);
const merged = mergeDoctorCatalog(saved).find(item => item.id === doctor.id);
for (const file of merged.lectures) {
  const pack = getFileStudy(merged, file);
  assert.equal(pack.questions.length, file.driveFileId === custom.studyFileId ? 51 : 50);
  assert.equal(pack.flashcards.length, 20);
  assert.equal(pack.essayQuestions.length, 20);
  assert.ok(pack.questions.every(q => q.studyFileId === file.driveFileId));
}
assert.ok(getFileStudy(merged, merged.lectures[1]).questions.some(q => q.id === custom.id));
assert.deepEqual(mergeDoctorCatalog(mergeDoctorCatalog(saved)), mergeDoctorCatalog(saved));
const close = (actual, expected, tolerance = 0.01) => assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);
close(1.5 * 740 * 1.2502 * 100 / ((1 + 0.003663 * 20) * 760 * 1000 * 0.05), 3.40);
close(100 * 9.8 * 0.5603 / 50, 10.98);
close(3.9 * 1.773 * 100 / 50, 13.83);
close(50 * 0.1374 * 100 / 30, 22.9);
close(5 * 0.32 * 100 / 30, 5.33);
close(2.9 * 0.5 * 17.01 * 100 / (1000 * 0.15), 16.44);
close(3.4 * 0.5 * 17.01 * 100 / (1000 * 0.15), 19.28);
close(19.3 * 0.2 * 62.07 * 100 / (2000 * 0.12), 99.83);
const hany = INITIAL_COURSES.find(item => item.nameAr.includes('هاني'));
assert.equal(hany.lectures[0].study.questions.length, 100);
assert.equal(hany.lectures[0].study.essayQuestions.length, 30);
console.log('PASS: 5 source-linked Wagdy packs, 50 bilingual sections, 250 MCQs, 100 essays, 100 cards, balanced answer positions, saved-catalog refresh, formula examples and Hany regression.');
