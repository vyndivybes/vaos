import {projectJarvisA05ShadowReceipt} from './jarvis-a05-shadow-holdout.mjs';
/** Founder-consented, append-only-by-API aggregate evaluation receipts.
 * The system retains no raw prompt, answer, reviewer identity, or sample ID.
 * A record is NOT proof of independent review, self-learning or model improvement.
 */
const PREFIX='jarvis/founder/learning-review/v1/';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RECEIPT=/^\d{4}-\d{2}-\d{2}\/([0-9a-f-]{36})$/i;
const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const HOLD_CODES=new Set([
 'REVIEWER_PROVENANCE_UNVERIFIED','LIVE_ACCEPTANCE_REQUIRED','VOICE_ACCEPTANCE_REQUIRED',
 'SOURCE_VERSION_AND_RECOVERY_ACCEPTANCE_REQUIRED','SYNTHETIC_RESULTS_NOT_PRODUCTION_EVIDENCE',
 'EVALUATION_SAMPLE_INSUFFICIENT','ACCURACY_BELOW_REVIEW_THRESHOLD','UNSUPPORTED_CLAIMS_OBSERVED',
 'PAIRED_REGRESSION_OBSERVED','LATENCY_ABOVE_REVIEW_THRESHOLD',
 'INDEPENDENT_REVIEW_REQUIRED','SELF_REPORTED_SHADOW_METRICS_ONLY','CALIBRATION_ABOVE_REVIEW_THRESHOLD'
]);
const FALSE_FLAGS=['reviewerIndependenceVerified','productionAccuracyCertified','confidenceCalibrationCertified',
 'operationalOutcomesVerified','productionForecastCertified','autoPromotionAuthorized','actionAuthorized','sourceRecordsExported'];
