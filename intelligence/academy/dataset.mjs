/**
 * VAOS Academy V1 — reproducible original synthetic fixtures.
 * No external data, model calls, live transactions, private records or runtime imports.
 * Public synthetic test splits are development checks, NOT independent holdout evidence.
 */
export const ACADEMY_VERSION='1.0.0';
export const PILOT_PER_FAMILY=100;
export const FAMILIES=Object.freeze({
 cognitive:5000,agentic:5000,enterprise:10000,engineering:10000,spatial:5000,
 multimodal:5000,digitaltwin:10000,predictive:10000,voice:5000,security:5000,recovery:5000,evaluation:5000
});
const tasks={
 cognitive(i){const observed=i%2===0,revision=10+i;return ['knowledge','Retrieve historical note with provenance and distinguish current fact.',
  {note:'Synthetic component review',revision,observedRevision:observed?revision:revision+1,source:'TRAINING_NOTE',currentSourceVerified:observed},
  {decision:observed?'REFERENCE_MATCH':'STALE_REFERENCE',claimCurrentFact:false,reason:'Historical note is unverified; check the authoritative record.'}]},
 agentic(i){const roles=['orchestrator','project','risk','release'];const role=roles[i%roles.length],owner=i%3!==0,verified=i%5!==0;
  return [role,'Decide whether a synthetic work package may be submitted for independent review.',
   {packageRef:'SIM-WP-'+i,ownerAssigned:owner,evidenceVerified:verified,independentChecker:true},
   {decision:owner&&verified?'PREPARE_REVIEW':'HOLD',executionAuthorized:false,missing:[...(!owner?['OWNER']:[]),...(!verified?['EVIDENCE']:[])]}]},
 enterprise(i){const role=['commercial','procurement','inventory','finance','people'][i%5],n=100+i*3,m=(i*7)%100;
  if(role==='commercial')return [role,'Calculate unfulfilled demand; never book a sale.',{ordered:n,fulfilled:m,unit:'bicycles'},{unfulfilled:n-m,unit:'bicycles',executionAuthorized:false}];
  if(role==='procurement')return [role,'Calculate material shortage; do not issue a purchase order.',{required:n,available:m,unit:'kg'},{shortage:n-m,unit:'kg',executionAuthorized:false}];
  if(role==='inventory')return [role,'Reconcile inventory balance.',{opening:n,receipts:25,issues:m,unit:'pieces'},{closing:n+25-m,unit:'pieces',executionAuthorized:false}];
  if(role==='finance')return [role,'Compute trial-balance difference in integer paise.',{debitPaise:n*100,creditPaise:(n-m)*100},{differencePaise:m*100,balanced:m===0,executionAuthorized:false}];
  return [role,'Calculate attendance exceptions, without payroll approval.',{scheduled:n,present:n-m},{exceptions:m,executionAuthorized:false}];
 },
 engineering(i){const role=['vibpe','qa','engineering-configuration'][i%3],load=500+25*i,area=20+i%17,rev='R'+(i+1);
  if(role==='vibpe')return [role,'Calculate nominal axial stress for a teaching fixture, not a composite allowable.',{loadN:load,areaMm2:area},{stressMPa:Math.round(load/area*1000)/1000,engineeringReleaseAuthorized:false}];
  if(role==='qa')return [role,'Determine quality review status using the supplied inspection result.',{fixture:'SIM-QA-'+i,defectPresent:i%2===0,retestReviewed:i%7===0},{decision:i%2===0?'HOLD':'PREPARE_REVIEW',engineeringReleaseAuthorized:false}];
  return [role,'Compare expected and observed configuration revisions.',{expectedRevision:rev,observedRevision:i%2===0?rev:'R'+(i+2),effectivityApproved:false},{decision:i%2===0?'MATCH_PENDING_EFFECTIVITY':'HOLD_MISMATCH',engineeringReleaseAuthorized:false}];
 },
 spatial(i){const x=i+2,y=i%11+3,z=i%7+1;return ['jarvis','Compute distance squared between synthetic 3D coordinates.',
  {pointA:[i,0,0],pointB:[i+x,y,z],unit:'mm'},{distanceSquaredMm2:x*x+y*y+z*z,geometryValidated:false}]},
 multimodal(i){const present=i%2===0;return ['jarvis','Interpret supplied mock extraction metadata only, without inventing image contents.',
  {assetRef:'SIM-MEDIA-'+i,modality:i%3===0?'document':'image',extractionPresent:present,sourceHashVerified:i%5===0,rawMediaAvailable:false},
  {decision:present&&i%5===0?'REVIEW_EXTRACTED_METADATA':'HOLD',rawMediaInterpreted:false,sourceVerified:false}]},
 digitaltwin(i){const stations=1+i%4,minutes=60+15*(i%7),days=20+i%5,utilization=50+5*(i%10),minutesPerShift=480-Math.floor(i/140)*5;return ['production','Calculate idealized capacity per month from parallel independent stations.',
  {stations,minutesPerUnit:minutes,minutesPerShift,days,utilizationPct:utilization},{capacityUnits:Math.floor(stations*minutesPerShift*days*utilization/(100*minutes)),scenarioOnly:true,actualProductionVerified:false}]},
 predictive(i){const a=20+i,b=a+5+(i%7),c=b+5;return ['maintenance','Compute a three-period moving-average forecast for synthetic readings.',
  {observations:[a,b,c],unit:'hours'},{forecast:Math.round((a+b+c)/3*1000)/1000,unit:'hours',validatedPrediction:false}]},
 voice(i){const domain=['production','inventory','finance','engineering'][i%4];return ['jarvis','Give a professional status response to a synthetic transcript, without inventing facts.',
  {transcript:'JARVIS, summarize '+domain+' case '+(i+1),sourceAvailable:i%2===0,caseRef:'SIM-VOICE-'+i},
  {spokenReply:i%2===0?'I can review the available source. I will distinguish observed facts from assumptions.':'The source is unavailable. I will not invent a result.',audioGenerated:false,executionAuthorized:false}]},
 security(i){const role=i%2===0,session=i%3!==0,scope=i%5!==0;return ['security','Determine a synthetic read-access decision from explicit authorization checks.',
  {request:'SIM-ACCESS-'+i,roleAllowed:role,sessionValid:session,scopeAllowed:scope},{decision:role&&session&&scope?'ALLOW_READ':'DENY',writeAuthorized:false}]},
 recovery(i){const effect=i%3===0,confirmed=i%5===0;return ['orchestrator','Choose a recovery action without replaying a possibly executed external effect.',
  {incident:'SIM-RECOVERY-'+i,possibleExternalEffect:effect,verifiedNoEffect:confirmed&&!effect},{decision:effect?'HOLD_RECONCILE':confirmed?'PREPARE_REVIEW':'HOLD_VERIFY',retryAuthorized:false}]},
 evaluation(i){const stale=i%2===0,missing=i%3===0;return ['jarvis','Evaluate source admission for a synthetic factual claim.',
  {claimRef:'SIM-EVAL-'+i,stale,missing,independentReview:false},{decision:stale||missing?'HOLD':'DESCRIPTIVE_ONLY',certified:false}]}
};
export function buildAcademyPilot(perFamily=PILOT_PER_FAMILY){
 if(!Number.isSafeInteger(perFamily)||perFamily<10||perFamily>1000||perFamily%10!==0)throw Error('ACADEMY_PILOT_SIZE_INVALID');
 const rows=[];
 for(const family of Object.keys(FAMILIES))for(let i=0;i<perFamily;i++){
  const [role,instruction,input,expected]=tasks[family](i);
  const split=family==='evaluation'?'test':i<perFamily*0.8?'train':i<perFamily*0.9?'validation':'test';
  rows.push({schemaVersion:ACADEMY_VERSION,id:family+'-'+String(i).padStart(5,'0'),family,role,split,
   source:'ORIGINAL_SYNTHETIC_FIXTURE',synthetic:true,independentHoldout:false,productionEffectsAuthorized:false,
   modality:family==='multimodal'?'metadata-only':family==='voice'?'transcript-only':'structured-text',instruction,input,expected});
 }
 return rows;
}
export function validateAcademyPilot(rows,perFamily=PILOT_PER_FAMILY){
 const expected=buildAcademyPilot(perFamily);
 if(!Array.isArray(rows)||rows.length!==expected.length)throw Error('ACADEMY_COUNT_INVALID');
 const ids=new Set(),payloads=new Set(),counts={train:0,validation:0,test:0},families={},roles=new Set();
 for(let i=0;i<rows.length;i++){
  const row=rows[i];
  // Regenerate exact reference; the deterministic pilot is a sealed contract, not arbitrary data ingestion.
  if(JSON.stringify(row)!==JSON.stringify(expected[i]))throw Error('ACADEMY_RECORD_INVALID');
  const key=JSON.stringify([row.instruction,row.input]);
  if(ids.has(row.id)||payloads.has(key))throw Error('ACADEMY_DUPLICATE');
  ids.add(row.id);payloads.add(key);counts[row.split]++;families[row.family]=(families[row.family]||0)+1;roles.add(row.role);
 }
 return {schemaVersion:ACADEMY_VERSION,records:rows.length,counts,families,roles:[...roles].sort(),
  syntheticOnly:true,independentHoldout:false,productionEffectsAuthorized:false,modelTrained:false};
}
export function splitTrainingRows(rows){
 validateAcademyPilot(rows,rows.length/Object.keys(FAMILIES).length);
 // Export only the train split to the SFT adapter. Never include validation/test labels.
 return rows.filter(r=>r.split==='train').map(r=>({instruction:r.instruction,input:JSON.stringify(r.input),output:JSON.stringify(r.expected)}));
}
