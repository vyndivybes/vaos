import test from 'node:test';
import assert from 'node:assert/strict';
import {fuseRoleRankings,readVerifiedWorkflowContext,routeHybridRequest} from './hybrid-retrieval.mjs';

test('role-level reciprocal-rank fusion combines dense lexical and graph signals with citations',()=>{
 const result=fuseRoleRankings([
  {name:'minilm',matches:[{id:'i',role:'inventory',score:0.8},{id:'p',role:'procurement',score:0.7}]},
  {name:'lexical',matches:[{id:'p',role:'procurement',score:5},{id:'i',role:'inventory',score:4}]},
  {name:'graph',matches:[{id:'i2',role:'inventory',score:1}]},
 ]);
 assert.equal(result.method,'RECIPROCAL_RANK_FUSION_BY_ROLE');
 assert.equal(result.rankedRoles[0].role,'inventory');
 assert.deepEqual(new Set(result.rankedRoles[0].sources),new Set(['minilm','lexical','graph']));
 assert.equal(result.rankedRoles[0].citations.length,3);
});

test('unscoped retrieval remains a non-authoritative shadow candidate and abstains on ambiguity or no evidence',()=>{
 const sources=[
  {name:'minilm',matches:[{id:'r',role:'risk',score:0.9},{id:'p',role:'project',score:0.8}]},
  {name:'lexical',matches:[{id:'r2',role:'risk',score:2}]},
 ];
 const candidate=routeHybridRequest({rankings:sources});
 assert.equal(candidate.status,'SHADOW_CANDIDATE');assert.equal(candidate.candidateRole,'risk');
 assert.equal(candidate.role,null);assert.equal(candidate.dispatchAuthorized,false);assert.equal(candidate.actionAuthorized,false);
 const ambiguous=routeHybridRequest({rankings:[
  {name:'minilm',matches:[{id:'r',role:'risk',score:1},{id:'p',role:'project',score:0.99}]},
  {name:'lexical',matches:[{id:'p',role:'project',score:1},{id:'r',role:'risk',score:0.99}]},
 ]});
 assert.equal(ambiguous.status,'REVIEW_REQUIRED');assert.equal(ambiguous.candidateRole,null);
 assert.equal(routeHybridRequest({rankings:[]}).status,'REVIEW_REQUIRED');
});

test('verified persisted owner context is same-origin, role-constrained and still grants no action authority',async()=>{
 let observed;
 const context=await readVerifiedWorkflowContext({missionId:'mission-001',workPackageId:'package-001',fetchImpl:async(url,options)=>{
  observed={url,options};return {ok:true,status:200,json:async()=>({data:{status:'VERIFIED',verifiedRoles:['risk'],actionAuthorized:false}})};
 }});
 assert.equal(observed.options.credentials,'same-origin');assert.equal(observed.options.cache,'no-store');
 assert.equal(observed.url,'/api/missions?missionId=mission-001&view=academy-scope&workPackageId=package-001');
 const routed=routeHybridRequest({missionId:'mission-001',workPackageId:'package-001',verifiedContext:context,rankings:[
  {name:'minilm',matches:[{id:'project-doc',role:'project',score:0.95},{id:'risk-doc',role:'risk',score:0.7}]},
  {name:'lexical',matches:[{id:'project-doc',role:'project',score:9}]},
 ]});
 assert.equal(routed.status,'VERIFIED_OWNER_CONTEXT');assert.equal(routed.role,'risk');
 assert.deepEqual(routed.evidence.map(x=>x.role),['risk']);assert.equal(routed.actionAuthorized,false);assert.equal(routed.dispatchAuthorized,false);
 assert.equal(routeHybridRequest({missionId:'mission-002',workPackageId:'package-001',verifiedContext:context,rankings:[]}).status,'HOLD_SCOPE_UNVERIFIED');
 assert.equal(routeHybridRequest({missionId:'mission-001',workPackageId:'package-001',verifiedContext:{...context},rankings:[]}).status,'HOLD_SCOPE_UNVERIFIED');
});

test('missing, conflicting and unauthorized persisted context fails closed without falling back to a guessed role',async()=>{
 for(const response of [
  {ok:false,status:401,json:async()=>({})},
  {ok:true,status:200,json:async()=>({data:{status:'HOLD_SCOPE_UNVERIFIED',verifiedRoles:[],actionAuthorized:false}})},
  {ok:true,status:200,json:async()=>({data:{status:'VERIFIED',verifiedRoles:['risk','release'],actionAuthorized:false}})},
  {ok:true,status:200,json:async()=>({data:{status:'VERIFIED',verifiedRoles:['risk'],actionAuthorized:true}})},
 ]){
  const context=await readVerifiedWorkflowContext({missionId:'mission-001',workPackageId:'package-001',fetchImpl:async()=>response});
  const result=routeHybridRequest({missionId:'mission-001',workPackageId:'package-001',verifiedContext:context,
   rankings:[{name:'minilm',matches:[{id:'r',role:'risk',score:1}]}]});
  assert.equal(result.status,'HOLD_SCOPE_UNVERIFIED');assert.equal(result.role,null);assert.equal(result.candidateRole,null);
 }
 assert.equal((await readVerifiedWorkflowContext({missionId:'bad',workPackageId:'package-001',fetchImpl:()=>{throw Error('must not fetch')}})).status,'HOLD_SCOPE_UNVERIFIED');
});
