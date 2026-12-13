// Scenario-only constraint integration; frozen historical scenarios remain unchanged.
import enhanced from './factory-twin-enhanced-des-engine.mjs';
import {buildCorrectedScenarioParams} from './factory-twin-corrected-des-params.mjs';
const {runEventDrivenSimulation}=enhanced;
export const CONSTRAINED_CONFIGS=Object.freeze({
 NOMINAL_300_CONSTRAINED:Object.freeze({base:"NOMINAL_300",shiftHours:9,grossStarts:336,releaseDays:19}),
 QUALITY_STRESS_300_CONSTRAINED:Object.freeze({base:"QUALITY_STRESS_300",shiftHours:9.5,grossStarts:350,releaseDays:20})
});
export const ILLUSTRATIVE_BUFFER_CAPS=Object.freeze({COLD_STORAGE:32,PLY_CUTTING:24,KITTING:24,FRAME_LAYUP:16,FORK_LAYUP:16,FRAME_MOULDING:16,FORK_MOULDING:16,DEMOULDING:24,AUTOCLAVE:24,MACHINING:24,INSPECTION:24,SURFACE_PREP:24,PAINTING:32,DRYING:32,ASSEMBLY:32,DISPATCH:12});
export function buildEnhancedParams(id,seed=12345){
 const c=CONSTRAINED_CONFIGS[id];if(!c)throw Error('Unknown constrained scenario');
 const p=buildCorrectedScenarioParams(c.base,seed),g=c.grossStarts,d=c.releaseDays;
 p.shiftHours=c.shiftHours;p.grossStarts=g;
 p.dailyRelease=Array.from({length:p.workingDays},(_,i)=>i<d?Math.floor(g/d)+(i<g%d?1:0):0);
 p.bufferCapacity={...ILLUSTRATIVE_BUFFER_CAPS};p.transport={capacity:4,durationMin:2};
 p.scenarioBom={frameKit:1,forkKit:1,componentKit:1};p.openingInventory={frameKit:g,forkKit:g,componentKit:g};
 p.productVariants=["Road","Road","Gravel"];return p;
}
export function runEnhancedScenario(id,{runs=200,baseSeed=12345,target=300}={}){
 if(!Number.isSafeInteger(runs)||runs<1||runs>1000)throw Error("Invalid replication count");
 const results=Array.from({length:runs},(_,i)=>runEventDrivenSimulation({...buildEnhancedParams(id,baseSeed+i*104729),recordEvents:false}));
 if(results.some(x=>!x.conserved))throw Error("Conservation failure");
 const xs=results.map(x=>x.completedSaleableBicycles).sort((a,b)=>a-b),q=p=>xs[Math.floor((runs-1)*p)],hits=xs.filter(x=>x>=target).length;
 return {kind:"ENHANCED_DES_CONSTRAINED_SCENARIO",scenario:id,status:"SCENARIO",calibratedToPlant:false,physicalFactoryVerified:false,productionWriteAuthorized:false,actionAuthorized:false,productionReleaseAllowed:false,accepted:false,configuration:CONSTRAINED_CONFIGS[id],runs,target,p10Saleable:q(.1),p50Saleable:q(.5),p90Saleable:q(.9),hits,probabilityMeetingTargetPct:100*hits/runs,meetsProposed95PctObjective:hits/runs>=.95,conserved:true,maxUnadmitted:Math.max(...results.map(x=>x.unadmittedOrders)),maxBufferOccupancy:Object.fromEntries(Object.keys(ILLUSTRATIVE_BUFFER_CAPS).map(k=>[k,Math.max(...results.map(r=>r.peakBufferOccupancy[k]))])),sampleWip:results[0].wipCounts,limitations:["illustrative buffer capacities and transport resources","BOM reserved at admission, not released VYNDI engineering BOM","dedicated operator baseline, not calibrated roster","hypothetical maintenance and sampling","no physical or production qualification"]};
}
