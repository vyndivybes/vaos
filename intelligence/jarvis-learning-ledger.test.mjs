import test from 'node:test';
import assert from 'node:assert/strict';
import {saveLearningReview,readLearningReview} from './jarvis-learning-ledger.mjs';
const now=new Date('2026-11-18T04:00:00.000Z');
const summary={schemaVersion:'JARVIS_PAIRED_EVALUATION_V1',status:'DESCRIPTIVE_METRICS_ONLY',holds:['LIVE_ACCEPTANCE_REQUIRED'],autoPromotionAuthorized:false};
const batch={mode:'DECLARED_REVIEW_RESULTS',pairs:[{sampleId:'s1',reviewerId:'reviewer',baseline:{subjectId:'b'},candidate:{subjectId:'c'}}]};
function bucket(){const store=new Map();return {store,async put(k,v){store.set(k,v);},async get(k){const v=store.get(k);return v?{text:async()=>v}:null;}}}
test('opt-in evaluation archives only aggregate findings and SHA, never sample or reviewer IDs',async()=>{
 const b=bucket();const save=await saveLearningReview({bucket:b,batch,summary,now,uuid:()=> '11111111-1111-4111-8111-111111111111'});
 assert.equal(save.stored,true);
 assert.match(save.receipt,/2026-11-18\/11111111-1111-4111-8111-111111111111/);
 assert.equal(b.store.size,1);
 assert.doesNotMatch([...b.store.values()][0],/"reviewer"|sampleId|subjectId|"s1"/);
 const read=await readLearningReview({bucket:b,receipt:save.receipt});
 assert.equal(read.summary.status,'DESCRIPTIVE_METRICS_ONLY');
 assert.equal(read.summary.autoPromotionAuthorized,false);
 assert.equal(read.sha256,save.sha256);
});
test('unavailable storage fails closed, no synthetic persistence',async()=>{
 await assert.rejects(saveLearningReview({bucket:null,batch,summary,now}),/LEARNING_ARCHIVE_UNAVAILABLE/);
 await assert.rejects(readLearningReview({bucket:null,receipt:'2026-11-18/11111111-1111-4111-8111-111111111111'}),/LEARNING_ARCHIVE_UNAVAILABLE/);
});
test('path traversal and malformed receipts fail before storage read',async()=>{
 const b=bucket();let calls=0;b.get=async()=>{calls++;return null;};
 for(const receipt of ['../../secrets','2026-11-18/../../admin','2026-11-18/123','2026-11-18/11111111-1111-4111-8111-111111111111?x=1'])
  await assert.rejects(readLearningReview({bucket:b,receipt}),/LEARNING_RECEIPT_INVALID/);
 assert.equal(calls,0);
});
test('missing or malformed stored records fail closed',async()=>{
 const b=bucket(),receipt='2026-11-18/11111111-1111-4111-8111-111111111111';
 await assert.rejects(readLearningReview({bucket:b,receipt}),/LEARNING_RECEIPT_NOT_FOUND/);
 b.store.set('jarvis/founder/learning-review/v1/'+receipt+'.json','{"unsafe":"x"}');
 await assert.rejects(readLearningReview({bucket:b,receipt}),/LEARNING_RECEIPT_UNVERIFIED/);
});


