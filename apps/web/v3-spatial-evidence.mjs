// Shared canonical scenario evidence; no OT, machine qualification or physical actuals.
import {COMMAND_FACILITIES} from './factory-command-v5-facilities.mjs';
import {CONSTRAINED_300_EVIDENCE} from './factory-twin-constrained-evidence.mjs';
export const V3_FACTORY_WAYPOINTS=Object.freeze({prepreg:'prepreg-laser',autoclave:'curing',cnc:'frame-dressing',overview:'overview'});
if(Object.values(V3_FACTORY_WAYPOINTS).some(id=>id!=='overview'&&!COMMAND_FACILITIES.some(r=>r.id===id)))throw Error('V3_FACTORY_WAYPOINT_INVALID');
export function projectV3FactoryScenario(){
 const e=CONSTRAINED_300_EVIDENCE;
 if(e.status!=='SCENARIO'||e.productionWriteAuthorized!==false||e.calibratedToPlant!==false||e.operationalAcceptanceGranted!==false)throw Error('V3_FACTORY_EVIDENCE_INVALID');
 return {status:'SCENARIO',target:300,physicalActual:null,utilization:null,oee:null,productionWriteAuthorized:false,
  rows:e.results.map(r=>({id:r.id,label:r.id==='NOMINAL_300_CONSTRAINED'?'Nominal constrained':'Quality-stress constrained',
   runs:r.runs,low:r.p10,median:r.p50,high:r.p90,hits:r.hits,reliability:r.probabilityMeetingTargetPct}))};
}
