import {calculateFactoryScenario} from '../../apps/web/factory-twin-planning.mjs';
export async function runSyntheticFactory(api,assumptions={}){
 let offset=0,total=null,accepted=0;
 do{
  const r=await api.execute({operation:'read',domain:'quality',limit:100,offset});
  if(r?.sourceAuthority!=='SYNTHETIC_TEST_ONLY'||r.readOnly!==true||r.productionWriteAuthorized!==false||r.actionAuthorized!==false||!Number.isSafeInteger(r.total)||r.total<1||r.total>1000000||r.offset!==offset||!Array.isArray(r.rows))throw Error('SYNTHETIC_QUALITY_INVALID');
  if(total===null)total=r.total;
  if(total!==r.total||r.rows.length!==Math.min(100,total-offset))throw Error('SYNTHETIC_PAGE_INVALID');
  for(const row of r.rows){
   if(!['accepted','rejected'].includes(row.status))throw Error('QUALITY_STATUS_UNMAPPED');
   if(row.status==='accepted')accepted++;
  }
  offset+=r.rows.length;
 }while(offset<total);
 const plan=calculateFactoryScenario({...assumptions,firstPassYieldPercent:100*accepted/total});
 return {sourceAuthority:'SYNTHETIC_TEST_ONLY',qualityRecords:total,plan,actionAuthorized:false,productionWriteAuthorized:false};
}
