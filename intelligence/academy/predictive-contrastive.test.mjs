import test from 'node:test';
import assert from 'node:assert/strict';
import {buildAcademyPilot} from './dataset.mjs';
import {dailyDesVectors,makeTemporalPairs,fitTemporalPredictor,scoreTemporalPredictor,
  fitContrastiveRoleMetric,scoreContrastiveRoleMetric,roleFeatures,runDevelopmentResearch} from './predictive-contrastive.mjs';

test('DES features use only events before each daily boundary; dispatch completions are not saleable output',()=>{
 const events=[{timeMin:0,kind:'ORDER_RELEASE',quantity:5},
  {timeMin:20,kind:'STAGE_COMPLETE',stage:'DISPATCH',items:['a','b']},
  {timeMin:30,kind:'MACHINE_FAILURE'},
  {timeMin:1440,kind:'STAGE_COMPLETE',stage:'DISPATCH',items:['c']},
  {timeMin:2880,kind:'ORDER_RELEASE',quantity:99}];
 const days=dailyDesVectors(events,2);
 assert.deepEqual(days,[[5,1,1,0,1,0],[0,1,1,0,0,0]]);
 assert.throws(()=>dailyDesVectors([...events,{timeMin:1,kind:'STAGE_COMPLETE'}],2),/EVENT_ORDER/);
 assert.throws(()=>dailyDesVectors([{timeMin:0,kind:'ORDER_RELEASE',quantity:-1}],2),/EVENT_QUANTITY/);
});
test('Temporal predictor fits training seeds only and rejects a seed reused for evaluation',()=>{
 const train=makeTemporalPairs([{scenario:'NOMINAL_300_CONSTRAINED',seed:912345}]);
 const evaluation=makeTemporalPairs([{scenario:'NOMINAL_300_CONSTRAINED',seed:101010}]);
 assert.equal(train.length,21);assert.equal(evaluation.length,21);
 const model=fitTemporalPredictor(train);
 assert.ok(model.weights.flat().some(x=>Math.abs(x)>1e-8));
 const score=scoreTemporalPredictor(model,evaluation);
 assert.equal(score.cases,21);
 assert.ok([score.mae,score.persistenceMae,score.meanMae,score.dispatchEventMae].every(Number.isFinite));
 assert.throws(()=>scoreTemporalPredictor(model,train),/SEED_OVERLAP/);
});
test('Contrastive training never reads expected outcomes, validation or test labels as model inputs',()=>{
 const rows=buildAcademyPilot(),train=rows.filter(x=>x.split==='train');
 const model=fitContrastiveRoleMetric(train);
 assert.equal(model.trainingRecords,880);
 assert.equal(model.roles.length,17);
 assert.ok(model.updates>0);
 assert.ok(model.weights.some(x=>Math.abs(x-1)>1e-8));
 assert.deepEqual(roleFeatures({...train[0],expected:{secret:'answer'},role:'unrelated'}),roleFeatures(train[0]));
 assert.throws(()=>fitContrastiveRoleMetric(rows),/TRAIN_ONLY/);
 const score=scoreContrastiveRoleMetric(model,rows.filter(x=>x.split==='test'));
 assert.equal(score.cases,210);
 assert.ok(score.accuracy>=0&&score.accuracy<=1);
 assert.ok(score.baselineAccuracy>=0&&score.baselineAccuracy<=1);
 assert.throws(()=>scoreContrastiveRoleMetric(model,train),/EVALUATION_ONLY/);
});
test('Research report uses disjoint simulation seeds and public development splits, never authorizes actions',()=>{
 const report=runDevelopmentResearch();
 assert.equal(report.status,'DEVELOPMENT_ONLY');
 assert.equal(report.independentHoldoutVerified,false);
 assert.equal(report.productionLearningCertified,false);
 assert.equal(report.executionAuthorized,false);
 assert.equal(report.physicalOtAuthorized,false);
 assert.equal(report.modelInvocation,false);
 assert.equal(report.temporal.trainCases,168);
 assert.equal(report.temporal.evaluation.cases,84);
 assert.equal(report.contrastive.validation.cases,110);
 assert.equal(report.contrastive.test.cases,210);
 assert.ok(report.temporal.trainSeeds.every(s=>!report.temporal.evaluationSeeds.includes(s)));
 assert.ok(Number.isFinite(report.temporal.evaluation.mae));
 console.log('VAOS_PREDICTIVE_CONTRASTIVE_DEVELOPMENT '+JSON.stringify(report));
});
