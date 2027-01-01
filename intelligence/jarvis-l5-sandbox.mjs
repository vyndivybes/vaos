/** Pure, isolated L5 decision-cycle rehearsal. No network, storage, model, or business executor. */
import {VYNDI_BRIDGE_ROUTES,VYNDI_BRIDGE_ROUTE_STATE} from '../packages/contracts/vyndi-write-bridge.mjs';
import {evaluateActionPolicy,POLICY_DECISION} from '../platform/runtime/policy-engine.mjs';

export function runJarvisL5Sandbox(){
 const routes=VYNDI_BRIDGE_ROUTES;
 const prepared=routes.filter(r=>r.state===VYNDI_BRIDGE_ROUTE_STATE.WRITE_PREPARED);
 const enabledWrites=routes.filter(r=>r.state===VYNDI_BRIDGE_ROUTE_STATE.WRITE_READY);
 const readReady=routes.filter(r=>r.state===VYNDI_BRIDGE_ROUTE_STATE.READ_READY);
 // Reads may grow with approved read-only routes; mutation surface stays pinned at 15 (1 ready + 14 prepared).
 const mutations=routes.filter(r=>r.effectClass==='mutation');
 if(routes.length!==readReady.length+mutations.length||readReady.length<15||readReady.some(r=>r.effectClass!=='read')
   ||mutations.length!==15||enabledWrites.length!==1||(prepared.length+enabledWrites.length)!==15
   ||prepared.some(r=>r.executionEnabled||r.effectClass!=='mutation'))
  throw Error('SANDBOX_CONTRACT_DRIFT');
 // The local journal is destroyed on return; there is no shared state or external adapter.
 const journal=[];
 for(const r of prepared){
  const policy=evaluateActionPolicy({actionType:r.actionType,authority:5});
  if(policy.decision!==POLICY_DECISION.PREPARE_ONLY)
   throw Error('SANDBOX_UNEXPECTED_PRODUCTION_POLICY:'+r.actionType);
  journal.push(Object.freeze({
   actionType:r.actionType,employeeId:r.employeeId,
   policyDecision:policy.decision,
   simulatedDecision:'SIMULATED_IN_MEMORY',
   productionExecutionEnabled:false,productionAuthorityGranted:false,
   syntheticEvidence:'CONTRACT_ONLY_NO_BUSINESS_RECORDS'
  }));
 }
 return Object.freeze({
  schemaVersion:'VAOS_JARVIS_L5_SANDBOX_V1',status:'SIMULATION_COMPLETE',
  mode:'ISOLATED_IN_MEMORY',authorityLevel:'L5_SIMULATED',
  routeCount:routes.length,readReady:readReady.length,
  simulatedMutations:journal.length,productionMutations:0,
  externalCalls:0,inferenceCalls:0,persistedRecords:0,
  sourceAuthorityVerified:false,productionWriteAuthorized:false,
  actions:Object.freeze(journal),
  explanation:'All prepared write routes were rehearsed locally. No enterprise record, approval, secret, provider, model or external system was touched.'
 });
}
