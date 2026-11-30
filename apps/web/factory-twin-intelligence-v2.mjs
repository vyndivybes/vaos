import {FACTORY_ZONES} from './factory-twin-model.mjs';
export const FACTORY_SOURCE_BINDINGS=Object.freeze([
 {object:'MaterialLot',owner:'VYNDI OS Store 01',route:'InventoryItem',domain:'inventory'},
 {object:'WorkOrder',owner:'VYNDI OS MES',route:'ProductionJob',domain:'manufacturing'},
 {object:'EngineeringBaseline',owner:'VIBPE / VEDM engineering',route:'EngineeringBaseline',domain:'engineering'},
 {object:'QualityInspection',owner:'VYNDI OS QA',route:'Evidence',domain:'quality'},
 {object:'Asset',owner:'VYNDI OS maintenance',route:'Asset',domain:'maintenance'},
 {object:'PurchaseOrder',owner:'VYNDI OS procurement',route:'PurchaseOrder',domain:'procurement'},
 {object:'FinishedBicycle',owner:'VYNDI OS dispatch',route:'SalesOrder',domain:'dispatch'}
].map(x=>Object.freeze(x)));
export function projectFactoryThread(_packet=null){
 // Until the authenticated backend returns canonical signed bindings this is intentionally HOLD.
 return {status:'HOLD',verifiedRecords:0,source:'UNVERIFIED',
  sources:FACTORY_SOURCE_BINDINGS.map(x=>({...x,status:'SOURCE_UNVERIFIED',records:0})),
  authority:'READ_ONLY',productionWriteAuthorized:false,
  reason:'No independent signed factory-level MES, inventory, quality or PLM provenance qualified'};
}
const questionKind=q=>{
 const v=q.toLowerCase();
 if(/serial|revision|history|bom|design|traceab/.test(v))return 'GENEALOGY';
 if(/supplier|risk|procure|replenish|purchas/.test(v))return 'SUPPLY';
 if(/component|stock|shortage|material|prevent/.test(v))return 'MATERIAL';
 if(/delay|bottleneck|workstation|queue|slow/.test(v))return 'DELAY';
 if(/capacity|increase|100|what happens|simulate|output/.test(v))return 'CAPACITY';
 return 'OVERVIEW';
};
const nonnegativeInt=x=>Number.isSafeInteger(x)&&x>=0;
function validScenarioFlow(flow){
 return flow?.status==='SCENARIO'&&flow.kind==='SIMULATED_FLOW'&&flow.source==='USER_HYPOTHETICAL_INPUT'&&flow.readOnly===true&&flow.productionWriteAuthorized===false&&flow.physicalFactoryVerified===false&&
  [flow.completedPerShift,flow.releasedKits,flow.wipAtShiftEnd,flow.projectedMonthlyFinished,flow.monthlyShortage].every(nonnegativeInt)&&
  flow.completedPerShift+flow.wipAtShiftEnd===flow.releasedKits&&Number.isSafeInteger(flow.input?.workingDays)&&flow.input.workingDays>=1&&flow.input.workingDays<=31&&
  flow.projectedMonthlyFinished===flow.completedPerShift*flow.input.workingDays&&['MATERIAL','STAGE'].includes(flow.constraint?.type)&&typeof flow.constraint.description==='string'&&flow.constraint.description.trim().length>0;
}
export function createFactoryInvestigation({question='',zoneId='production',flow=null}={}){
 const valid=validScenarioFlow(flow);
 const zone=FACTORY_ZONES.find(z=>z.id===zoneId);
 const kind=questionKind(String(question).slice(0,700));
 const base={kind,status:valid?'SCENARIO':'HOLD',authority:'ADVISORY_ONLY',
  source:'SIMULATED_INPUTS',zone:zone?.name||'Unverified zone',confidence:'MODEL_ONLY',
  actionsExecuted:0,evidence:[],productionWriteAuthorized:false};
 if(!zone)return {...base,status:'HOLD',answer:'Unknown factory zone; select a known conceptual zone before interpreting the scenario.'};
 if(kind==='GENEALOGY')return {...base,status:'HOLD',answer:'Verified serial, engineering revision and quality history not available. Connect and qualify the VYNDI OS signed digital thread before showing a bicycle-specific answer.'};
 if(!valid)return {...base,status:'HOLD',answer:'Simulation inputs invalid or missing; no factory operational conclusion is available.'};
 if(kind==='SUPPLY')return {...base,answer:'The current model does not identify qualified suppliers or contractual risk. Complete material kits released: '+flow.releasedKits+'. Any replenishment is draft-only and needs founder approval.'};
 if(kind==='MATERIAL')return {...base,answer:'Material availability is a hypothetical input. '+flow.releasedKits+' complete kits can be released; '+flow.completedPerShift+' bicycles finish within the modeled shift. The stock inputs are hypothetical.'};
 if(kind==='DELAY')return {...base,answer:'Modeled constraint: '+flow.constraint.description+'. '+flow.completedPerShift+' bicycles complete within the shift and '+flow.wipAtShiftEnd+' kits remain in process. No live workstation events are connected.'};
 if(kind==='CAPACITY')return {...base,answer:'With these hypothetical resources and stock limits, '+flow.completedPerShift+' bicycles finish per shift and '+flow.projectedMonthlyFinished+' over '+flow.input.workingDays+' repeated modeled shifts. Demand shortfall: '+flow.monthlyShortage+'. Change the scenario inputs to test another target.'};
 return {...base,answer:'Scenario production: '+flow.completedPerShift+' finished, '+flow.wipAtShiftEnd+' WIP, '+flow.releasedKits+' complete kits released. Physical factory records remain unverified.'};
}
export function buildFounderDraft(request='',flow=null){
 const note=String(request).slice(0,500);
 return {status:'DRAFT_AWAITING_FOUNDER',kind:'PREPARE_ONLY',
  message:'Draft request: '+note+'. '+(validScenarioFlow(flow)?'Modeled bottleneck: '+flow.constraint.description+'.':'No validated simulation.'),
  purchaseIssued:false,messageSent:false,productionWriteAuthorized:false,
  requiredApproval:'EXPLICIT_FOUNDER_APPROVAL'};
}
