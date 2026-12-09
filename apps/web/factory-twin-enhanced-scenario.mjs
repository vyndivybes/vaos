// Reproducible constrained scenarios. Frozen G01 remains unchanged.
import enhanced from './factory-twin-enhanced-des-engine.mjs';
import {buildCorrectedScenarioParams} from './factory-twin-corrected-des-scenario.mjs';
export const ENHANCED_BUFFER_CAPACITY = Object.freeze({
  "COLD_STORAGE": 40,
  "PLY_CUTTING": 24,
  "KITTING": 24,
  "FRAME_LAYUP": 16,
  "FORK_LAYUP": 16,
  "FRAME_MOULDING": 16,
  "FORK_MOULDING": 16,
  "DEMOULDING": 24,
  "AUTOCLAVE": 24,
  "MACHINING": 24,
  "INSPECTION": 24,
  "SURFACE_PREP": 24,
  "PAINTING": 32,
  "DRYING": 32,
  "ASSEMBLY": 32,
  "DISPATCH": 12
});
export function buildEnhancedScenarioParams(id,seed=912345) {
  if (!['NOMINAL_300_CONSTRAINED','QUALITY_STRESS_300_CONSTRAINED'].includes(id)) throw new Error('Unknown enhanced scenario');
  const stress=id==='QUALITY_STRESS_300_CONSTRAINED', grossStarts=stress?365:350;
  const p=buildCorrectedScenarioParams(stress?'QUALITY_STRESS_300':'NOMINAL_300',seed);
  return {...p,grossStarts,shiftHours:9.5,recordEvents:false,dailyRelease:Array.from({length:22},(_,d)=>d<21?Math.floor(grossStarts/21)+(d<grossStarts%21?1:0):0),bufferCapacity:{...ENHANCED_BUFFER_CAPACITY},transport:{capacity:4,durationMin:2},scenarioBom:{frameKit:1,forkKit:1,componentKit:1},openingInventory:{frameKit:grossStarts,forkKit:grossStarts,componentKit:grossStarts},productVariants:['Road','Road','Gravel']};
}
export function runEnhancedScenarioMonteCarlo(id,{runs=200,baseSeed=912345,stride=104729}={}) {
  if(!Number.isSafeInteger(runs)||runs<1||runs>500||!Number.isSafeInteger(baseSeed)||!Number.isSafeInteger(stride)||stride<1)throw new Error('Invalid replications');
  const rs=Array.from({length:runs},(_,i)=>enhanced.runEventDrivenSimulation(buildEnhancedScenarioParams(id,baseSeed+i*stride)));
  if(rs.some(r=>!r.conserved))throw new Error('Conservation failure');
  const outputs=rs.map(r=>r.completedSaleableBicycles),xs=outputs.slice().sort((a,b)=>a-b),pct=q=>xs[Math.floor(q*(xs.length-1))],hits=xs.filter(x=>x>=300).length;
  return {id,runs,baseSeed,stride,outputs,p10:pct(.1),p50:pct(.5),p90:pct(.9),hits,empiricalReliability:hits/runs,conserved:true,allAdmitted:rs.every(r=>r.unadmittedOrders===0),status:'SCENARIO_ONLY',calibratedToPlant:false,physicalFactoryVerified:false,productionWriteAuthorized:false,accepted:false};
}
