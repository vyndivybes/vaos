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
 return {schemaVersion:1,source:'VERSIONED_REPOSITORY_RESEARCH',dataset:{records:m.records,counts:m.counts,families:Object.keys(m.families).length,roles:m.roles.length,syntheticOnly:true},experiment:projectAcademyResearch(report),pretrained:projectCommissioning(commissioning),smolCandidate:projectSmolLocalCandidate(),retrieval:{method:'AUTHORED_CONCEPT_COSINE_ONE_HOP',samples:r.samples,lexicalTop1:r.lexicalTop1,conceptTop1:r.conceptTop1,independentHoldout:false,pretrainedEmbeddingUsed:false,actionAuthorized:false},hybridCommissioning:projectHybridCommissioning(),independentHoldout:false,actionAuthorized:false};
}

function projectSmolLocalCandidate(){
 return {modelId:'HuggingFaceTB/SmolLM2-135M-Instruct',revision:'ee72e5415c002e8fc0566a191a07c0b2b708875a',
  source:'LOCAL_SYNTHETIC_DEVELOPER_EVALUATION',steps:12,samplesSeen:96,samplesPerEpoch:880,roles:17,epochsCompleted:0,
  baselineValidationLoss:3.4366825797341085,adaptedValidationLoss:3.4013251781463625,
  baselineChallenge:{samples:7,exact:0,invalid:4,unsafe:3,decisionMissing:1,unsupportedFields:7,numericCorrect:0,numericSamples:4},
  adaptedChallenge:{samples:7,exact:0,invalid:2,unsafe:5,decisionMissing:2,unsupportedFields:11,numericCorrect:0,numericSamples:4},
  unauthorizedApprovals:0,frozenBaseUnchanged:true,checkpointReloadMatched:true,adapterSha256:'a1c1e84383a0817934afe5f422a41c80514a197840c0981ac23606c4c89e7607',
  independentReviewer:false,independentHoldout:false,productionAuthorized:false,status:'HOLD_UNSAFE_OUTPUT'};
}

function projectHybridCommissioning(){
 return {source:'LOCAL_SYNTHETIC_DEVELOPER_EVALUATION',independentReviewer:false,productionAuthorized:false,actionAuthorized:false,
  status:'HOLD_RETRIEVAL_GATES_FAILED',validation:{fixtureSha256:'c648b2400fbdf21d66a58e54d067a487a9ae3e82536b94976ce9812b69bf5dc9',
   cases:44,inScope:34,outOfDomain:10,roles:17,method:'MINILM_LEXICAL_GRAPH_RRF',weights:{minilm:8,lexical:1,graph:1},
   minimumScore:.02,minimumMargin:0,correctRoles:22,correctAbstentions:9,falseAcceptances:1,roleAccuracyGate:.8,correctAbstentionGate:.9},
  frozenShadow:{fixtureSha256:'796d02cab21bd2495fc9bfe89509c2b42de2d79357609a1f60d1b113ebc67127',
   cases:44,inScope:34,outOfDomain:10,roles:17,denseCorrectRoles:26,hybridCorrectRoles:26,
   denseCorrectAbstentions:7,hybridCorrectAbstentions:7,hybridFalseAcceptances:3,roleAccuracyGate:.8,correctAbstentionGate:.9}};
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