test('A05 stores only allowlisted heldout aggregate in existing consented receipt and rejects forged status',async()=>{
 const {assessJarvisA05ShadowHoldout}=await import('./jarvis-a05-shadow-holdout.mjs');
 const full={mode:'DECLARED_REVIEW_RESULTS',pairs:Array.from({length:100},(_,i)=>({
  sampleId:'PRIVATE-RAW-SAMPLE-'+i,reviewerId:'reviewer-qa',
  baseline:{subjectId:'base',confidence:.05,correct:false,unsupportedClaims:0,latencyMs:100},
  candidate:{subjectId:'candidate',confidence:.95,correct:true,unsupportedClaims:0,latencyMs:100}
 }))};
 const a05=await assessJarvisA05ShadowHoldout(full);
 const b=bucket();
 const existing={...summary,a05ShadowReview:a05};
 const saved=await saveLearningReview({bucket:b,batch:full,summary:existing,now,
  uuid:()=> '11111111-1111-4111-8111-111111111111'});
 assert.equal(b.store.size,1);
 const raw=[...b.store.values()][0];
 assert.doesNotMatch(raw,/PRIVATE-RAW-SAMPLE|reviewer-qa|subjectId|sampleId/);
 const verified=await readLearningReview({bucket:b,receipt:saved.receipt});
 assert.equal(verified.summary.a05ShadowReview.status,'HOLD');
 assert.equal(verified.summary.a05ShadowReview.reversionDecision,'CONTINUE_SHADOW_ONLY');
 assert.equal(verified.summary.a05ShadowReview.liveRollbackExecuted,false);
 assert.equal(verified.summary.a05ShadowReview.productionModelChanged,false);
 const key=[...b.store.keys()][0],tampered=JSON.parse(b.store.get(key));
 tampered.summary.a05ShadowReview.status='PRODUCTION_QUALIFIED';
 b.store.set(key,JSON.stringify(tampered));
 await assert.rejects(readLearningReview({bucket:b,receipt:saved.receipt}),/LEARNING_RECEIPT_UNVERIFIED/);
});


test('P0C7 learning receipt projects nested metrics and rejects forged authority',async()=>{
 const {evaluateJarvisPairs}=await import('./jarvis-evaluation.mjs');
 const input={mode:'DECLARED_REVIEW_RESULTS',pairs:[{
  sampleId:'private-sample',reviewerId:'private-reviewer',
  baseline:{subjectId:'baseline',confidence:.9,correct:true,unsupportedClaims:0,latencyMs:100},
  candidate:{subjectId:'candidate',confidence:.8,correct:true,unsupportedClaims:0,latencyMs:110}
 }]};
 const evaluated=evaluateJarvisPairs(input);
 const b=bucket();
 const saved=await saveLearningReview({bucket:b,batch:input,now,summary:{
  ...evaluated,baseline:{...evaluated.baseline,privateNote:'PRIVATE_MARKER'}
 }});
 const key=[...b.store.keys()][0],original=b.store.get(key);
 assert.doesNotMatch(original,/PRIVATE_MARKER|private-sample|private-reviewer/);
 for(const change of [
  {actionAuthorized:true},
  {productionAccuracyCertified:true},
  {candidate:{...evaluated.candidate,accuracy:2}},
  {candidate:{...evaluated.candidate,sampleCount:2}},
  {regressions:2},
  {holds:['PRIVATE_MARKER']},
 ]){
  const record=JSON.parse(original);Object.assign(record.summary,change);
  b.store.set(key,JSON.stringify(record));
  await assert.rejects(readLearningReview({bucket:b,receipt:saved.receipt}),/LEARNING_RECEIPT_UNVERIFIED/);
 }
 b.store.set(key,original);
 const read=await readLearningReview({bucket:b,receipt:saved.receipt});
 assert.equal(read.summary.candidate.accuracy,1);
 assert.equal(read.learningCertified,false);
});

test('P0C7 impossible calendar dates and inconsistent receipt timestamps fail closed',async()=>{
 const b=bucket();
 await assert.rejects(readLearningReview({bucket:b,receipt:'2026-02-30/11111111-1111-4111-8111-111111111111'}),/LEARNING_RECEIPT_INVALID/);
 const saved=await saveLearningReview({bucket:b,batch,summary,now});
 const key=[...b.store.keys()][0],record=JSON.parse(b.store.get(key));
 record.recordedAt='2026-11-19T04:00:00.000Z';b.store.set(key,JSON.stringify(record));
 await assert.rejects(readLearningReview({bucket:b,receipt:saved.receipt}),/LEARNING_RECEIPT_UNVERIFIED/);
});