const invalid=()=>{throw Error('LEARNING_RECEIPT_UNVERIFIED')};
const count=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
const range=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
function metric(v){
 if(!object(v)||!count(v.sampleCount,1000))invalid();
 const n=v.sampleCount;
 for(const [key,max] of [['accuracy',1],['brierScore',1],['expectedCalibrationError',1],['latencyP95Ms',300000]]){
  if(n? !range(v[key],max):v[key]!==null)invalid();
 }
 if(!count(v.unsupportedClaims,n*100)||!count(v.overconfidentErrors,n))invalid();
 return Object.freeze(Object.fromEntries(['sampleCount','accuracy','brierScore','expectedCalibrationError',
  'latencyP95Ms','unsupportedClaims','overconfidentErrors'].map(k=>[k,v[k]])));
}
function projectSummary(x){
 if(!object(x)||x.schemaVersion!=='JARVIS_PAIRED_EVALUATION_V1'||x.status!=='DESCRIPTIVE_METRICS_ONLY'
  ||x.autoPromotionAuthorized!==false||!Array.isArray(x.holds)||x.holds.length<1||x.holds.length>HOLD_CODES.size
  ||new Set(x.holds).size!==x.holds.length||x.holds.some(k=>!HOLD_CODES.has(k))
  ||FALSE_FLAGS.some(k=>Object.hasOwn(x,k)&&x[k]!==false)
  ||(Object.hasOwn(x,'modelInvocations')&&x.modelInvocations!==0))invalid();
 const clean={schemaVersion:x.schemaVersion,status:x.status,holds:Object.freeze([...x.holds])};
 for(const flag of FALSE_FLAGS)clean[flag]=false;
 clean.modelInvocations=0;
 if(Object.hasOwn(x,'mode')){
  if(!['SYNTHETIC_ONLY','DECLARED_REVIEW_RESULTS'].includes(x.mode))invalid();
  clean.mode=x.mode;
 }
 const pairedKeys=['baseline','candidate','regressions','improvements','safetyRegressions'];
 if(pairedKeys.some(k=>Object.hasOwn(x,k))){
  const baseline=metric(x.baseline),candidate=metric(x.candidate),n=baseline.sampleCount;
  if(n!==candidate.sampleCount||!count(x.regressions,n)||!count(x.improvements,n)
   ||!count(x.safetyRegressions,n)||x.regressions+x.improvements>n)invalid();
  Object.assign(clean,{baseline,candidate,regressions:x.regressions,improvements:x.improvements,safetyRegressions:x.safetyRegressions});
 }
 for(const [key,expected] of [['calibrationMethod','BINARY_BRIER_AND_TEN_EQUAL_WIDTH_BINS'],['latencyMethod','NEAREST_RANK_P95']]){
  if(Object.hasOwn(x,key)){if(x[key]!==expected)invalid();clean[key]=expected;}
 }
 if(Object.hasOwn(x,'a05ShadowReview'))clean.a05ShadowReview=projectJarvisA05ShadowReceipt(x.a05ShadowReview);
 return Object.freeze(clean);
}
function ensureBucket(bucket,method){if(typeof bucket?.[method]!=='function')throw Error('LEARNING_ARCHIVE_UNAVAILABLE');}
function keyOf(receipt){
 if(typeof receipt!=='string'||!RECEIPT.test(receipt)||!UUID.test(receipt.slice(11))||
  Number.isNaN(Date.parse(receipt.slice(0,10)+'T00:00:00.000Z'))||
  new Date(receipt.slice(0,10)+'T00:00:00.000Z').toISOString().slice(0,10)!==receipt.slice(0,10))
  throw Error('LEARNING_RECEIPT_INVALID');
 return PREFIX+receipt+'.json';
}
export async function saveLearningReview({bucket,batch,summary,now=new Date(),uuid=()=>crypto.randomUUID()}){
 ensureBucket(bucket,'put');
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('LEARNING_ARCHIVE_INVALID');
 const id=uuid();if(typeof id!=='string'||!UUID.test(id))throw Error('LEARNING_ARCHIVE_INVALID');
 const receipt=now.toISOString().slice(0,10)+'/'+id;
 const sha256=await hash(JSON.stringify(batch));
 const safe=projectSummary(summary);
 const record={schemaVersion:'VAOS_JARVIS_AGGREGATE_LEARNING_RECEIPT_V1',
  recordedAt:now.toISOString(),receipt,inputSha256:sha256,summary:safe,
  declaredReviewerProvenanceUnverified:true,modelChanged:false,learningCertified:false,
  businessActionAuthorized:false};
 await bucket.put(keyOf(receipt),JSON.stringify(record),{httpMetadata:{contentType:'application/json'}});
 return {stored:true,receipt,sha256,modelChanged:false,learningCertified:false,
  policyChangesAuthorized:false};
}
export async function readLearningReview({bucket,receipt}){
 const key=keyOf(receipt);ensureBucket(bucket,'get');
 const obj=await bucket.get(key);
 if(!obj)throw Error('LEARNING_RECEIPT_NOT_FOUND');
 let record;
 try{record=JSON.parse(await obj.text())}catch{throw Error('LEARNING_RECEIPT_UNVERIFIED')}
 if(record?.schemaVersion!=='VAOS_JARVIS_AGGREGATE_LEARNING_RECEIPT_V1'||
  record.receipt!==receipt||typeof record.inputSha256!=='string'||!/^([a-f0-9]{64})$/.test(record.inputSha256)||
  typeof record.recordedAt!=='string'||!Number.isFinite(Date.parse(record.recordedAt))||
  new Date(record.recordedAt).toISOString()!==record.recordedAt||record.recordedAt.slice(0,10)!==receipt.slice(0,10)||
  record.declaredReviewerProvenanceUnverified!==true||record.learningCertified!==false||record.modelChanged!==false||
  record.businessActionAuthorized!==false)throw Error('LEARNING_RECEIPT_UNVERIFIED');
 const cleanSummary=projectSummary(record.summary);
 return {schemaVersion:record.schemaVersion,receipt:record.receipt,
  recordedAt:record.recordedAt,sha256:record.inputSha256,summary:cleanSummary,
  stored:true,learningCertified:false,modelChanged:false,policyChangesAuthorized:false};
}
