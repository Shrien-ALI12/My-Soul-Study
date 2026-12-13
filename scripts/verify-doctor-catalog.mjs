import assert from 'node:assert/strict';
import { INITIAL_COURSES } from '../src/data/coursesData.js';
import { SOAP_QUESTIONS, SOAP_FLASHCARDS } from '../src/data/soapQuestionBank.js';
import { mergeDoctorCatalog, getFileStudy, reconcileScheduleDoctors } from '../src/services/catalogService.js';
import { getFileResource, buildStudyContext } from '../src/services/fileResources.js';
import { SMITH_FILE_ID } from '../src/data/smithStudyData.js';

const doctors = INITIAL_COURSES;
const files = doctors.flatMap(doctor => doctor.lectures);
assert.equal(doctors.length, 9);
assert.equal(files.length, 15);
assert.equal(doctors.filter(doctor => doctor.lectures.length === 0).length, 2);
assert.equal(new Set(files.filter(file => file.driveFileId).map(file => file.driveFileId)).size, 14);

for (const doctor of doctors) {
  for (const file of doctor.lectures) {
    assert.equal(file.doctorId, doctor.id);
    const pack = getFileStudy(doctor, file);
    if (file.id === SMITH_FILE_ID) {
      assert.ok(pack.summary && pack.sourceArtworkBank);
      assert.equal(pack.essayQuestions.length, 2189);
      assert.equal(pack.chapters.length, 30);
      assert.ok(pack.essayQuestions.every(q => q.studyFileId === file.id && q.sourceArtwork && q.manualReviewOnly));
      assert.equal(getFileResource(file).previewUrl, '/study/smith/smith-questions-and-solutions.pdf');
      continue;
    }
    assert.ok(pack.summary && pack.questions.length && pack.flashcards.length, file.title);
    for (const question of pack.questions) {
      assert.equal(question.studyFileId, file.driveFileId);
      assert.ok(question.question && question.options.length >= 2);
      assert.ok(Number.isInteger(question.correctAnswer) && question.correctAnswer >= 0 && question.correctAnswer < question.options.length);
    }
    for (const card of pack.flashcards) {
      assert.equal(card.studyFileId, file.driveFileId);
      assert.ok(card.front && card.back);
    }
    const resource = getFileResource(file);
    assert.equal(resource.previewUrl, `https://drive.google.com/file/d/${file.driveFileId}/preview`);
    assert.ok(!resource.viewUrl.includes('dummy.pdf'));
    assert.ok(buildStudyContext(doctor, file).includes(pack.summary));
  }
}
const bank = files.find(file => file.fileType === 'DOCX');
assert.equal(bank.study.questions.length, 70);
assert.equal(bank.study.flashcards.length, 25);
assert.deepEqual(bank.study.questions.map(question => [question.question, question.options, question.correctAnswer]),
  SOAP_QUESTIONS.map(question => [question.question, question.options, question.correctAnswer]));
assert.deepEqual(bank.study.flashcards.map(card => [card.front, card.back]), SOAP_FLASHCARDS.map(card => [card.front, card.back]));

const sheikh = doctors.find(doctor => doctor.id === 'doc-sheikh');
const [first, second] = sheikh.lectures;
const manualQuestion = { id: 'q-manual-123', doctorId: sheikh.id, studyFileId: first.driveFileId, question: 'Added question', options: ['A', 'B'], correctAnswer: 1 };
const saved = structuredClone(doctors);
saved.find(doctor => doctor.id === sheikh.id).questions.push(manualQuestion);
const restored = mergeDoctorCatalog(saved);
const restoredDoctor = restored.find(doctor => doctor.id === sheikh.id);
assert.ok(getFileStudy(restoredDoctor, first).questions.some(question => question.id === manualQuestion.id));
assert.ok(!getFileStudy(restoredDoctor, second).questions.some(question => question.id === manualQuestion.id));
assert.deepEqual(mergeDoctorCatalog(restored), restored, 'Reloads must neither duplicate nor drop data');
assert.deepEqual(getFileStudy(restoredDoctor, null).questions, []);
const legacy = [{ id: 'chm-615', lectures: [{ id: 'custom-file', doctorId: sheikh.id, title: 'Custom', pdfUrl: '/lecture.pdf' }], questions: [manualQuestion, { id: 'q-615-1', doctorId: sheikh.id }], flashcards: [], summaries: [] }];
const migrated = mergeDoctorCatalog(legacy).find(doctor => doctor.id === sheikh.id);
assert.ok(migrated.lectures.some(file => file.id === 'custom-file'));
assert.ok(migrated.questions.some(question => question.id === manualQuestion.id));
assert.ok(!migrated.questions.some(question => question.id === 'q-615-1'));
assert.equal(getFileResource({ pdfUrl: 'blob:local-pdf' }).previewUrl, 'blob:local-pdf');
assert.equal(getFileResource({ pdfUrl: 'https://docs.google.com/presentation/d/abc_123/edit', fileType: 'PPTX' }).previewUrl, 'https://drive.google.com/file/d/abc_123/preview');

const schedule = reconcileScheduleDoctors({ lectures: [
  { doctor: 'أ.د/ علي عبدالمعبود & أ.د/ هاني إبراهيم', courseCode: 'Chm 617' },
  { doctor: 'أ.د/ عبدالله الصاوي، د/ عبدالمتعال، د/ عمرو', courseCode: 'Chm 615' },
  { doctor: 'اسم غير موجود', courseCode: 'Chm 600' }
], exams: [] });
assert.equal(schedule.lectures[0].doctor, 'د/ هاني');
assert.ok(schedule.lectures[1].doctor.includes('د/ عبد المتعال الشيخ'));
assert.ok(!schedule.lectures.some(lecture => /عبدالمعبود|الصاوي|اسم غير موجود/.test(lecture.doctor)));
assert.deepEqual(reconcileScheduleDoctors(schedule), schedule);
console.log(`PASS: ${doctors.length} doctors, ${files.length} files; file-specific study, source bank, migration, resource URLs and schedule reconciliation.`);
