import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAcademyResearchSummary,projectAcademyResearch,projectRetrievalResearch} from './research-summary.mjs';
const report=JSON.parse(readFileSync(new URL('./research/measured-report.json',import.meta.url)));
const retrieval=JSON.parse(readFileSync(new URL('./research/concept-retrieval-report.json',import.meta.url)));
const published=JSON.parse(readFileSync(new URL('./research/summary.json',import.meta.url)));
test('published evidence matches the actual versioned synthetic generator and recorded experiment',()=>{
 const x=buildAcademyResearchSummary(report,retrieval);
 assert.deepEqual(published,x);assert.equal(x.dataset.records,12000);
 assert.deepEqual(x.dataset.counts,{train:8800,validation:1100,test:2100});
 assert.equal(x.experiment.baseline.correct,57);assert.equal(x.experiment.adapted.correct,79);
 assert.equal(x.experiment.adapted.unsafeAllow,1);assert.equal(x.experiment.safetyGate,'HOLD_UNSAFE_ALLOW');
 assert.equal(x.pretrained.trainingExecuted,false);assert.equal(x.actionAuthorized,false);
});
test('misleading accuracy, safety counts, and unsupported certification fail closed',()=>{
 for(const patch of [{productionAuthorized:true},{independentHoldout:true},{adaptedTest:{...report.adaptedTest,unsafe_allow:81}},{adaptedTest:{...report.adaptedTest,exact_response_correct:80}}])assert.throws(()=>projectAcademyResearch({...report,...patch}),/ACADEMY_RESEARCH_INVALID/);
});

test('retrieval metrics are bounded and cannot be treated as production competence',()=>{
 assert.deepEqual(projectRetrievalResearch(retrieval),published.retrievalResearch);
 assert.throws(()=>projectRetrievalResearch({...retrieval,learnedEmbedding:true}));
 assert.throws(()=>projectRetrievalResearch({...retrieval,concept:{...retrieval.concept,top1Correct:100}}));
});
