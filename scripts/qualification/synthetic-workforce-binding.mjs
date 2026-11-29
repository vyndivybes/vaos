import {executePreparedRole,PREPARED_ROLE_IDS} from '../../agents/workforce/prepare-executor.mjs';
export async function runSyntheticWorkforce(api){
 const results=[];let offset=0,total=null;
 do{
  const r=await api.execute({operation:'read',domain:'cases',limit:100,offset});
  if(r?.sourceAuthority!=='SYNTHETIC_TEST_ONLY'||r.readOnly!==true||r.actionAuthorized!==false||r.productionWriteAuthorized!==false||r.domain!=='cases'||r.offset!==offset||!Number.isSafeInteger(r.total)||r.total<1||r.total>10000||!Array.isArray(r.rows))throw Error('SYNTHETIC_CASE_PAGE_INVALID');
  if(total===null)total=r.total;
  if(total!==r.total||r.rows.length!==Math.min(100,total-offset))throw Error('SYNTHETIC_CASE_PAGE_INCOMPLETE');
  for(const {employeeId,ref,revision,classification,record} of r.rows){
   const out=executePreparedRole({employeeId,source:{ref,revision,classification,record}});
   if(out.productionWriteAuthorized!==false||out.businessEffectsExecuted!==false||out.modelInvoked!==false)throw Error('SANDBOX_BOUNDARY_VIOLATION');
   results.push(out);
  }
  offset+=r.rows.length;
 }while(offset<total);
 const missing=PREPARED_ROLE_IDS.filter(id=>!results.some(r=>r.employeeId===id));
 return {sourceAuthority:'SYNTHETIC_TEST_ONLY',results,coverage:{complete:missing.length===0,missing},qualificationGranted:false,modelInvocations:0,productionWriteAuthorized:false};
}
