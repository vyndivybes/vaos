/** Deterministic local Academy curriculum admission. No provider calls.
 * Only the existing original synthetic TRAIN split may enter this path.
 * These samples are not independent examination evidence or trained weights.
 */
import {buildAcademyPilot, ACADEMY_VERSION} from './dataset.mjs';
export const ACADEMY_PILOT_SOURCE='academy-pilot-v1';
const DOMAINS={
  cognitive:'cross_department_decision',agentic:'corporate_governance',
  enterprise:'finance_accounting',engineering:'carbon_composites_engineering',
  spatial:'factory_twin_spatial',multimodal:'multimodal_intelligence',
  digitaltwin:'industrial_engineering_production',predictive:'maintenance_reliability',
  voice:'multimodal_intelligence',security:'corporate_governance',recovery:'corporate_governance'
};
const ENTERPRISE_DOMAINS={procurement:'procurement_supply_chain',inventory:'procurement_supply_chain',
  commercial:'cross_department_decision',people:'corporate_governance',finance:'finance_accounting'};
let fixtures;
function corpus(){
  if(!fixtures){
    fixtures=new Map();
    for(const row of buildAcademyPilot()){
      if(row.split!=='train'||row.synthetic!==true||row.independentHoldout!==false||row.productionEffectsAuthorized!==false)continue;
      const id=ACADEMY_PILOT_SOURCE+':'+row.id;
      const domain=row.family==='enterprise'?(ENTERPRISE_DOMAINS[row.role]||DOMAINS.enterprise):
        row.role==='qa'?'quality_assurance_capa':DOMAINS[row.family];
      if(!domain)continue;
      fixtures.set(id,Object.freeze({id,role:row.role,domain,scenario:row.instruction+'\n'+JSON.stringify(row.input),
        classification:'SYNTHETIC',expectedOutcome:row.expected,
        rubric:Object.freeze({kind:'EXACT_STRUCTURED_DEVELOPMENT_FIXTURE',independentHoldout:false}),
        provenance:Object.freeze({source:ACADEMY_PILOT_SOURCE,fixtureId:row.id,independentHoldout:false,productionEffectsAuthorized:false}),
        datasetVersion:ACADEMY_VERSION,split:'train'}));
    }
  }
  return fixtures;
}
export function academyTrainingFixture(id){
  const fixture=corpus().get(id);
  // Return a detached copy: callers must not mutate the canonical corpus.
  return fixture?JSON.parse(JSON.stringify(fixture)):null;
}
export function isAcademyTrainingFixture(sample){
  const expected=academyTrainingFixture(sample?.id);
  return Boolean(expected&&Object.keys(expected).every(key=>JSON.stringify(expected[key])===JSON.stringify(sample[key])));
}
export function nextAcademyTrainingBatch({role,knownIds=[],limit=8}={}){
  if(!Number.isSafeInteger(limit)||limit<0||limit>8||!Array.isArray(knownIds))throw Error('ACADEMY_STAGE_BATCH_INVALID');
  const known=new Set(knownIds);
  return [...corpus().values()].filter(x=>x.role===role&&!known.has(x.id)).slice(0,limit).map(x=>academyTrainingFixture(x.id));
}
