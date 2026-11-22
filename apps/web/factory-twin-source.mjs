import {projectSpatialSignals} from './spatial-command-model.mjs';
/** Reuses existing governed executive BI read, but cannot establish physical equipment or MES telemetry. */
export function summarizeFactorySourceRead(packet){
 const x=projectSpatialSignals(packet);
 const dispatch=x.datasets.find(d=>d.id==='dispatch');
 return Object.freeze({
  status:x.status,observedFamilies:x.observed,expectedFamilies:x.expected,
  observedAt:x.observedAt,
  dispatchStatus:dispatch?.status==='OBSERVED'?'OBSERVED':'HOLD',
  dispatchRecords:dispatch?.status==='OBSERVED'?dispatch.total:null,
  physicalFactoryVerified:false,
  liveMesVerified:false,productionWriteAuthorized:false,
  caveat:'Enterprise aggregate observations are not factory telemetry, approved dispatch records or production certification.'
 });
}
export async function readFactorySourceHealth(fetcher=fetch){
 const date=new Date().toISOString().slice(0,10);
 const from=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
 try{
  const response=await fetcher('/api/enterprise-bi?from='+encodeURIComponent(from)+'&to='+encodeURIComponent(date)+'&executive=1',
   {credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
  if(!response.ok)return summarizeFactorySourceRead(null);
  return summarizeFactorySourceRead(await response.json());
 }catch{return summarizeFactorySourceRead(null)}
}
