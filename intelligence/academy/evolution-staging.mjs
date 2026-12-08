/** Hourly production admission of original synthetic teaching data only.
 * No model invocation, training claims, examination or execution promotion.
 */
import {createEvolutionEngine, EVOLUTION_ROLES} from '../evolution-engine.mjs';
import {nextAcademyTrainingBatch} from './evolution-training-source.mjs';

export async function runAcademyStagingCycle({r2Bucket,ownerId}={}){
  if(typeof r2Bucket?.get!=='function'||typeof r2Bucket?.put!=='function'){
    return Object.freeze({status:'HOLD_R2_UNAVAILABLE',checkpointSaved:false});
  }
  const engine=createEvolutionEngine({r2Bucket});
  await engine.restoreCheckpoint();
  const telemetry=engine.getDashboardTelemetry();
  const targetRole=EVOLUTION_ROLES[telemetry.schedulerTicks % EVOLUTION_ROLES.length];
  if(!targetRole)throw Error('ACADEMY_SCHEDULER_TICK_INVALID');
  return engine.runScheduledCycle({
    ownerId,targetRole,
    sampleGenerator:({role,remainingQuota})=>nextAcademyTrainingBatch({
      role,knownIds:engine.getTrainingSamples({role}).map(x=>x.id),
      limit:Math.min(8,remainingQuota)
    })
  });
}
