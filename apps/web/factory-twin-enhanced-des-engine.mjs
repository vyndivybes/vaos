/**
 * ESM twin of the enhanced DES engine (verbatim body; buffer/transport/BOM extension).
 * Generated mechanically from the .cjs source. The .cjs file is preserved.
 */
'use strict';
// Versioned scenario extension of frozen G01. No operational acceptance or live OT actions.
function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const nextStage={COLD_STORAGE:'PLY_CUTTING',PLY_CUTTING:'KITTING',FRAME_LAYUP:'FRAME_MOULDING',FORK_LAYUP:'FORK_MOULDING',FRAME_MOULDING:'DEMOULDING',FORK_MOULDING:'DEMOULDING',AUTOCLAVE:'MACHINING',MACHINING:'INSPECTION',INSPECTION:'SURFACE_PREP',SURFACE_PREP:'PAINTING',PAINTING:'DRYING',DRYING:'ASSEMBLY',ASSEMBLY:'DISPATCH'};
function isWithinShift(t,d,m,span=1440){return t>=0&&t<d*span&&t%span<m;}
function runEventDrivenSimulation(params){
 const p=structuredClone(params);const rng=mulberry32(p.seed);const shift=p.shiftHours*60,horizon=p.workingDays*1440;
 if(!Number.isInteger(p.workingDays)||p.workingDays<1||!(shift>0&&shift<=1440)||!(p.yieldRate>0&&p.yieldRate<=1)||!(p.effectiveAvailability>0&&p.effectiveAvailability<=1)||!(p.autoclaveRate>=0&&p.autoclaveRate<=1)||!Number.isInteger(p.targetSaleable)||p.targetSaleable<1)throw Error('Invalid simulation inputs');
 const gross=p.grossStarts??Math.ceil(p.targetSaleable/p.yieldRate);if(!Number.isInteger(gross)||gross<1||gross>100000)throw Error('Invalid gross starts');
 const configs=new Map(p.stages.map(s=>[s.stage,s]));if(configs.size!==p.stages.length)throw Error('Duplicate stage config');
 for(const s of p.stages)if(!Number.isInteger(s.batchSize)||s.batchSize<1||!(s.baseDurationMin>0)||!(s.setupDurationMin>=0)||!(s.maxBatchWaitMin>=0)||!(s.scrapRate>=0&&s.scrapRate<=1)||!(s.reworkRate>=0&&s.reworkRate<=1))throw Error('Invalid stage '+s.stage);
 const machines=p.equipment.filter(e=>e.stage!=='UTILITY').map(e=>({e,job:null,down:false,pmDue:false,repairToken:0,busy:0,downtime:0}));if(new Set(p.equipment.map(e=>e.equipmentId)).size!==p.equipment.length)throw Error('Duplicate equipment');
 const ops=p.operators.map(o=>({...o,job:null}));if(new Set(ops.map(o=>o.operatorId)).size!==ops.length)throw Error('Duplicate operator');
 const stages=[...new Set([...Object.keys(nextStage),...Object.values(nextStage),'KITTING','DEMOULDING','DISPATCH'])];const q=Object.fromEntries(stages.map(s=>[s,[]]));const finished=[],scrap=[],samples=[];const moulds=[];for(const [kind,n] of [['FRAME',p.frameMouldCount],['FORK',p.forkMouldCount]]){if(!Number.isInteger(n)||n<0)throw Error('Invalid mould count');for(let i=0;i<n;i++)moulds.push({kind,id:kind+'-M'+i,item:null});}
 const daily=p.dailyRelease??[gross,...Array(p.workingDays-1).fill(0)];
 if(!Array.isArray(daily)||daily.length!==p.workingDays||daily.some(n=>!Number.isSafeInteger(n)||n<0)||daily.reduce((a,b)=>a+b,0)!==gross)throw Error('Invalid daily release');
 const cap=p.bufferCapacity??{};for(const [k,v] of Object.entries(cap))if(!stages.includes(k)||!Number.isSafeInteger(v)||v<0)throw Error('Invalid buffer capacity');
 const peak=Object.fromEntries(stages.map(s=>[s,0])),reserved=Object.fromEntries(stages.map(s=>[s,0]));
 const transport=p.transport??{capacity:1,durationMin:0};
 if(!Number.isSafeInteger(transport.capacity)||transport.capacity<1||!Number.isFinite(transport.durationMin)||transport.durationMin<0||transport.durationMin>shift)throw Error('Invalid transport');
 const bom=p.scenarioBom??{},stock={...(p.openingInventory??{})};
 for(const [k,v] of Object.entries(bom))if(!Number.isSafeInteger(v)||v<1||!Number.isSafeInteger(stock[k]??0)||(stock[k]??0)<0)throw Error('Invalid BOM stock');
 const variants=p.productVariants??['DEFAULT'];if(!Array.isArray(variants)||!variants.length||variants.some(v=>typeof v!=='string'||!v))throw Error('Invalid variants');
 const orders=[];let serial=0;for(let d=0;d<daily.length;d++)for(let n=0;n<daily[d];n++){const i=++serial,variant=variants[(i-1)%variants.length];orders.push({day:d,items:['FRAME','FORK'].map(kind=>({itemId:kind+'-'+i,partType:kind,variant,lotId:'LOT-'+Math.ceil(i/25),parts:[kind+'-'+i],arrivedStageAtMin:d*1440,reworkCount:0,mould:null}))});}
 const pending=orders.slice(),transit=[];let admittedGross=0,releaseIndex=0,peakTransport=0,transferSeq=0;
 const room=s=>(cap[s]??Infinity)-q[s].length-reserved[s];
 const observe=s=>{peak[s]=Math.max(peak[s],q[s].length+reserved[s]);if(room(s)<0)throw Error('Buffer overflow '+s);};
 const compatible=(f,k)=>f.variant===k.variant;
 // Reserve a matching slot for each unmatched assembly input, including incoming transfers.
 function canReceive(stage,item,extra=[]){if(room(stage)<1+extra.length)return false;if(stage!=='ASSEMBLY'||cap[stage]===undefined)return true;
 const items=[...q[stage],...transit.filter(x=>x.stage===stage).map(x=>x.item),...extra,item],net=new Map();
 for(const i of items)net.set(i.variant,(net.get(i.variant)||0)+(i.partType==='FRAME'?1:-1));
 return items.length+[...net.values()].reduce((n,v)=>n+Math.abs(v),0)<=cap[stage];}
 let now=0,seq=0,jobSeq=0,reworkCycles=0,dispatchAttempts=0;const events=[],log=[];
 const trace=(kind,detail,extra={})=>{if(p.recordEvents!==false)log.push({timeMin:now,kind,detail,...extra});};
 const priority={STAGE_COMPLETE:0,TRANSPORT_ARRIVE:0,SHIFT_END:1,OPERATOR_END:1,MACHINE_FAILURE:2,REPAIR_COMPLETE:3,PM_COMPLETE:3,SHIFT_START:4,ORDER_RELEASE:4,PM_START:5,WAKE:6};
 const schedule=(time,kind,m=null,token=0)=>{if(!Number.isFinite(time)||time<now||time>horizon)return;const ev={time,kind,m,token,seq:seq++};let l=0,r=events.length;const cmp=(a,b)=>a.time-b.time||(priority[a.kind]??9)-(priority[b.kind]??9)||a.seq-b.seq;while(l<r){const mid=(l+r)>>1;if(cmp(events[mid],ev)<=0)l=mid+1;else r=mid;}events.splice(l,0,ev);};
 for(let d=0;d<p.workingDays;d++){schedule(d*1440,'SHIFT_START');schedule(d*1440,'ORDER_RELEASE',null,d);schedule(d*1440+shift,'SHIFT_END');}
 function seedFailure(m){if(p.explicitDowntime===false)return;const mtbf=m.e.mtbfHours*60;if(!(mtbf>0)||!(m.e.mttrMinutes>0))throw Error('Invalid reliability');schedule(now-Math.log(Math.max(1e-12,rng()))*mtbf,'MACHINE_FAILURE',m);}
 for(const m of machines){seedFailure(m);if(p.explicitDowntime!==false){if(!(m.e.pmIntervalMinutes>0)||!(m.e.pmDurationMinutes>0))throw Error('Invalid PM');schedule(m.e.pmIntervalMinutes,'PM_START',m);}}
 for(const op of ops){if(op.availableAtMin>0)schedule(op.availableAtMin,'WAKE');const a=op.shiftStartMin??0,b=op.shiftEndMin??shift;if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>shift)throw Error('Invalid operator calendar');for(let d=0;d<p.workingDays;d++){if(a>0)schedule(d*1440+a,'WAKE');if(b<shift)schedule(d*1440+b,'OPERATOR_END',op);}}
 const inShift=()=>isWithinShift(now,p.workingDays,shift);
 function push(stage,item){if(room(stage)<1)throw Error('Unreserved buffer insertion');item.arrivedStageAtMin=now;q[stage].push(item);observe(stage);const cfg=configs.get(stage);if(cfg)schedule(now+cfg.maxBatchWaitMin,'WAKE');}
 function admit(){if(!inShift())return false;let changed=false;while(releaseIndex>admittedGross&&pending.length&&pending[0].day<=Math.floor(now/1440)&&room('COLD_STORAGE')>=2&&Object.entries(bom).every(([k,v])=>(stock[k]??0)>=v)){const order=pending.shift();for(const [k,v] of Object.entries(bom))stock[k]-=v;for(const item of order.items)push('COLD_STORAGE',item);admittedGross++;changed=true;trace('ORDER_ADMIT','BOM reserved',{items:order.items.map(i=>i.itemId)});}return changed;}
 function flushOutputs(){if(!inShift())return false;let changed=false;for(const m of machines){const j=m.job;if(!j?.completed)continue;for(let i=0;i<j.outputs.length;){const o=j.outputs[i];if(!canReceive(o.stage,o.item)||transport.durationMin>0&&(transit.length>=transport.capacity||now%1440+transport.durationMin>shift)) {i++;continue;}j.outputs.splice(i,1);changed=true;if(transport.durationMin===0){push(o.stage,o.item);}else{reserved[o.stage]++;observe(o.stage);const transfer={...o,id:'T-'+(++transferSeq)};transit.push(transfer);peakTransport=Math.max(peakTransport,transit.length);trace('TRANSPORT_START',o.stage,{transferId:transfer.id,itemId:o.item.itemId});schedule(now+transport.durationMin,'TRANSPORT_ARRIVE',transfer);}}if(!j.outputs.length){m.job=null;changed=true;}}return changed;}
 for(const s of [configs.get('COLD_STORAGE')])if(s)schedule(s.maxBatchWaitMin,'WAKE');
 function releaseMould(item){if(item.mould){const m=moulds.find(m=>m.id===item.mould);if(!m||m.item!==item.itemId)throw Error('Mould ownership mismatch');m.item=null;item.mould=null;}}
 function releaseOperator(j){if(j.op){j.op.job=null;j.op.availableAtMin=now;j.op=null;}}
 function findOperator(m){return ops.find(o=>o.job===null&&o.availableAtMin<=now&&now%1440>=(o.shiftStartMin??0)&&now%1440<(o.shiftEndMin??shift)&&o.skills.includes(m.e.requiredSkill));}
 function resume(m){const j=m.job;if(!j||j.completed||j.running||m.down||!inShift())return;const op=findOperator(m);if(!op)return;op.job=j.id;j.op=op;j.running=true;j.started=now;j.token++;schedule(now+j.remaining,'STAGE_COMPLETE',m,j.token);trace(j.everStarted?'STAGE_RESUME':'STAGE_START',m.e.equipmentId+' '+j.id,{jobId:j.id,stage:m.e.stage,items:j.items.map(i=>i.itemId),operatorId:op.operatorId});j.everStarted=true;}
 function pause(m,reason){const j=m.job;if(!j||!j.running)return;j.remaining=Math.max(0,j.remaining-(now-j.started));j.running=false;j.token++;releaseOperator(j);trace('STAGE_PAUSE',reason,{jobId:j.id,stage:m.e.stage});}
 function scale(m){if(p.explicitDowntime===false)return 1/p.effectiveAvailability;const fail=m.e.mttrMinutes/(m.e.mtbfHours*60+m.e.mttrMinutes);const pm=m.e.pmDurationMinutes/(m.e.pmIntervalMinutes+m.e.pmDurationMinutes);const estimated=1-(1-fail)*(1-pm);return 1/Math.min(1,p.effectiveAvailability/Math.max(.0001,1-estimated));}
 function batchFor(m,c){const s=m.e.stage,items=q[s];if(!items?.length)return null;let n=Math.min(c.batchSize,items.length);if(s==='ASSEMBLY'){const fr=items.filter(i=>i.partType==='FRAME'),fk=items.filter(i=>i.partType==='FORK'),pairs=[];for(const f of fr){const k=fk.find(k=>compatible(f,k)&&!pairs.some(x=>x[1]===k));if(k)pairs.push([f,k]);if(pairs.length===c.batchSize)break;}n=pairs.length;if(!n)return null;const pair=[...pairs.map(x=>x[0]),...pairs.map(x=>x[1])];if(n<c.batchSize&&now-Math.min(...pair.map(x=>x.arrivedStageAtMin))<c.maxBatchWaitMin)return null;return pair;}
 if(s==='DRYING'&&cap.ASSEMBLY!==undefined){const planned=machines.filter(x=>x.e.stage==='DRYING'&&x.job).flatMap(x=>x.job.completed?x.job.outputs.filter(o=>o.stage==='ASSEMBLY').map(o=>o.item):x.job.items);const chosen=[];for(const item of items){if(canReceive('ASSEMBLY',item,[...planned,...chosen]))chosen.push(item);if(chosen.length===c.batchSize)break;}if(!chosen.length||chosen.length<c.batchSize&&now-Math.min(...chosen.map(x=>x.arrivedStageAtMin))<c.maxBatchWaitMin)return null;return chosen;}
 if(s==='FRAME_MOULDING'||s==='FORK_MOULDING'){const kind=s==='FRAME_MOULDING'?'FRAME':'FORK';n=Math.min(n,items.filter(i=>i.mould).length+moulds.filter(m=>m.kind===kind&&m.item===null).length);}
 if(!n||n<c.batchSize&&now-items[0].arrivedStageAtMin<c.maxBatchWaitMin)return null;return items.slice(0,n);}
 function startPm(m){if(!m.pmDue||m.job||m.down)return false;m.pmDue=false;m.down=true;m.repairToken++;schedule(now+m.e.pmDurationMinutes,'PM_COMPLETE',m,m.repairToken);trace('PM_START',m.e.equipmentId);return true;}
 function dispatch(){if(!inShift())return;let changed=true;while(changed){changed=admit();if(flushOutputs())changed=true;for(const m of machines){if(m.down)continue;if(m.job){resume(m);continue;}if(startPm(m))continue;const cfg=configs.get(m.e.stage);if(!cfg||!findOperator(m))continue;const batch=batchFor(m,cfg);if(!batch)continue;const s=m.e.stage;if(s==='FRAME_MOULDING'||s==='FORK_MOULDING'){for(const item of batch){if(item.mould)continue;const mould=moulds.find(x=>x.kind===item.partType&&x.item===null);if(!mould)throw Error('No mould');mould.item=item.itemId;item.mould=mould.id;}}
 q[s]=q[s].filter(i=>!batch.includes(i));changed=true;const duration=(cfg.baseDurationMin+cfg.setupDurationMin)*scale(m);m.job={id:'JOB-'+(++jobSeq),items:batch,remaining:duration,duration,token:jobSeq*100000,op:null,running:false,everStarted:false};resume(m);}}}
 function complete(m){const j=m.job,c=configs.get(m.e.stage),s=m.e.stage;releaseOperator(j);j.running=false;j.completed=true;j.outputs=[];trace('STAGE_COMPLETE',m.e.equipmentId+' '+j.id,{jobId:j.id,stage:s,items:j.items.map(i=>i.itemId)});
 let output=j.items;if(s==='ASSEMBLY'){const fr=j.items.filter(i=>i.partType==='FRAME'),fk=j.items.filter(i=>i.partType==='FORK');if(fr.length!==fk.length)throw Error('Unpaired assembly');output=fr.map((f,i)=>({itemId:'BIKE-'+f.itemId+'-'+fk[i].itemId,partType:'BICYCLE_SET',lotId:f.lotId,parts:[...f.parts,...fk[i].parts],frameVariant:f.variant,forkVariant:fk[i].variant,variant:f.variant,arrivedStageAtMin:now,reworkCount:0,mould:null}));}
 for(const item of output){if(rng()<c.scrapRate){releaseMould(item);scrap.push(item);continue;}
 if(rng()<c.reworkRate){reworkCycles++;item.reworkCount++;if(item.reworkCount>(p.maxReworks??3)){releaseMould(item);scrap.push(item);}else if(s==='ASSEMBLY'){// Paired rework is not representable in this candidate; quarantine conservatively.
 scrap.push(item);
 }else j.outputs.push({stage:s,item});continue;}
 if(s==='DEMOULDING')releaseMould(item);
 if(s==='DISPATCH'){dispatchAttempts++;if(c.destructiveSampleEveryN&&dispatchAttempts%c.destructiveSampleEveryN===0)samples.push(item);else finished.push(item);continue;}
 const dest=s==='KITTING'?item.partType+'_LAYUP':s==='DEMOULDING'?(rng()<p.autoclaveRate?'AUTOCLAVE':'MACHINING'):nextStage[s];if(!dest)throw Error('No route for '+s);j.outputs.push({stage:dest,item});}j.items=[];}
 function advance(t){const dt=t-now;for(const m of machines){if(m.down)m.downtime+=dt;else if(m.job?.running)m.busy+=dt;}now=t;}
 while(events.length){const ev=events.shift();advance(ev.time);const m=ev.m;switch(ev.kind){
 case 'SHIFT_START':trace('SHIFT_START','calendar');break;
 case 'ORDER_RELEASE':releaseIndex+=daily[ev.token];trace('ORDER_RELEASE','scheduled daily orders',{quantity:daily[ev.token]});break;
 case 'TRANSPORT_ARRIVE':{const i=transit.indexOf(m);if(i<0)throw Error('Unknown transfer');transit.splice(i,1);reserved[m.stage]--;push(m.stage,m.item);trace('TRANSPORT_ARRIVE',m.stage,{transferId:m.id,itemId:m.item.itemId});break;}
 case 'OPERATOR_END':for(const x of machines)if(x.job?.op===m&&!x.e.continuousCycleException)pause(x,'OPERATOR_END');break;
 case 'SHIFT_END':trace('SHIFT_END','calendar');for(const x of machines)if(!x.e.continuousCycleException)pause(x,'SHIFT_END');break;
 case 'STAGE_COMPLETE':if(m.job?.running&&m.job.token===ev.token&&!m.down)complete(m);break;
 case 'MACHINE_FAILURE':if(!m.down){pause(m,'MACHINE_FAILURE');if(m.job&&p.failurePolicy==='RESTART')m.job.remaining=m.job.duration;m.down=true;m.repairToken++;schedule(now+m.e.mttrMinutes,'REPAIR_COMPLETE',m,m.repairToken);trace('MACHINE_FAILURE',m.e.equipmentId);}else seedFailure(m);break;
 case 'REPAIR_COMPLETE':if(ev.token===m.repairToken){m.down=false;trace('REPAIR_COMPLETE',m.e.equipmentId);seedFailure(m);}break;
 case 'PM_START':m.pmDue=true;startPm(m);schedule(now+m.e.pmIntervalMinutes,'PM_START',m);break;
 case 'PM_COMPLETE':if(ev.token===m.repairToken){m.down=false;trace('PM_COMPLETE',m.e.equipmentId);}break;
 }dispatch();}
 advance(horizon);const active=machines.flatMap(m=>m.job?.completed?m.job.outputs.map(x=>x.item):m.job?.items??[]),all=[...Object.values(q).flat(),...active,...transit.map(x=>x.item),...pending.flatMap(o=>o.items),...finished,...scrap,...samples];const counts=new Map();for(const i of all)for(const id of i.parts)counts.set(id,(counts.get(id)||0)+1);const conserved=counts.size===gross*2&&[...counts.values()].every(n=>n===1);const held=moulds.filter(m=>m.item!==null);const mouldConserved=held.every(m=>all.filter(i=>i.itemId===m.item&&i.mould===m.id).length===1);
 return {seed:p.seed,completedSaleableBicycles:finished.length,grossStarts:gross,scrappedFrames:scrap.filter(i=>i.partType==='FRAME').length,scrappedForks:scrap.filter(i=>i.partType==='FORK').length,scrappedBikes:scrap.filter(i=>i.partType==='BICYCLE_SET').length,destructiveSamplesTaken:samples.length,reworkCycles,wipCounts:{...Object.fromEntries(Object.entries(q).map(([k,v])=>[k,v.length])),FINISHED_SALEABLE:finished.length,SCRAP_BIN:scrap.length,ACTIVE:active.length},mouldsCurrentlyHeld:held.length,resourceBusyMinutes:Object.fromEntries(machines.map(m=>[m.e.equipmentId,m.busy])),resourceDowntimeMinutes:Object.fromEntries(machines.map(m=>[m.e.equipmentId,m.downtime])),eventLog:log,conserved:conserved&&mouldConserved,admittedGrossStarts:admittedGross,unadmittedOrders:pending.length,remainingInventory:stock,peakBufferOccupancy:peak,peakTransportInUse:peakTransport,inTransit:transit.length,blockedOutputs:machines.reduce((n,m)=>n+(m.job?.completed?m.job.outputs.length:0),0),finishedGenealogy:finished.map(i=>({serial:i.itemId,components:i.parts,frameVariant:i.frameVariant,forkVariant:i.forkVariant})),assumptions:{provenance:'SCENARIO',availabilityModel:'expected calendar failure/PM calibration; not measured',sharedStageUnit:'component except assembly and dispatch'}};
}
function runSeededMonteCarlo(runs,baseSeed,target,build){if(!Number.isInteger(runs)||runs<1||runs>10000)throw Error('Invalid runs');const results=Array.from({length:runs},(_,i)=>runEventDrivenSimulation({...build(baseSeed+i*104729),recordEvents:false}));if(results.some(r=>!r.conserved))throw Error('Conservation failure');const xs=results.map(r=>r.completedSaleableBicycles).sort((a,b)=>a-b),p=q=>xs[Math.floor(q*(xs.length-1))];const probability=xs.filter(x=>x>=target).length/runs;return{runs,p10Saleable:p(.1),p50Saleable:p(.5),p90Saleable:p(.9),probabilityMeetingTargetPct:100*probability,meetsProposed95PctObjective:probability>=.95};}
export { runEventDrivenSimulation, runSeededMonteCarlo, isWithinShift };
export default { runEventDrivenSimulation, runSeededMonteCarlo, isWithinShift };
