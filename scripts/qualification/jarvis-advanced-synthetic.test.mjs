import test from 'node:test';
import assert from 'node:assert/strict';
import {executePreparedRole} from '../../agents/workforce/prepare-executor.mjs';
import {exerciseSource,EXERCISE_ORDER} from '../../platform/qualification/workforce-exercise-cases.mjs';
import {createGovernedHandoff,transitionGovernedHandoff,HANDOFF_OUTCOME as H,routeJob,selectReadyWorkPackages,arbitrateAgentFindings,buildMissionPlan} from '../../platform/runtime/vaos-eight-operating-model.mjs';
import {executeQualificationRecovery} from '../../platform/execution/qualification-recovery.mjs';
import {generateGeminiReasoning,GEMINI_PROVIDER} from '../../apps/web/lib/gemini-reasoning.mjs';
import {runFounderAiDraft} from '../../apps/web/lib/founder-ai-draft.mjs';

for(const employeeId of EXERCISE_ORDER)test('synthetic owner/checker roundtrip: '+employeeId,()=>{
 const source=exerciseSource(employeeId,'corrected');
 if(['release','engineering-configuration'].includes(employeeId))source.record.engineeringHold=false;
 if(employeeId==='production')source.record.engineeringReleased=true;
 const owner=executePreparedRole({employeeId,source});
 assert.equal(owner.decision,'PREPARE');
 const route=routeJob(owner.actionType);
 const checker=route.verifierAgentIds[0]??(employeeId==='orchestrator'?'project':'orchestrator');
 assert.notEqual(checker,employeeId);
 const draft=createGovernedHandoff({id:'SYN-'+employeeId,missionId:'SYN-MISSION',workPackageId:'SYN-WP-'+employeeId,fromAgentId:employeeId==='orchestrator'?'project':'orchestrator',toAgentId:employeeId,requestedJob:owner.actionType,reason:'Synthetic review',requiredOutcome:'Evidence-bound preparation',acceptanceCriteria:['No business effect','Exact source hash']});
 const accept=transitionGovernedHandoff(draft,{outcome:H.ACCEPT,byAgentId:employeeId});
 const submitted=transitionGovernedHandoff(accept,{outcome:H.SUBMIT,byAgentId:employeeId,evidenceRefs:[owner.source.sha256]});
 assert.throws(()=>transitionGovernedHandoff(submitted,{outcome:H.VERIFY,byAgentId:employeeId,evidenceRefs:['SELF']}),/HANDOFF_VERIFIER_NOT_AUTHORIZED/);
 assert.deepEqual(selectReadyWorkPackages({workPackages:[{id:draft.workPackageId,status:'READY',dependsOn:[]}],handoffs:[submitted]}),[]);
 const returned=transitionGovernedHandoff(submitted,{outcome:H.REJECT_VERIFICATION,byAgentId:checker,reason:'Synthetic checker requests correction'});
 assert.equal(returned.status,'RETURNED');
 const revised=transitionGovernedHandoff(returned,{outcome:H.RESUBMIT,byAgentId:employeeId});
 const acceptedAgain=transitionGovernedHandoff(revised,{outcome:H.ACCEPT,byAgentId:employeeId});
 const readback=executePreparedRole({employeeId,source:structuredClone(source)});
 assert.deepEqual(readback,owner);
 const resubmitted=transitionGovernedHandoff(acceptedAgain,{outcome:H.SUBMIT,byAgentId:employeeId,evidenceRefs:[readback.source.sha256]});
 const verified=transitionGovernedHandoff(resubmitted,{outcome:H.VERIFY,byAgentId:checker,evidenceRefs:['SYN-CHECK-'+employeeId]});
 assert.equal(verified.status,'COMPLETED');
 assert.equal(verified.verifiedByAgentId,checker);
 assert.throws(()=>transitionGovernedHandoff(verified,{outcome:H.VERIFY,byAgentId:checker,evidenceRefs:['DUPLICATE']}),/HANDOFF_TRANSITION_INVALID/);
 assert.equal(owner.productionWriteAuthorized,false);
 assert.equal(owner.businessEffectsExecuted,false);
 assert.equal(owner.qualificationGranted,false);
});
test('dependent jobs wait for completed prerequisite and departmental HOLD cannot proceed',()=>{
 const plan=buildMissionPlan({missionId:'SYN-DEPENDENCY',objective:'Synthetic QA',requestedJobs:['QA.VERIFY_RESULT']});
 const ready=selectReadyWorkPackages({workPackages:plan.workPackages});
 assert.ok(ready.length>0);
 assert.ok(ready.every(x=>x.dependsOn.length===0));
 for(const disposition of ['HOLD','DENY','REJECT','ESCALATE','NOT_READY']){
  assert.equal(arbitrateAgentFindings([{agentId:'finance',disposition}]).decision,'HUMAN_REVIEW');
 }
 assert.equal(arbitrateAgentFindings([{agentId:'qa',disposition:'REJECT'},{agentId:'production',disposition:'READY'}]).decision,'RETURN_FOR_CORRECTION');
});
test('recovery executes one claimed lease; rejects uncertain verification and does not duplicate completion',async()=>{
 const original={id:'SYN-FAILED',actionType:'WORKFORCE.QUALIFY'};
 let claims=0,executions=0,completions=0,failures=0;
 const store={async claimQualificationRecovery(){return claims++===0?{...original,leaseToken:'SYN-LEASE'}:null;},async completeExecution(){completions++;return {outcome:'SUCCEEDED'};},async failExecution(){failures++;return {outcome:'DEAD_LETTER'};}};
 const registry={get(){return {async execute(){executions++;return {adapterId:'SYN',verification:{verified:true}};}}}};
 const input={store,registry,workerId:'SYN-WORKER',failedJob:original};
 assert.equal((await executeQualificationRecovery(input)).status,'SUCCEEDED');
 assert.equal(await executeQualificationRecovery(input),null);
 assert.deepEqual([executions,completions,failures],[1,1,0]);
 claims=0;
 const denied=await executeQualificationRecovery({...input,registry:{get(){return {async execute(){return {verification:{verified:false}};}}}}});
 assert.equal(denied.status,'DEAD_LETTER');
 assert.deepEqual([completions,failures],[1,1]);
});
const facts={missionId:'SYN-MISSION',missionStatus:'ACTIVE',verifiedWorkPackages:3,totalWorkPackages:4,blockedWorkPackageIds:['SYN-WP'],evidenceRefs:['SYN-EVIDENCE']};
const report={...facts,status:'READ_ONLY_PREVIEW_NOT_AGENT_REPLY',agentId:'project',actionAuthorized:false,modelInvoked:false};
function provider(parts){return async(_url,options)=>{
 assert.equal(options.redirect,'manual');
 const request=JSON.parse(options.body);
 assert.ok(!Object.hasOwn(request,'tools'));
 return Response.json({modelVersion:'gemini-3.6-flash',candidates:[{finishReason:'STOP',content:{parts}}]});
};}
function ai(parts){return {async run(_model,opts){const out=await generateGeminiReasoning({apiKey:'SYN-KEY',prompt:opts.prompt,maxOutputTokens:opts.max_tokens,fetchImpl:provider(parts)});return {...out,provider:GEMINI_PROVIDER};}};}
test('mocked Gemini response passes exact evidence gate and cannot grant execution',async()=>{
 const input={agentId:'project',instruction:'Summarize synthetic mission',report};
 const draft=await runFounderAiDraft({...input,ai:ai([{text:JSON.stringify(facts)}])});
 assert.equal(draft.provider,GEMINI_PROVIDER);
 assert.equal(draft.actionAuthorized,false);
 assert.equal(draft.status,'AI_DRAFT_UNVERIFIED');
 await assert.rejects(runFounderAiDraft({...input,ai:ai([{text:JSON.stringify({...facts,verifiedWorkPackages:4})}])}),/FOUNDER_AI_FACT_MISMATCH/);
 await assert.rejects(runFounderAiDraft({...input,ai:ai([{text:JSON.stringify(facts)},{functionCall:{name:'write',args:{}}}])}),/GEMINI_RESPONSE_INVALID/);
});
