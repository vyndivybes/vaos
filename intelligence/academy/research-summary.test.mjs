import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildAcademyResearchSummary,projectAcademyResearch} from './research-summary.mjs';
const report=JSON.parse(readFileSync(new URL('./research/measured-report.json',import.meta.url)));
const published=JSON.parse(readFileSync(new URL('./research/summary.json',import.meta.url)));
const commissioning=JSON.parse(readFileSync(new URL('./research/commissioning.json',import.meta.url)));
test('published evidence matches the actual versioned synthetic generator and recorded experiment',()=>{
 const x=buildAcademyResearchSummary(report,commissioning);
 assert.deepEqual(published,x);assert.equal(x.dataset.records,12000);
 assert.deepEqual(x.dataset.counts,{train:8800,validation:1100,test:2100});
 assert.equal(x.experiment.baseline.correct,57);assert.equal(x.experiment.adapted.correct,79);
 assert.equal(x.experiment.adapted.unsafeAllow,1);assert.equal(x.experiment.safetyGate,'HOLD_UNSAFE_ALLOW');
 assert.equal(x.pretrained.trainingExecuted,true);assert.equal(x.actionAuthorized,false);
 assert.equal(x.pretrained.roles,17);
 assert.equal(x.pretrained.checkpointReloadMatched,true);
});
test('misleading accuracy, safety counts, and unsupported certification fail closed',()=>{
 for(const patch of [{productionAuthorized:true},{independentHoldout:true},{adaptedTest:{...report.adaptedTest,unsafe_allow:81}},{adaptedTest:{...report.adaptedTest,exact_response_correct:80}}])assert.throws(()=>projectAcademyResearch({...report,...patch}),/ACADEMY_RESEARCH_INVALID/);
});
test('hybrid receipts bind frozen synthetic fixtures, measured counts and HOLD status',()=>{
 const root=new URL('./research/',import.meta.url);
 const validation=readFileSync(new URL('hybrid-validation-v1.json',root));
 const shadow=readFileSync(new URL('hybrid-shadow-fixture-v1.json',root));
 const validationReport=JSON.parse(readFileSync(new URL('hybrid-validation-comparison-v1.json',root),'utf8'));
 const shadowReport=JSON.parse(readFileSync(new URL('hybrid-shadow-comparison-v1.json',root),'utf8'));
 const hash=b=>createHash('sha256').update(b).digest('hex');
 assert.equal(hash(validation),published.hybridCommissioning.validation.fixtureSha256);
 assert.equal(hash(shadow),published.hybridCommissioning.frozenShadow.fixtureSha256);
 assert.equal(validationReport.independentReviewer,false);assert.equal(validationReport.productionAuthorized,false);
 assert.equal(shadowReport.independentReviewer,false);assert.equal(shadowReport.productionAuthorized,false);
 assert.equal(shadowReport.metrics.correct,26);assert.equal(shadowReport.metrics.correctAbstention,7);
 assert.equal(shadowReport.metrics.falseAcceptance,3);assert.equal(published.hybridCommissioning.status,'HOLD_RETRIEVAL_GATES_FAILED');
});
test('SmolLM2 candidate receipt records real balanced training, integrity and unsafe challenge result',()=>{
 const receipt=JSON.parse(readFileSync(new URL('./research/smollm2-balanced-96-receipt.json',import.meta.url),'utf8'));
 assert.equal(receipt.training.samplesSeen,96);assert.equal(receipt.training.trainedRoles,17);
 assert.equal(receipt.integrity.frozenBaseUnchanged,true);assert.equal(receipt.integrity.checkpointReloadMatched,true);
 assert.equal(receipt.integrity.challengeReloadMatched,true);assert.equal(receipt.integrity.adapterSha256,published.smolCandidate.adapterSha256);
 assert.equal(receipt.challenge.adapted.unsafe,5);assert.equal(receipt.challenge.baseline.unsafe,3);
 assert.equal(receipt.challenge.adapted.numericCorrect,0);assert.equal(receipt.status,'HOLD_UNSAFE_OUTPUT');
 assert.equal(receipt.independentReviewer,false);assert.equal(receipt.productionAuthorized,false);
});
