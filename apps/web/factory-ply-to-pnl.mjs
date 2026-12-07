/** Source-bound, read-only digital thread and local evidence review.
 * Metadata hashes are declared references, not verified media bytes.
 * No live process limit, material qualification, inference or action authority.
 */
import {queryVerifiedFactoryThread} from './factory-twin-vyndi-thread.mjs';
const authority=Object.freeze({productionWriteAuthorized:false,releaseAuthorized:false,actuationAuthorized:false,complianceCertified:false,actualFinancialsVerified:false});
const hold=reason=>({status:'HOLD',reason,...authority});
const bounded=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const text=(v,max=160)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v)?v.trim():null;
const id=v=>typeof v==='string'&&/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(v);
const round=v=>Math.round(v*10000)/10000;
export function projectPlyThread(projection,selector){
 if(!selector||!['serial','lot','batch'].includes(selector.kind)||!['SCENARIO','VERIFIED_LIVE'].includes(selector.mode)||!id(selector.id)||
 !projection||projection.schemaVersion!==1||projection.sourceMode!==selector.mode||
 projection.authority!==(selector.mode==='SCENARIO'?'VAOS_SCENARIO':'VYNDI_OS')||projection.productionWriteAuthorized!==false||
 typeof projection.truncated!=='boolean'||!Array.isArray(projection.frames)||projection.frames.length>100||
 projection.frames.some(f=>!id(f?.serial)||!id(f.lotId)||!text(f.stage)||f.sourceMode!==selector.mode||
 (selector.kind==='serial'?f.serial!==selector.id:selector.kind==='lot'?f.lotId!==selector.id:f.cureBatch!==selector.id)||
 (selector.mode==='SCENARIO'?f.physicalFactoryVerified!==false:f.physicalFactoryVerified!==true||!text(f.sourceReceipt)))||!projection.frames.length||new Set(projection.frames.map(f=>f.serial)).size!==projection.frames.length)return hold('THREAD_SOURCE_INVALID');
 const frames=projection.frames.map(f=>({
  serial:text(f.serial),lotId:text(f.lotId),sourceMode:f.sourceMode,sourceReceipt:text(f.sourceReceipt),
  model:text(f.model),workOrder:text(f.workOrder),plyKit:text(f.plyKit),mouldId:text(f.mouldId),cureBatch:text(f.cureBatch),stage:text(f.stage),
  frameQuality:text(f.frameQuality),finalQuality:text(f.finalQuality),
  lot:{location:text(f.lot?.location),daysToExpiry:bounded(f.lot?.daysToExpiry,-100000,100000)?f.lot.daysToExpiry:null,
   outHours:bounded(f.lot?.outHours,0,100000)?f.lot.outHours:null,maxOutHours:bounded(f.lot?.maxOutHours,0,100000)?f.lot.maxOutHours:null,
   reviewHold:typeof f.lot?.reviewHold==='boolean'?f.lot.reviewHold:null},
  qaEvents:Array.isArray(f.qaEvents)?f.qaEvents.slice(0,25).filter(e=>e&&typeof e==='object').map(e=>({gate:text(e.gate),disposition:text(e.disposition),ncrCode:text(e.ncrCode),evidenceRef:text(e.evidenceRef),recordedAt:text(e.recordedAt)})):[],
  actualUnitCostInr:null,actualGrossMarginPct:null,releaseAuthorized:false,complianceCertified:false
 }));
 return {status:selector.mode==='SCENARIO'?'SCENARIO':'SOURCE_RECORD',sourceMode:selector.mode,authority:projection.authority,truncated:projection.truncated,selector:{...selector},frames,...authority,
 gaps:['Verified serialized job-cost allocation','Released ply book and inspection evidence','Calibrated cure-controller trace and resin qualification','NDT and structural test reports','Complete release evidence and commissioned signing authority']};
}
export function reviewCureEvidence(packet,frame){
 if(!packet||packet.schemaVersion!=='VAOS_LOCAL_CURE_EVIDENCE_V1'||!id(frame?.serial)||!id(frame?.cureBatch)||packet.frameSerial!==frame.serial||packet.cureBatch!==frame.cureBatch)return hold('CURE_IDENTITY_MISMATCH');
 if(packet.units?.temperature!=='C'||packet.units?.pressure!=='bar_g'||packet.units?.vacuum!=='bar_abs')return hold('CURE_UNITS_REQUIRED');
 if(!Array.isArray(packet.samples)||packet.samples.length<2||packet.samples.length>10000||!Array.isArray(packet.media)||packet.media.length>32)return hold('CURE_INPUT_BOUNDS');
 const kinds=new Set(['thermal_image','layup_image','operator_transcript','ndt_report']);
 if(packet.media.some(m=>!kinds.has(m?.kind)||typeof m.sha256!=='string'||! /^[a-f0-9]{64}$/i.test(m.sha256)||!text(m.reference)))return hold('MEDIA_REFERENCE_INVALID');
 let previous=null,peak=-Infinity,minVac=Infinity,minPressure=Infinity,maxPressure=-Infinity,maxRate=0,maxGap=0;
 for(const x of packet.samples){
  if(!bounded(x?.seconds,0,86400*7)||!bounded(x.temperatureC,-40,300)||!bounded(x.pressureBarGauge,-1,30)||!bounded(x.vacuumBarAbsolute,0,2)||
   (previous&&x.seconds<=previous.seconds))return hold('CURE_SAMPLE_INVALID');
  peak=Math.max(peak,x.temperatureC);minVac=Math.min(minVac,x.vacuumBarAbsolute);minPressure=Math.min(minPressure,x.pressureBarGauge);maxPressure=Math.max(maxPressure,x.pressureBarGauge);
  if(previous){const gap=x.seconds-previous.seconds,rate=(x.temperatureC-previous.temperatureC)*60/gap;if(!Number.isFinite(rate))return hold('CURE_RATE_INVALID');maxRate=Math.max(maxRate,rate);maxGap=Math.max(maxGap,gap)}
  previous=x;
 }
 return {status:'LOCAL_EVIDENCE_REVIEW',frameSerial:frame.serial,cureBatch:frame.cureBatch,sampleCount:packet.samples.length,
 durationSeconds:packet.samples.at(-1).seconds-packet.samples[0].seconds,peakTemperatureC:peak,minimumVacuumAbsoluteBar:minVac,
 minimumPressureGaugeBar:minPressure,maximumPressureGaugeBar:maxPressure,maxObservedHeatingRateCPerMin:round(maxRate),maxSampleGapSeconds:maxGap,
 mediaReferences:packet.media.length,mediaKinds:[...new Set(packet.media.map(m=>m.kind))],mediaBytesVerified:false,rawMediaInterpreted:false,
 predictedVoidPct:null,cureCertified:false,modelInvocation:false,...authority,
 notice:'User-supplied numeric trace and declared media references only. No sensor calibration, timestamp origin, completeness, image interpretation or process conformity established. No cure-ramp adjustment or release recommendation.'};
}
export function calculateSerialEconomics(frame,cost){
 const fields=['sellingPriceInr','materialInr','conversionInr','otherDirectInr'];
 if(!id(frame?.serial)||!cost||fields.some(k=>!bounded(cost[k],0,1e9)))return hold('SERIAL_COST_INPUT_REQUIRED');
 const unitCostInr=round(cost.materialInr+cost.conversionInr+cost.otherDirectInr);
 return {status:'SCENARIO',serial:frame.serial,unitCostInr,sellingPriceInr:cost.sellingPriceInr,contributionInr:round(cost.sellingPriceInr-unitCostInr),
 grossMarginPct:cost.sellingPriceInr>0?round((cost.sellingPriceInr-unitCostInr)/cost.sellingPriceInr*100):null,...authority,
 notice:'Explicit direct-cost assumptions only; excludes unallocated overhead, taxes and ledger reconciliation. Not posted COGS or actual margin.'};
}

export async function readPlyThread(selector,{fetcher=fetch}={}){
 const result=await queryVerifiedFactoryThread({...selector,fetcher});
 if(!['SCENARIO','OBSERVED'].includes(result.status))return hold(result.reason??'THREAD_UNAVAILABLE');
 return projectPlyThread({schemaVersion:1,sourceMode:selector.mode,authority:result.authority,
  productionWriteAuthorized:result.productionWriteAuthorized,truncated:result.truncated,frames:result.frames},selector);
}
