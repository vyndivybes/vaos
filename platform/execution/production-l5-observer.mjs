/**
 * One hourly, bounded production observation independent of the physical
 * manufacturing mission lifecycle. All business writes are excluded.
 *
 * Authorization is checked twice: against persisted roster/contract here,
 * then by VAOS durable policy when the idempotent intent is proposed.
 */
export const PRODUCTION_OBSERVATION_ACTION = 'PRODUCTION.OBSERVE_WIP';
const ID_PATTERN = /^VAOS-[A-Z0-9-]{8,90}$/;
function validSignedReadEvidence(value, sourceContentSha256) {
  const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
  const timestamp=x=>typeof x==='string'&&/^\d{13}$/.test(x);
  const first=value?.firstRead,second=value?.secondRead;
  return value?.schemaVersion==='VAOS_L5_SIGNED_READ_PAIR_V1'
    &&timestamp(first?.timestamp)&&timestamp(second?.timestamp)
    &&hash(first?.nonceSha256)&&hash(second?.nonceSha256)
    &&first.nonceSha256!==second.nonceSha256
    &&hash(first?.bodySha256)&&hash(second?.bodySha256)&&first.bodySha256===second.bodySha256
    &&value.sourceContentSha256===sourceContentSha256;
}

const HOLD = (reason) => ({status:'HOLD',actionType:PRODUCTION_OBSERVATION_ACTION,reason});

