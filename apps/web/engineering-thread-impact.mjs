import {patchInventory} from './engineering-thread.mjs';
import {buildCorrectedScenarioParams} from './factory-twin-corrected-des-params.mjs';
import {runEventDrivenSimulation} from './factory-twin-corrected-des-v2-engine.mjs';
const authority={productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false,calibratedToPlant:false};
const hold=reason=>({status:'HOLD',reason,...authority});
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const count=d=>patchInventory(d).reduce((n,p)=>n+p.plyCount,0);
export function runDesignChangeScenario(baseline,candidate,{grossStarts,minutesPerPly,component,scopeConfirmed,seed}={}){
 if(!baseline||!candidate||baseline.configurationId!==candidate.configurationId||baseline.size!==candidate.size)return hold('Compare the same configuration and size');
 if(baseline.productionAuthorized!==false||candidate.productionAuthorized!==false)return hold('Development snapshots required');
 if(scopeConfirmed!==true||!['FRAME','FORK'].includes(component))return hold('Confirm both snapshots cover exactly one selected component');
 if(!Number.isSafeInteger(grossStarts)||grossStarts<1||grossStarts>1000||!positive(minutesPerPly)||minutesPerPly>60||!Number.isSafeInteger(seed)||seed<0||seed>4294967295)return hold('Explicit bounded scenario inputs required');
 const p=buildCorrectedScenarioParams('BASELINE_8H',seed);
 p.grossStarts=grossStarts;p.recordEvents=false;
 const next=structuredClone(p),stage=component+'_LAYUP',base=p.stages.find(s=>s.stage===stage),changed=next.stages.find(s=>s.stage===stage);
 const deltaPlies=count(candidate)-count(baseline),deltaMinutes=deltaPlies*minutesPerPly;
 changed.baseDurationMin=base.baseDurationMin+deltaMinutes;
 if(!(changed.baseDurationMin>0&&changed.baseDurationMin<=1440))return hold('Candidate layup duration outside scenario bounds');
 const before=runEventDrivenSimulation(p),after=runEventDrivenSimulation(next);
 if(!before.conserved||!after.conserved)return hold('DES conservation failed');
 const project=r=>({
  finishedGenealogy:r.finishedGenealogy,transportCompletedLegs:r.transportCompletedLegs,
  transportPendingEnd:r.transportPendingEnd,resourceBlockedMinutes:r.resourceBlockedMinutes,
  busiest:Object.entries(r.resourceBusyMinutes).sort((a,b)=>b[1]-a[1])[0],
  completedSaleableBicycles:r.completedSaleableBicycles,grossStarts:r.grossStarts,conserved:r.conserved,wipCounts:r.wipCounts,resourceBusyMinutes:r.resourceBusyMinutes});
 return {status:'SCENARIO',configurationId:baseline.configurationId,size:baseline.size,baselineRevision:baseline.revision,baselinePlyRevision:baseline.plyRevision,candidateRevision:candidate.revision,candidatePlyRevision:candidate.plyRevision,stage,seed,workingDays:p.workingDays,shiftHours:p.shiftHours,availability:p.effectiveAvailability,baselineLayupMinutes:base.baseDurationMin,candidateLayupMinutes:changed.baseDurationMin,deltaPlies,deltaMinutes,targetSaleable:p.targetSaleable,baseline:project(before),candidate:project(after),saleableDelta:after.completedSaleableBicycles-before.completedSaleableBicycles,assumptions:'Same corrected DES baseline, same seed; only layup duration adjusted by declared incremental minutes per changed physical ply. No measured cycle, yield, quality, tooling or material-stock calibration.',...authority};
}
export function projectWorkInstructions(d){
 const rows=[];
 for(const patch of patchInventory(d)){
  const ps=d.plies.filter(p=>p.patchId===patch.patchId&&(p.side===patch.side||p.side==='BOTH'));
  const ordered=ps.every(p=>Number.isSafeInteger(p.layupOrder)&&p.layupOrder>0)&&new Set(ps.map(p=>p.layupOrder)).size===ps.length;
  const sorted=[...ps].sort((a,b)=>(a.layupOrder??Infinity)-(b.layupOrder??Infinity)),rank={OML:0,MID:1,IML:2};
  const verified=ordered&&sorted[0].surface==='OML'&&sorted.at(-1).surface==='IML'&&sorted.every((p,i)=>!i||rank[p.surface]>=rank[sorted[i-1].surface]);
  for(const p of sorted){
   const missing=[];
   if(!verified)missing.push('verifiedLayupOrder');
   for(const k of ['plyCutId','toolSide','layupDatum','termination'])if(typeof p[k]!=='string'||!p[k].trim())missing.push(k);
   for(const k of ['startStationMm','endStationMm','clockingDeg','overlapMm'])if(!Number.isFinite(p[k]))missing.push(k);
   if(Number.isFinite(p.startStationMm)&&Number.isFinite(p.endStationMm)&&p.endStationMm<p.startStationMm)missing.push('stationRange');
   rows.push({plyId:p.id,patchId:patch.patchId,side:patch.side,materialId:p.materialId,orientationDeg:p.orientationDeg,thicknessMm:p.thicknessMm,quantity:p.quantity,layupOrder:p.layupOrder,surface:p.surface,plyCutId:p.plyCutId??null,toolSide:p.toolSide??null,layupDatum:p.layupDatum??null,startStationMm:p.startStationMm??null,endStationMm:p.endStationMm??null,clockingDeg:p.clockingDeg??null,overlapMm:p.overlapMm??null,termination:p.termination??null,debulkAfter:p.debulkAfter??null,status:missing.length?'INCOMPLETE':'REVIEW_ONLY',missing});
  }
 }
 return {schema:'VAOS_DEVELOPMENT_WORK_INSTRUCTIONS_V1',configurationId:d.configurationId,revision:d.revision,plyRevision:d.plyRevision,size:d.size,rows,status:rows.length&&rows.every(r=>!r.missing.length)?'REVIEW_ONLY':'INCOMPLETE',...authority};
}
