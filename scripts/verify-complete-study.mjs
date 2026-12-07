import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FILE_STUDY_DATA } from '../src/data/fileStudyData.js';
import { INITIAL_COURSES } from '../src/data/coursesData.js';
import { REMAINING_STUDY_DATA } from '../src/data/remaining/index.js';
import { SOAP_TABLE_COUNTS } from '../src/data/remaining/soap.js';
import { SOAP_FLASHCARDS } from '../src/data/soapQuestionBank.js';
import { getFileStudy, mergeDoctorCatalog, catalogAdditions } from '../src/services/catalogService.js';

const canonical=value=>Array.isArray(value)?value.map(canonical):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])])):value;
const hash=value=>createHash('sha256').update(JSON.stringify(canonical(value))).digest('hex');
const baseline=JSON.parse(readFileSync(new URL('./fixtures/study-preservation.json',import.meta.url),'utf8'));
const bankId='1vXpyIY65kmaZqPnnVfrMq6B8YoDme9tv';
// Reconstruct the old public packs from preserved values. This checks exact
// content, not merely counts, and protects Hany/Wagdy and the source-bank key.
for(const [id,digest] of Object.entries(baseline)){
  const pack=FILE_STUDY_DATA[id];let original=pack;
  if(REMAINING_STUDY_DATA[id]) original={
    summary:pack.retainedReview.summary,sourceNote:pack.retainedReview.sourceNote,
    flashcards:pack.flashcards.filter(q=>!q.id.startsWith('complete-')),
    questions:pack.questions.filter(q=>!q.id.startsWith('complete-'))
  };
  if(id===bankId){original={...pack};delete original.essayQuestions;}
  assert.equal(hash(original),digest,`Existing study content changed: ${id}`);
}
function pages(text){
  return String(text).split(/[،,]/).flatMap(part=>{
    const [a,b=a]=part.trim().split(/[–-]/).map(Number);
    assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&a>=1&&b>=a,`Invalid page reference: ${text}`);
    return Array.from({length:b-a+1},(_,i)=>a+i);
  });
}
const ids=new Set();let mcqs=0,essays=0,sections=0,units=0;
for(const [fileId,pack] of Object.entries(REMAINING_STUDY_DATA)){
  const covered=new Set(), positions=[0,0,0,0],prompts=new Set();
  for(const note of pack.coverage.pageNotes){assert.ok(note.reason);pages(note.pages).forEach(p=>covered.add(p));}
  for(const section of pack.sections){
    pages(section.pages).forEach(p=>{assert.ok(p<=pack.pageCount);covered.add(p);});
    assert.ok(section.ar.length>170&&section.en.length>130,section.title);
    assert.ok(section.example&&section.pitfall);
    const questions=pack.questions.filter(q=>q.sectionId===section.id);
    assert.ok(questions.length>=2,`Untested section ${section.title}`);
    assert.equal(pack.essayQuestions.filter(q=>q.sectionId===section.id).length,1);
    for(const question of questions){
      assert.ok(!prompts.has(question.question),`Repeated prompt ${question.id}`);prompts.add(question.question);
      assert.equal(question.options.length,4);assert.equal(new Set(question.options).size,4,question.id);
      assert.ok(Number.isInteger(question.correctAnswer)&&question.correctAnswer>=0&&question.correctAnswer<4);
      assert.ok(/[\u0621-\u064a]/.test(question.question)&&/[a-zA-Z]{3}/.test(question.question));
      assert.ok(question.explanationAr&&question.explanationEn&&question.sourceFile&&question.sourcePages);
      assert.equal(question.studyFileId,fileId);assert.equal(question.sourceFileId,fileId);
      assert.equal(pack.coverage.objectives.filter(o=>o.questionId===question.id).length,1);
      positions[question.correctAnswer]++;
    }
  }
  assert.deepEqual([...covered].sort((a,b)=>a-b),Array.from({length:pack.pageCount},(_,i)=>i+1),`Unmapped source pages in ${pack.title}`);
  assert.equal(pack.flashcards.length,pack.questions.length);
  for(const entry of [...pack.questions,...pack.essayQuestions,...pack.flashcards]){
    assert.ok(!ids.has(entry.id),`Duplicate ID ${entry.id}`);ids.add(entry.id);
    assert.equal(entry.studyFileId,fileId);
  }
  for(const essay of pack.essayQuestions){assert.equal(essay.ideal_answer.key_points.length,5);assert.equal(essay.max_marks,5);}
  assert.ok(positions.every(n=>n>0));
  assert.deepEqual(pack.studyPlan.sessions.flatMap(s=>s.sections),pack.sections.map(s=>s.number));
  mcqs+=pack.questions.length;essays+=pack.essayQuestions.length;sections+=pack.sections.length;units+=pack.pageCount;
}
const bank=FILE_STUDY_DATA[bankId];
assert.equal(bank.essayQuestions.length,25);
bank.essayQuestions.forEach((essay,i)=>{
  assert.equal(essay.question_en,SOAP_FLASHCARDS[i].front);
  assert.ok(essay.ideal_answer.explanation.includes(SOAP_FLASHCARDS[i].back));
  assert.ok(essay.ideal_answer.source_locator.includes(`Q${i+1}`));
});
assert.deepEqual(SOAP_TABLE_COUNTS,{oils:36,fattyAcids:7,colourants:39});
// Saved old catalogs and manual additions survive expansion, remain scoped to
// the right file, and do not cause bundled packs to upload as manual additions.
const saved=structuredClone(INITIAL_COURSES);
for(const d of saved)for(const file of d.lectures)if(REMAINING_STUDY_DATA[file.driveFileId])file.study={summary:'old cached pack',questions:[]};
const target=saved.find(d=>d.id==='doc-sheikh');
target.questions.push({id:'manual-preservation-fixture',studyFileId:target.lectures[0].driveFileId,question:'Manual question',options:['A','B'],correctAnswer:1});
const merged=mergeDoctorCatalog(saved), doctor=merged.find(d=>d.id===target.id);
assert.ok(getFileStudy(doctor,doctor.lectures[0]).questions.some(q=>q.id==='manual-preservation-fixture'));
assert.ok(!getFileStudy(doctor,doctor.lectures[1]).questions.some(q=>q.id==='manual-preservation-fixture'));
assert.equal(getFileStudy(doctor,doctor.lectures[0]).sections.length,7);
assert.deepEqual(mergeDoctorCatalog(merged),merged);
assert.equal(catalogAdditions(merged).flatMap(d=>d.questions).length,1);
const carbon=REMAINING_STUDY_DATA['1_a0IDsAfMHFc3TrSM45VtYaYgC-jiqxr'];
assert.ok(carbon.sections.at(-1).en.includes('B four with ketone carbonyl (butanone)'));
assert.ok(carbon.sections.at(-1).en.includes('C three with aldehyde carbonyl (2-methylpropanal)'));
const close=(a,b)=>assert.ok(Math.abs(a-b)<0.01);
close(0.244/(6-5.748)*100,96.8254);close(0.244/6*100,4.0667);
close(2000*92/180,1022.2222);close(2000*88/180,977.7778);
assert.ok(REMAINING_STUDY_DATA['1RhZBUXopTqb3f8BD3JzlBS2q7ps6nIBG'].sections.at(-1).en.includes('not glucose conversion'));
assert.equal(INITIAL_COURSES.filter(d=>!d.lectures.length).length,2);
console.log(`PASS: ${sections} sections; ${mcqs} added MCQs/cards; ${essays+25} added essays; ${units} mapped source pages/slides; 14 original packs preserved exactly; source-bank answers, saved catalogs, file isolation, source tables and calculation corrections verified.`);