export async function runProductionReadOnlyObservation({
  controlService, executionEngine, mode, now = () => new Date(),
  missionId = 'VAOS-CARBON-FRAME-S-20261010',
} = {}) {
  // Existing opt-in control: "shadow-v1" assesses the already-authorized
  // workforce contract without creating an intent or observing production.
  // The operational "read-only-v1" path below retains all existing controls.
  const selectedMode=typeof mode==='function'?mode():null;
  if(!['read-only-v1','shadow-v1'].includes(selectedMode))return HOLD('PRODUCTION_MONITOR_DISABLED');
  if(!controlService || typeof controlService.snapshot!=='function'
    || (selectedMode==='read-only-v1'&&(
      typeof controlService.proposeIntent!=='function'
      ||typeof executionEngine?.processProductionObservation!=='function')))
    return HOLD('PRODUCTION_MONITOR_PORT_MISSING');
  if(!ID_PATTERN.test(missionId)) return HOLD('PRODUCTION_MONITOR_MISSION_ID_INVALID');
  try {
    const snapshot=await controlService.snapshot();
    const employees=snapshot?.workforce?.digitalEmployees;
    const contracts=snapshot?.workforce?.responsibilityContracts
      || snapshot?.responsibilityContracts;
    if(!Array.isArray(employees)||!Array.isArray(contracts)) return HOLD('PRODUCTION_MONITOR_SNAPSHOT_INVALID');
    const owner=employees.find(x=>x.id==='production');
    const verifier=employees.find(x=>x.id==='qa');
    const contract=contracts.find(x=>x.id===owner?.responsibilityContractId);
    if(owner?.status!=='ACTIVE'||owner?.qualificationLevel<3
      ||owner?.capabilities?.[PRODUCTION_OBSERVATION_ACTION]!==5
      ||verifier?.status!=='ACTIVE'||verifier?.qualificationLevel<3
      ||!contract||!Array.isArray(contract.autonomousActions)
      ||!contract.autonomousActions.includes(PRODUCTION_OBSERVATION_ACTION)
      ||contract.prohibitedActions?.includes(PRODUCTION_OBSERVATION_ACTION)
      ||contract.approvalRequiredActions?.includes(PRODUCTION_OBSERVATION_ACTION)) {
      return HOLD('PRODUCTION_MONITOR_AUTHORITY_OR_QUALIFICATION_DENIED');
    }
    const stamp=now();
    if(!(stamp instanceof Date)||!Number.isFinite(stamp.valueOf())) return HOLD('PRODUCTION_MONITOR_CLOCK_INVALID');
    const hourlyStamp=new Date(stamp);
    hourlyStamp.setUTCMinutes(0,0,0);
    if(selectedMode==='shadow-v1'){
      if(mode()!=='shadow-v1')return HOLD('PRODUCTION_MONITOR_STOPPED');
      // Shadow is a reversible zero-write readiness observation. It does not
      // perform a signed VYNDI read, qualify a source, or authorize L5 effects.
      return {status:'SHADOW_READY',actionType:PRODUCTION_OBSERVATION_ACTION,
        hour:hourlyStamp.toISOString(),canaryMode:'shadow-v1',
        activeObserver:false,sourceReadPerformed:false,
        actualObservationVerified:false,businessWrites:false};
    }
    const idempotencyKey=`vaos-production-l5:${hourlyStamp.toISOString()}`;
    if(mode()!=='read-only-v1') return HOLD('PRODUCTION_MONITOR_STOPPED');
    const proposed=await controlService.proposeIntent({
      idempotencyKey,agentId:'production',actionType:PRODUCTION_OBSERVATION_ACTION,
      risk:'low',reason:'Qualified unattended production WIP read-only observation',
      payload:{missionId,limit:50,monitoringScope:'PRODUCTION_L5_READ_ONLY_V1'},
      actor:'vaos-scheduled-production-observer',
    });
    if(proposed?.status==='EXECUTED') {
      // Previously recorded by the durable intent ledger. Do not report this
      // as a fresh independent signed source read from this invocation.
      return {status:'ALREADY_OBSERVED',actionType:PRODUCTION_OBSERVATION_ACTION,
        hour:hourlyStamp.toISOString(),businessWrites:false,
        freshReadbackVerified:false,evidence:'PERSISTED_INTENT_STATUS_ONLY'};
    }
    if(proposed?.status!=='AUTHORIZED') return HOLD('PRODUCTION_MONITOR_POLICY_NOT_AUTHORIZED');
    if(mode()!=='read-only-v1') return HOLD('PRODUCTION_MONITOR_STOPPED');
    const result=await executionEngine.processProductionObservation({idempotencyKey});
    if(!['SUCCEEDED','REPLAY'].includes(result?.status)) return HOLD('PRODUCTION_MONITOR_EXECUTION_NOT_VERIFIED');
    const receipt=result?.observationReceipt;
    const valid=receipt?.schemaVersion==='VAOS_L5_SCOPED_OBSERVATION_RECEIPT_V1'
      &&typeof result.jobId==='string'&&result.jobId.length>0
      &&receipt.jobId===result.jobId
      &&typeof receipt.intentId==='string'&&receipt.intentId.length>0
      &&receipt.idempotencyKey===idempotencyKey
      &&receipt.actionType===PRODUCTION_OBSERVATION_ACTION
      &&receipt.adapterId==='vyndi.read-bridge.v1'
      &&receipt.sourceAuthority==='getProductionJobCards'
      &&/^[a-f0-9]{64}$/.test(receipt.sourceContentSha256||'')
      &&receipt.independentlyReRead===true
      &&validSignedReadEvidence(receipt.signedReadEvidence,receipt.sourceContentSha256)
      &&Number.isInteger(receipt.observedRows)&&receipt.observedRows>=0
      &&receipt.verified===true
      &&receipt.businessWrites===false;
    if(!valid)return HOLD('PRODUCTION_MONITOR_EXECUTION_NOT_VERIFIED');
    return {status:'PASS',actionType:PRODUCTION_OBSERVATION_ACTION,
      hour:hourlyStamp.toISOString(),executionJobId:receipt.jobId,
      intentId:receipt.intentId,sourceContentSha256:receipt.sourceContentSha256,
      observedRows:receipt.observedRows,evidence:'TWO_SIGNED_SOURCE_READS',
      businessWrites:false};
  } catch {
    // Intent/queue outcome can be unknown after a transport failure;
    // the same hourly key is safe to reconcile but never blind-write.
    return HOLD('PRODUCTION_MONITOR_UNCERTAIN_INSPECT_EVIDENCE');
  }
}
