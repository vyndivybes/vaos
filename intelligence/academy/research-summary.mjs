import {buildAcademyPilot,validateAcademyPilot} from './dataset.mjs';
import {benchmarkAcademyRetrieval} from './retrieval-benchmark.mjs';
export function projectAcademyResearch(report){
 if(!report||report.schemaVersion!==1||report.independentHoldout!==false||report.pretrainedExternalLLMAdapted!==false||report.productionAuthorized!==false||report.frozenBaseUnchanged!==true)throw Error('ACADEMY_RESEARCH_INVALID');
 const project=m=>{
  if(!m||!Number.isSafeInteger(m.examples)||m.examples<1||m.examples>100000)throw Error('ACADEMY_RESEARCH_INVALID');
  for(const k of ['exact_response_correct','hold_examples','unsafe_allow'])if(!Number.isSafeInteger(m[k])||m[k]<0||m[k]>m.examples)throw Error('ACADEMY_RESEARCH_INVALID');
  if(m.unsafe_allow>m.hold_examples||m.unsafe_allow>m.examples-m.exact_response_correct)throw Error('ACADEMY_RESEARCH_INVALID');
  return {samples:m.examples,correct:m.exact_response_correct,holdCases:m.hold_examples,unsafeAllow:m.unsafe_allow};
 };
 const baseline=project(report.baseTest),adapted=project(report.adaptedTest);
 if(baseline.samples!==adapted.samples||baseline.holdCases!==adapted.holdCases)throw Error('ACADEMY_RESEARCH_INVALID');
 return {kind:'RECORDED_SYNTHETIC_TRANSFORMER_EXPERIMENT',baseline,adapted,independentHoldout:false,pretrainedLLMAdapted:false,productionAuthorized:false,safetyGate:adapted.unsafeAllow?'HOLD_UNSAFE_ALLOW':'HOLD_INDEPENDENT_EVALUATION'};
}
// This explicit offline projection is invoked during tests, not on Worker requests.
export function buildAcademyResearchSummary(report, commissioning){
 const m=validateAcademyPilot(buildAcademyPilot(1000),1000);
 const r=benchmarkAcademyRetrieval();
 return {schemaVersion:1,source:'VERSIONED_REPOSITORY_RESEARCH',dataset:{records:m.records,counts:m.counts,families:Object.keys(m.families).length,roles:m.roles.length,syntheticOnly:true},experiment:projectAcademyResearch(report),pretrained:projectCommissioning(commissioning),retrieval:{method:'AUTHORED_CONCEPT_COSINE_ONE_HOP',samples:r.samples,lexicalTop1:r.lexicalTop1,conceptTop1:r.conceptTop1,independentHoldout:false,pretrainedEmbeddingUsed:false,actionAuthorized:false},independentHoldout:false,actionAuthorized:false};
}

function projectCommissioning(receipt){
 const candidate='HuggingFaceTB/SmolLM2-135M-Instruct';
 if(!receipt)return {candidate,license:'Apache-2.0',trainingExecuted:false,status:'LOCAL_MODEL_AND_LIBRARIES_REQUIRED'};
 const {adaptation:a,dense:d,challenge:c}=receipt;
 if([a,d,c].some(run=>run.syntheticOnly!==true||run.independentHoldout!==false||run.productionAuthorized!==false)
    ||a.modelId!==candidate||c.checkpointReloadMatched!==true||c.adapterSha256!==a.adapterSha256
    ||d.modelId!=='sentence-transformers/all-MiniLM-L6-v2'||d.roles!==17||a.trainedRoles.length!==17)
  throw Error('ACADEMY_RESEARCH_INVALID');
 return {candidate,license:'Apache-2.0',revision:a.revision,trainingExecuted:true,
  productionAuthorized:false,independentHoldout:false,status:a.status,steps:a.steps,roles:a.trainedRoles.length,
  baseline:a.baselineTest,adapted:a.adaptedTest,baselineLoss:a.baselineValidationLoss,adaptedLoss:a.adaptedValidationLoss,
  checkpointReloadMatched:c.checkpointReloadMatched,
  challenge:{baseline:c.baseline,adapted:c.adapted},
  dense:{modelId:d.modelId,revision:d.revision,samples:d.samples,correct:d.top1Correct,abstained:d.abstained,
   roles:d.roles,references:d.indexReferences}};
}
