import {buildAcademyPilot,validateAcademyPilot} from './dataset.mjs';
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
export function buildAcademyResearchSummary(report,retrievalReport){
 const m=validateAcademyPilot(buildAcademyPilot(1000),1000);
 return {schemaVersion:1,source:'VERSIONED_REPOSITORY_RESEARCH',dataset:{records:m.records,counts:m.counts,families:Object.keys(m.families).length,roles:m.roles.length,syntheticOnly:true},experiment:projectAcademyResearch(report),pretrained:{candidate:'HuggingFaceTB/SmolLM2-135M-Instruct',license:'Apache-2.0',trainingExecuted:false,status:'LOCAL_MODEL_AND_LIBRARIES_REQUIRED'},retrieval:'LEXICAL_ONLY',retrievalResearch:projectRetrievalResearch(retrievalReport),independentHoldout:false,actionAuthorized:false};
}

export function projectRetrievalResearch(r){
 if(r?.schemaVersion!==1||r.syntheticOnly!==true||r.learnedEmbedding!==false||r.independentHoldout!==false||r.llmInvoked!==false||r.productionAuthorized!==false)throw Error('ACADEMY_RETRIEVAL_INVALID');
 const n=r.concept?.probes;if(!Number.isSafeInteger(n)||n<1||r.lexical?.probes!==n)throw Error('ACADEMY_RETRIEVAL_INVALID');
 for(const metric of [r.lexical,r.concept])if(![metric.top1Correct,metric.top3Correct].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=n)||metric.top3Correct<metric.top1Correct)throw Error('ACADEMY_RETRIEVAL_INVALID');
 return {probes:n,lexicalTop1:r.lexical.top1Correct,conceptTop1:r.concept.top1Correct,conceptTop3:r.concept.top3Correct,learnedEmbedding:false,independentHoldout:false,productionAuthorized:false};
}
