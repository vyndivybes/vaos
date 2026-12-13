import base from './factory-twin-corrected-des.mjs';
import constrained from './factory-twin-enhanced-des-engine.mjs';
import {buildCorrectedScenarioParams} from './factory-twin-corrected-des-params.mjs';
import {buildEnhancedParams,CONSTRAINED_CONFIGS} from './factory-twin-enhanced-scenarios.mjs';

export function compareRun(id,index){
 if(!Object.hasOwn(CONSTRAINED_CONFIGS,id)||!Number.isInteger(index)||index<0||index>=200)throw Error('Invalid case');
 const seed=12345+index*104729;
 const a=buildCorrectedScenarioParams(CONSTRAINED_CONFIGS[id].base,seed);
 const b=buildEnhancedParams(id,seed);
 for(const key of ['seed','grossStarts','workingDays','shiftHours','effectiveAvailability','yieldRate','stages','equipment','operators','frameMouldCount','forkMouldCount']){
  if(JSON.stringify(a[key])!==JSON.stringify(b[key]))throw Error('Unmatched inputs');
 }
 return [[base,a],[constrained,b]].map(([engine,p])=>{
  const r=engine.runEventDrivenSimulation(p);
  const n=r.completedSaleableBicycles;
  if(!r.conserved||!Number.isSafeInteger(n)||n<0||n>p.grossStarts)throw Error('Invalid flow');
  return n;
 });
}

export async function compareScenarios(report,active){
 for(const [id,c] of Object.entries(CONSTRAINED_CONFIGS)){
  const rows=[];
  for(let i=0;i<20;i++){
   if(!active())return;
   rows.push(compareRun(id,i));
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  const summary=[0,1].map(k=>{
   const values=rows.map(row=>row[k]).sort((a,b)=>a-b);
   return 'P50 '+values[9]+' · '+values.filter(v=>v>=300).length+'/20 at target';
  });
  if(active())report(c.base+' · '+c.shiftHours+' h · '+c.grossStarts+' starts · '+c.releaseDays+' constrained release days. Corrected '+summary[0]+'. Constrained '+summary[1]+'.');
 }
}
