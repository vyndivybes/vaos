import {MONTHLY_TARGET_SALEABLE} from './factory-twin-capacity-balance.mjs';
export function describeDemand(e,capacity){
 if(!['OBSERVED','PLANNED'].includes(e?.status)||!e.outlook)return 'Current approved demand unavailable. Read signed sales evidence again.';
 const {month,units,scenario,next,complete,end}=e.outlook;
 const lines=[month+' · approved '+scenario+' plan '+units+' units · revision '+e.planRevision,
  'Factory target '+MONTHLY_TARGET_SALEABLE+' · target minus plan '+(MONTHLY_TARGET_SALEABLE-units)+' units'];
 if(units===0)lines.push('Zero planned demand. The factory target is a planning scenario, not a production order.');
 if(capacity!==null)lines.push('Simulated median minus plan '+(capacity-units)+' units');
 lines.push(!complete?'Future demand incomplete':next?'Next positive plan '+next.month+' · '+next.units+' units':'No later positive demand through '+end);
 lines.push(e.status==='OBSERVED'?'Latest closed sales '+e.month+' · '+e.closedSalesUnits+' units · variance '+e.varianceUnits+' against that month’s plan':'Closed sales unavailable');
 return lines.join(' · ');
}
