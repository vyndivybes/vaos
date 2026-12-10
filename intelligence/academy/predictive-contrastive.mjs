/** CPU-only, synthetic development research. Not a JEPA implementation,
 * independent exam, calibrated plant predictor or production router.
 * Temporal baseline: learn next-day engineered state vector from current day.
 * Contrastive baseline: learn a diagonal metric with supervised triplet loss.
 */
import {buildAcademyPilot} from './dataset.mjs';
import engine from '../../apps/web/factory-twin-enhanced-des.mjs';
import {buildEnhancedScenarioParams} from '../../apps/web/factory-twin-enhanced-scenario.mjs';
const SCALE=[32,512,32,128,32,32];
const SCENARIOS=['NOMINAL_300_CONSTRAINED','QUALITY_STRESS_300_CONSTRAINED'];
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const validVector=v=>Array.isArray(v)&&v.length===6&&v.every(x=>Number.isFinite(x)&&x>=0);
export function dailyDesVectors(events,days){
 if(!Array.isArray(events)||!Number.isSafeInteger(days)||days<1||days>366)throw Error('DES_INPUT_INVALID');
 const rows=Array.from({length:days},()=>Array(6).fill(0));let last=-Infinity;
 for(const event of events){
  if(!Number.isFinite(event?.timeMin)||event.timeMin<0||event.timeMin<last)throw Error('EVENT_ORDER_INVALID');
  last=event.timeMin;
  const day=Math.floor(last/1440);
  if(day>=days)continue;
  const v=rows[day];
  switch(event.kind){
   case 'ORDER_RELEASE':
    if(!Number.isSafeInteger(event.quantity)||event.quantity<0)throw Error('EVENT_QUANTITY_INVALID');
    v[0]+=event.quantity;break;
   case 'STAGE_COMPLETE':v[1]++;if(event.stage==='DISPATCH')v[2]++;break;
   case 'STAGE_PAUSE':v[3]++;break;
   case 'MACHINE_FAILURE':v[4]++;break;
   case 'REPAIR_COMPLETE':v[5]++;break;
  }
 }
 return rows;
}
export function makeTemporalPairs(runs){
 if(!Array.isArray(runs)||!runs.length||runs.length>32)throw Error('RUNS_INVALID');
 const seen=new Set(),pairs=[];
 for(const {scenario,seed} of runs){
  if(!SCENARIOS.includes(scenario)||!Number.isSafeInteger(seed)||seed<0||seed>4294967295||seen.has(seed))throw Error('RUN_INVALID');
  seen.add(seed);
  const params=buildEnhancedScenarioParams(scenario,seed);
  const result=engine.runEventDrivenSimulation({...params,recordEvents:true});
  if(!result.conserved)throw Error('DES_CONSERVATION_REQUIRED');
  const days=dailyDesVectors(result.eventLog,params.workingDays);
  for(let day=0;day<days.length-1;day++)pairs.push({scenario,seed,day,input:days[day],target:days[day+1]});
 }
 return pairs;
}
function validatePairs(pairs){
 if(!Array.isArray(pairs)||!pairs.length||pairs.length>10000||pairs.some(r=>!validVector(r.input)||!validVector(r.target)||!Number.isSafeInteger(r.seed)))throw Error('PAIRS_INVALID');
}
const normalized=v=>v.map((x,i)=>x/SCALE[i]);
const features=v=>[1,...normalized(v)];
const predict=(w,v)=>w.map(row=>Math.max(0,row.reduce((s,x,i)=>s+x*features(v)[i],0)));
export function fitTemporalPredictor(train){
 validatePairs(train);
 const weights=Array.from({length:6},()=>Array(7).fill(0));
 const records=train.map(r=>({x:features(r.input),y:normalized(r.target)}));
 // Full-batch regularized gradient descent; fixed hyperparameters, no evaluation tuning.
 for(let epoch=0;epoch<300;epoch++){
  const grad=weights.map(w=>w.map(()=>0));
  for(const {x,y} of records)for(let k=0;k<6;k++){
   const error=weights[k].reduce((s,w,i)=>s+w*x[i],0)-y[k];
   for(let j=0;j<7;j++)grad[k][j]+=error*x[j];
  }
  for(let k=0;k<6;k++)for(let j=0;j<7;j++)weights[k][j]-=.025*(grad[k][j]/records.length+(j===0?0:.01*weights[k][j]));
 }
 if(!weights.flat().every(Number.isFinite))throw Error('TRAINING_DIVERGED');
 return {weights,trainSeeds:[...new Set(train.map(r=>r.seed))],trainCases:train.length,
  meanTarget:SCALE.map((_,i)=>mean(records.map(r=>r.y[i])))};
}
export function scoreTemporalPredictor(model,pairs){
 validatePairs(pairs);
 if(pairs.some(r=>model.trainSeeds.includes(r.seed)))throw Error('SEED_OVERLAP');
 let error=0,persistence=0,average=0,dispatch=0;
 for(const row of pairs){
  const y=normalized(row.target),x=normalized(row.input),p=predict(model.weights,row.input);
  for(let i=0;i<6;i++){
   error+=Math.abs(y[i]-p[i]);persistence+=Math.abs(y[i]-x[i]);average+=Math.abs(y[i]-model.meanTarget[i]);
  }
  dispatch+=Math.abs(y[2]-p[2])*SCALE[2];
 }
 const n=pairs.length;
 return {cases:n,mae:error/(n*6),persistenceMae:persistence/(n*6),meanMae:average/(n*6),dispatchEventMae:dispatch/n};
}
const DIM=128;
function hash(token){let h=2166136261;for(let i=0;i<token.length;i++){h^=token.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0)%DIM}
export function roleFeatures(row){
 // Only question text and input field names, never role, family, answers or values.
 const text=row.instruction+' '+Object.keys(row.input??{}).sort().join(' ');
 const tokens=text.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().match(/[a-z]+/g)??[];
 const v=Array(DIM).fill(0);for(const t of tokens)v[hash(t)]++;
 const norm=Math.hypot(...v)||1;return v.map(x=>x/norm);
}
const distance=(a,b,w)=>a.reduce((s,x,i)=>s+w[i]*(x-b[i])**2,0);
export function fitContrastiveRoleMetric(train){
 if(!Array.isArray(train)||train.length!==880||train.some(r=>r.split!=='train'||r.synthetic!==true))throw Error('TRAIN_ONLY_REQUIRED');
 const canonical=new Map(buildAcademyPilot().filter(r=>r.split==='train').map(r=>[r.id,r]));
 if(new Set(train.map(r=>r.id)).size!==train.length||train.some(r=>JSON.stringify(r)!==JSON.stringify(canonical.get(r.id))))throw Error('TRAIN_ONLY_CANONICAL_REQUIRED');
 const rows=train.map(r=>({role:r.role,vector:roleFeatures(r)}));
 const roles=[...new Set(rows.map(r=>r.role))].sort(),groups=new Map(roles.map(r=>[r,rows.filter(x=>x.role===r)]));
 // Collapse identical text/field-name representations for deterministic training.
 const unique=[...new Map(rows.map(r=>[r.role+':'+r.vector.join(','),r])).values()];
 const weights=Array(DIM).fill(1),ones=Array(DIM).fill(1);
 const triplets=unique.map(a=>{
  const pos=unique.filter(p=>p.role===a.role&&p!==a).sort((p,q)=>distance(q.vector,a.vector,ones)-distance(p.vector,a.vector,ones))[0]??a;
  const neg=unique.filter(n=>n.role!==a.role).sort((p,q)=>distance(p.vector,a.vector,ones)-distance(q.vector,a.vector,ones))[0];
  return {a:a.vector,p:pos.vector,n:neg.vector};
 });
 let updates=0;
 for(let epoch=0;epoch<24;epoch++)for(const {a,p,n} of triplets){
  if(.35+distance(a,p,weights)-distance(a,n,weights)<=0)continue;
  for(let i=0;i<DIM;i++)weights[i]=Math.max(.05,Math.min(4,weights[i]-.025*((a[i]-p[i])**2-(a[i]-n[i])**2+.01*(weights[i]-1))));
  updates++;
 }
 const prototypes=roles.map(role=>({role,vector:Array.from({length:DIM},(_,i)=>mean(groups.get(role).map(x=>x.vector[i])))}));
 return {weights,roles,prototypes,updates,trainingRecords:train.length,uniqueRepresentations:unique.length};
}
export function scoreContrastiveRoleMetric(model,rows){
 if(!Array.isArray(rows)||!rows.length||rows.some(r=>!['validation','test'].includes(r.split)||r.synthetic!==true))throw Error('EVALUATION_ONLY_REQUIRED');
 const ones=Array(DIM).fill(1);let correct=0,baseline=0,margin=0;
 for(const row of rows){
  const x=roleFeatures(row);
  const rank=w=>model.prototypes.map(p=>({role:p.role,d:distance(x,p.vector,w)})).sort((a,b)=>a.d-b.d||a.role.localeCompare(b.role));
  const a=rank(model.weights),b=rank(ones);
  correct+=Number(a[0].role===row.role);baseline+=Number(b[0].role===row.role);margin+=a[1].d-a[0].d;
 }
 return {cases:rows.length,correct,baselineCorrect:baseline,accuracy:correct/rows.length,baselineAccuracy:baseline/rows.length,meanDistanceMargin:margin/rows.length};
}
export function runDevelopmentResearch(){
 const trainSeeds=[912345,101001,101002,101003,201001,201002,201003,201004];
 const evaluationSeeds=[301001,301002,401001,401002];
 const runs=(seeds,half)=>seeds.map((seed,i)=>({scenario:SCENARIOS[Number(i>=half)],seed}));
 const train=makeTemporalPairs(runs(trainSeeds,4)),evaluation=makeTemporalPairs(runs(evaluationSeeds,2));
 const temporal=fitTemporalPredictor(train);
 const corpus=buildAcademyPilot(),metric=fitContrastiveRoleMetric(corpus.filter(r=>r.split==='train'));
 return {schemaVersion:'vaos.academy.predictive-contrastive.development.v1',status:'DEVELOPMENT_ONLY',
  independentHoldoutVerified:false,productionLearningCertified:false,executionAuthorized:false,physicalOtAuthorized:false,modelInvocation:false,
  temporal:{method:'LEARNED_LINEAR_ENGINEERED_STATE_BASELINE_NOT_JEPA',trainSeeds,evaluationSeeds,trainCases:train.length,parameters:42,evaluation:scoreTemporalPredictor(temporal,evaluation)},
  contrastive:{method:'SUPERVISED_TRIPLET_DIAGONAL_METRIC',trainingRecords:metric.trainingRecords,uniqueRepresentations:metric.uniqueRepresentations,updates:metric.updates,parameters:DIM,
   validation:scoreContrastiveRoleMetric(metric,corpus.filter(r=>r.split==='validation')),test:scoreContrastiveRoleMetric(metric,corpus.filter(r=>r.split==='test')),
   sharedSyntheticTemplates:true,independentGeneralizationVerified:false}};
}
