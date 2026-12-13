import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { INITIAL_COURSES } from '../src/data/coursesData.js';
import { SMITH_FILE_ID, SMITH_STUDY } from '../src/data/smithStudyData.js';
import { catalogAdditions, getFileStudy, mergeDoctorCatalog } from '../src/services/catalogService.js';

const manifest=JSON.parse(readFileSync('public/study/smith/manifest.json','utf8'));
const provenance=JSON.parse(readFileSync('public/study/smith/provenance.json','utf8'));
const expected=[91,74,51,78,71,59,88,68,84,79,69,77,54,74,81,72,66,79,73,83,93,91,74,71,90,50,78,74,39,58];
assert.equal(manifest.questionCount,2189);assert.equal(provenance.count,2189);
assert.deepEqual(manifest.chapters.map(c=>c.count),expected);
assert.equal(new Set(manifest.questions.map(q=>q.key)).size,2189);
let images=0,multi=0,context=0;
for(const q of manifest.questions){
 assert.equal(q.key,`${q.chapter}.${q.number}`);
 assert.ok(q.pdfPage>=2);assert.ok(q.questionImages.length&&q.answerImages.length);
 assert.deepEqual(q.textbookPages,[...new Set(q.questionImages.map(i=>i.page))]);
 assert.deepEqual(q.solutionPages,[...new Set(q.answerImages.map(i=>i.page))]);
 for(const [kind,parts]of [['textbook',q.questionImages],['solutions',q.answerImages]])for(const im of parts){
  assert.ok(im.page>=1&&im.page<=manifest.sourcePages[kind]);assert.ok(im.width>10&&im.height>4);
  assert.ok(im.url.startsWith('/study/smith/')&&!im.url.includes('..'));
  assert.ok(existsSync(`public${im.url}`));assert.ok(statSync(`public${im.url}`).size>100);images++;
 }
 for(const im of q.contextImages||[]){assert.ok(existsSync(`public${im.url}`));context++;}
 for(const ref of q.relatedQuestions||[])assert.ok(manifest.questions.some(other=>other.key===ref.key));
 if(q.answerImages.length>1)multi++;
}
assert.ok(multi>10);assert.ok(context>10);
assert.equal(readFileSync(`public${manifest.pdfUrl}`).subarray(0,5).toString(),'%PDF-');
assert.ok(readFileSync('output/pdf/smith-questions-and-solutions.pdf').equals(readFileSync(`public${manifest.pdfUrl}`)));
const doctor=INITIAL_COURSES.find(d=>d.id==='doc-hussein');
const bank=doctor.lectures.find(f=>f.id===SMITH_FILE_ID);
assert.equal(getFileStudy(doctor,bank).essayQuestions.length,2189);
assert.equal(getFileStudy(doctor,doctor.lectures[0]).essayQuestions.length,25);
assert.equal(getFileStudy(doctor,doctor.lectures[1]).essayQuestions.length,23);
assert.ok(SMITH_STUDY.essayQuestions.every(q=>q.manualReviewOnly&&q.ideal_answer.key_points.length===0));
const old=structuredClone(INITIAL_COURSES);old.find(d=>d.id===doctor.id).lectures=old.find(d=>d.id===doctor.id).lectures.filter(f=>f.id!==bank.id);
const merged=mergeDoctorCatalog(old);assert.equal(merged.find(d=>d.id===doctor.id).lectures.filter(f=>f.id===bank.id).length,1);
assert.deepEqual(mergeDoctorCatalog(merged),merged);
assert.equal(catalogAdditions(merged).flatMap(d=>d.lectures).length,0);
assert.equal(catalogAdditions(merged).flatMap(d=>d.questions).length,0);
console.log(`PASS: 2189 exact numbered pairs; 30 chapter totals; ${images} artwork parts; ${multi} multi-page answers; ${context} contextual pages; PDF, assets, related questions, legacy catalog upgrade and file isolation.`);
