import { createMissionConsumer } from './mission-consumer.mjs';

function bounded(value) {
  if (!Number.isInteger(value) || value < 1 || value > 8) {
    throw new Error('MISSION_SWEEP_LIMIT_INVALID');
  }
  return value;
}

/**
 * Bounded, restart-safe sweep. One failure is isolated and surfaced.
 * Only the mission consumer's explicitly allowlisted read-only jobs execute.
 */
export async function runScheduledMissionSweep({
  service,
  maxMissions = 4,
  maxHandoffs = 4,
  readDepartment,
  createConsumer = ({ service: instance, readDepartment: reader }) => createMissionConsumer({ service: instance, readDepartment: reader }),
} = {}) {
  if (!service || typeof service.listRunnableMissions !== 'function'
      || typeof service.dispatchMission !== 'function') {
    throw new Error('MISSION_SWEEP_SERVICE_REQUIRED');
  }
  const limit = bounded(maxMissions);
  const handoffLimit = bounded(maxHandoffs);
  const discovered = await service.listRunnableMissions({ limit });
  if (!discovered || !Array.isArray(discovered.missionIds)
      || discovered.missionIds.length > limit
      || discovered.missionIds.some((id) => typeof id !== 'string' || !id.trim())) {
    throw new Error('MISSION_QUEUE_INVALID');
  }
  if (new Set(discovered.missionIds).size !== discovered.missionIds.length) {
    throw new Error('MISSION_QUEUE_DUPLICATE');
  }
  const consumer = createConsumer({ service, readDepartment });
  let processed = 0, submitted = 0, verified = 0, returned = 0, preparedForClosure = 0;
  const failures = [];

  for (const missionId of discovered.missionIds) {
    try {
      const consumed = await consumer.consume(missionId, { maxHandoffs: handoffLimit });
      if(!consumed||!Number.isInteger(consumed.submitted)||consumed.submitted<0||consumed.submitted>handoffLimit||
         !Number.isInteger(consumed.returned??0)||(consumed.returned??0)<0||(consumed.returned??0)>handoffLimit)
        throw Error('MISSION_CONSUME_RECEIPT_INVALID');
      submitted += consumed.submitted;
      returned += consumed.returned||0;
      if(consumed.returned>0){
        failures.push({missionId,code:'MISSION_CORRECTION_REQUIRED'});
        continue;
      }
      const reviewed = await consumer.review(missionId, { maxHandoffs: handoffLimit });
      if(!reviewed||!Number.isInteger(reviewed.verified)||reviewed.verified<0||reviewed.verified>handoffLimit||
         !Number.isInteger(reviewed.returned??0)||(reviewed.returned??0)<0||(reviewed.returned??0)>handoffLimit)
        throw Error('MISSION_REVIEW_RECEIPT_INVALID');
      verified += reviewed.verified;
      returned += reviewed.returned||0;
      if(reviewed.returned>0){
        failures.push({missionId,code:'MISSION_CORRECTION_REQUIRED'});
        continue;
      }
      // Dispatch is assignment only. No domain effects or approval bypass.
      await service.dispatchMission(missionId, { maxAssignments: handoffLimit });
      if (typeof service.snapshot === 'function' && typeof service.prepareMissionClosure === 'function') {
        const current = await service.snapshot(missionId);
        if(current?.mission?.id!==missionId)throw Error('MISSION_CLOSURE_SCOPE_INVALID');
        if (current?.mission?.status === 'ACTIVE' && current?.metrics?.readyForClosure === true) {
          const receipt=await service.prepareMissionClosure(missionId);
          if(receipt?.missionId!==missionId||receipt.status!=='READY_FOR_CLOSURE'||
            !['PREPARED','REPLAY'].includes(receipt.outcome)||
            (receipt.outcome==='PREPARED'&&receipt.requiresHumanApproval!==true))
            throw Error('MISSION_CLOSURE_RECEIPT_INVALID');
          preparedForClosure += 1;
        }
      }
      processed += 1;
    } catch {
      failures.push({
        missionId,
        code: 'MISSION_SWEEP_RECONCILIATION_REQUIRED',
      });
    }
  }
  return {
    processed,
    submitted,
    verified,
    returned,
    preparedForClosure,
    failures,
  };
}
