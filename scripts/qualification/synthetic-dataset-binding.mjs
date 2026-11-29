import {createSandboxInterface} from './synthetic-interface.mjs';
export function bindSyntheticDataset(fixture){
 if(fixture?.provenance!=='SYNTHETIC_TEST_ONLY'||!Array.isArray(fixture.domains?.quality_inspections))throw Error('SYNTHETIC_DATASET_INVALID');
 const quality=fixture.domains.quality_inspections.map(row=>{
  if(row?.provenance!=='SYNTHETIC_TEST_ONLY'||!['PASS','REJECT'].includes(row.result))throw Error('QUALITY_RESULT_INVALID');
  return {...row,status:row.result==='PASS'?'accepted':'rejected'};
 });
 return createSandboxInterface({mode:'sandbox',fixture:{...fixture,domains:{...fixture.domains,quality}}});
}
