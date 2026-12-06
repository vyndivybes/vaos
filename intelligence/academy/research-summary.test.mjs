import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
