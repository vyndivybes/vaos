import {ROLE_PROMPTS} from './role-router.mjs';

const KNOWN_ROLES=new Set(Object.keys(ROLE_PROMPTS));
const TRUSTED_CONTEXTS=new WeakSet();
const missionPattern=/^[A-Za-z0-9][A-Za-z0-9._:-]{3,95}$/;
const packagePattern=/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/;
const hold=(reason='WORKFLOW_SCOPE_UNAVAILABLE')=>Object.freeze({status:'HOLD_SCOPE_UNVERIFIED',reason,verifiedRoles:[],actionAuthorized:false});

function checkedRankings(sources,k){
 if(!Array.isArray(sources)||sources.length>5||!Number.isSafeInteger(k)||k<10||k>100)throw Error('HYBRID_RANKINGS_INVALID');
 const byRole=new Map();
 for(const source of sources){
  if(!source||typeof source.name!=='string'||!source.name.trim()||source.name.length>40
      ||!Array.isArray(source.matches)||source.matches.length>100)throw Error('HYBRID_SOURCE_INVALID');
  const weight=source.weight??1;
  if(typeof weight!=='number'||!Number.isFinite(weight)||weight<=0||weight>10)throw Error('HYBRID_WEIGHT_INVALID');
  const matches=source.matches.map((match,index)=>{
   if(!match||typeof match.id!=='string'||!match.id||typeof match.role!=='string'||!KNOWN_ROLES.has(match.role)
       ||(match.score!==undefined&&(typeof match.score!=='number'||!Number.isFinite(match.score))))throw Error('HYBRID_MATCH_INVALID');
   return {...match,index};
  });
  if(matches.length&&matches.every(match=>Number.isFinite(match.score)))matches.sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  const firstByRole=new Map();
  for(const match of matches){
   if(!firstByRole.has(match.role))firstByRole.set(match.role,match);
  }
  [...firstByRole.entries()].forEach(([role,match],index)=>{
   const candidate=byRole.get(role)??{role,score:0,sources:[],citations:[]};
   candidate.score+=weight/(k+index+1);
   candidate.sources.push(source.name);
   candidate.citations.push({id:match.id,role,source:source.name,score:match.score??null,rank:index+1});
   byRole.set(role,candidate);
  });
 }
 const rankedRoles=[...byRole.values()].map(candidate=>({...candidate,sources:[...new Set(candidate.sources)]}))
  .sort((a,b)=>b.score-a.score||a.role.localeCompare(b.role));
 return {method:'RECIPROCAL_RANK_FUSION_BY_ROLE',rrfK:k,rankedRoles};
}

export function fuseRoleRankings(sources,{rrfK=60}={}){
 return checkedRankings(sources,rrfK);
}

/** Build role scope only from the authenticated, same-origin persisted-workflow response. */
export async function readVerifiedWorkflowContext({missionId,workPackageId,fetchImpl=globalThis.fetch}={}){
 if(!missionPattern.test(missionId??'')||!packagePattern.test(workPackageId??'')||typeof fetchImpl!=='function')return hold('WORKFLOW_SCOPE_INPUT_INVALID');
 const query=new URLSearchParams({missionId,view:'academy-scope',workPackageId});
 try{
  const response=await fetchImpl(`/api/missions?${query.toString()}`,{
   method:'GET',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'},
  });
  if(!response?.ok||response.status!==200)return hold('WORKFLOW_SCOPE_READ_FAILED');
  const data=(await response.json())?.data;
  if(data?.status!=='VERIFIED'||data.actionAuthorized!==false||!Array.isArray(data.verifiedRoles)
      ||data.verifiedRoles.length!==1||!KNOWN_ROLES.has(data.verifiedRoles[0]))return hold('WORKFLOW_SCOPE_CONFLICT_OR_MISSING');
  const context=Object.freeze({missionId,workPackageId,status:'VERIFIED',verifiedRoles:Object.freeze([data.verifiedRoles[0]]),
   source:'PERSISTED_WORKFLOW_OWNER',actionAuthorized:false});
  TRUSTED_CONTEXTS.add(context);
  return context;
 }catch{return hold('WORKFLOW_SCOPE_READ_FAILED');}
}

/** Fusion proposes only shadow candidates. Persisted unique ownership is a constraint, never action authority. */
export function routeHybridRequest(input={}){
 const {missionId,workPackageId,rankings=[],rrfK=60,minimumScore=0.025,minimumMargin=0.004}=input;
 const fused=checkedRankings(rankings,rrfK);
 if(typeof minimumScore!=='number'||!Number.isFinite(minimumScore)||minimumScore<0
    ||typeof minimumMargin!=='number'||!Number.isFinite(minimumMargin)||minimumMargin<0)throw Error('HYBRID_POLICY_INVALID');

 if(Object.prototype.hasOwnProperty.call(input,'verifiedContext')){
  const context=input.verifiedContext;
  if(!context||!TRUSTED_CONTEXTS.has(context)||context.missionId!==missionId||context.workPackageId!==workPackageId
      ||context.status!=='VERIFIED'||context.actionAuthorized!==false||context.verifiedRoles.length!==1)
   return {status:'HOLD_SCOPE_UNVERIFIED',role:null,candidateRole:null,evidence:[],actionAuthorized:false,dispatchAuthorized:false,readOnly:true};
  const role=context.verifiedRoles[0];
  const evidence=fused.rankedRoles.find(item=>item.role===role)?.citations??[];
  return {status:'VERIFIED_OWNER_CONTEXT',role,candidateRole:null,selectionSource:context.source,evidence,
   retrievalMatched:evidence.length>0,actionAuthorized:false,dispatchAuthorized:false,readOnly:true};
 }

 const [best,second]=fused.rankedRoles;
 const margin=best?best.score-(second?.score??0):0;
 const candidate=best&&best.score>=minimumScore&&margin>=minimumMargin?best:null;
 return {status:candidate?'SHADOW_CANDIDATE':'REVIEW_REQUIRED',role:null,candidateRole:candidate?.role??null,
  score:candidate?.score??0,margin:candidate?margin:0,citations:candidate?.citations??[],
  method:fused.method,actionAuthorized:false,dispatchAuthorized:false,readOnly:true,
  independentQualification:false};
}

export {KNOWN_ROLES};
