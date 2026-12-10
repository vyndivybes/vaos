/**
 * ESM twin of the v2 corrected DES engine (verbatim body; finite-buffer blocking).
 * Generated mechanically from the .cjs source. The .cjs file is preserved.
 */
'use strict';
// Isolated correction candidate. No production integration or live OT actions.
// V2 (Order 08C P3): opt-in finite stage buffers via p.stageBufferCaps.
// With stageBufferCaps absent, behaviour is identical to the frozen v1
// engine (factory-twin-corrected-des.cjs, SHA-256 A6FC5B79...E7CB preserved).
// With caps, a completing machine whose destination queues are full
// blocks (holds its job) until space frees; blocked minutes are reported.
function mulberry32(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6d2b79f5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const nextStage={COLD_STORAGE:'PLY_CUTTING',PLY_CUTTING:'KITTING',FRAME_LAYUP:'FRAME_MOULDING',FORK_LAYUP:'FORK_MOULDING',FRAME_MOULDING:'DEMOULDING',FORK_MOULDING:'DEMOULDING',AUTOCLAVE:'MACHINING',MACHINING:'INSPECTION',INSPECTION:'SURFACE_PREP',SURFACE_PREP:'PAINTING',PAINTING:'DRYING',DRYING:'ASSEMBLY',ASSEMBLY:'DISPATCH'};
function isWithinShift(t,d,m,span=1440){return t>=0&&t<d*span&&t%span<m;}
function runEventDrivenSimulation(params){
 const p=structuredClone(params);const rng=mulberry32(p.seed);const shift=p.shiftHours*60,horizon=p.workingDays*1440;
 if(!Number.isInteger(p.workingDays)||p.workingDays<1||!(shift>0&&shift<=1440)||!(p.yieldRate>0&&p.yieldRate<=1)||!(p.effectiveAvailability>0&&p.effectiveAvailability<=1)||!(p.autoclaveRate>=0&&p.autoclaveRate<=1)||!Number.isInteger(p.targetSaleable)||p.targetSaleable<1)throw Error('Invalid simulation inputs');
 if(p.stageBufferCaps!==undefined){if(!p.stageBufferCaps||typeof p.stageBufferCaps!=='object'||Array.isArray(p.stageBufferCaps))throw Error('Invalid stageBufferCaps');for(const [k,v] of Object.entries(p.stageBufferCaps))if(!Number.isInteger(v)||v<1)throw Error('Invalid buffer cap for '+k);}
if(p.controlledRelease!==undefined&&typeof p.controlledRelease!=='boolean')throw Error('Invalid controlledRelease');
if(p.releaseWindowDays!==undefined&&!(p.releaseWindowDays>0))throw Error('Invalid releaseWindowDays');
if(p.transporterCount!==undefined&&(!Number.isInteger(p.transporterCount)||p.transporterCount<1))throw Error('Invalid transporterCount');
if(p.transportTimesMin!==undefined){if(!p.transportTimesMin||typeof p.transportTimesMin!=='object'||Array.isArray(p.transportTimesMin))throw Error('Invalid transportTimesMin');for(const [k,v] of Object.entries(p.transportTimesMin))if(!Number.isFinite(v)||v<0)throw Error('Invalid transport time for '+k);}
const gross=p.grossStarts??Math.ceil(p.targetSaleable/p.yieldRate);if(!Number.isInteger(gross)||gross<1||gross>100000)throw Error('Invalid gross starts');
 const configs=new Map(p.stages.map(s=>[s.stage,s]));if(configs.size!==p.stages.length)throw Error('Duplicate stage config');
 for(const s of p.stages)if(!Number.isInteger(s.batchSize)||s.batchSize<1||!(s.baseDurationMin>0)||!(s.setupDurationMin>=0)||!(s.maxBatchWaitMin>=0)||!(s.scrapRate>=0&&s.scrapRate<=1)||!(s.reworkRate>=0&&s.reworkRate<=1))throw Error('Invalid stage '+s.stage);
 const machines=p.equipment.filter(e=>e.stage!=='UTILITY').map(e=>({e,job:null,down:false,pmDue:false,repairToken:0,busy:0,downtime:0,blockedMin:0}));if(new Set(p.equipment.map(e=>e.equipmentId)).size!==p.equipment.length)throw Error('Duplicate equipment');
 const ops=p.operators.map(o=>({...o,job:null}));if(new Set(ops.map(o=>o.operatorId)).size!==ops.length)throw Error('Duplicate operator');
 const stages=[...new Set([...Object.keys(nextStage),...Object.values(nextStage),'KITTING','DEMOULDING','DISPATCH'])];const q=Object.fromEntries(stages.map(s=>[s,[]]));const finished=[],scrap=[],samples=[];const moulds=[];for(const [kind,n] of [['FRAME',p.frameMouldCount],['FORK',p.forkMouldCount]]){if(!Number.isInteger(n)||n<0)throw Error('Invalid mould count');for(let i=0;i<n;i++)moulds.push({kind,id:kind+'-M'+i,item:null});}
 const releaseSpan=Math.min(horizon,(p.releaseWindowDays??p.workingDays)*1440);
for(let i=1;i<=gross;i++)for(let ki=0;ki<2;ki++){const kind=ki?'FORK':'FRAME';const item={itemId:kind+'-'+i,partType:kind,lotId:'LOT-'+Math.ceil(i/25),parts:[kind+'-'+i],arrivedStageAtMin:0,reworkCount:0,mould:null};if(!p.controlledRelease)q.COLD_STORAGE.push(item);}
 let now=0,seq=0,jobSeq=0,reworkCycles=0,dispatchAttempts=0;
let transportersFree=p.transporterCount??Infinity,transitSeq=0,transportDone=0;const transit=[],pendingTransfers=[];const events=[],log=[];
 const trace=(kind,detail,extra={})=>{if(p.recordEvents!==false)log.push({timeMin:now,kind,detail,...extra});};
 const priority={STAGE_COMPLETE:0,SHIFT_END:1,MACHINE_FAILURE:2,REPAIR_COMPLETE:3,PM_COMPLETE:3,SHIFT_START:4,PM_START:5,WAKE:6,RELEASE:6,TRANSIT_DONE:6};
 const schedule=(time,kind,m=null,token=0)=>{if(!Number.isFinite(time)||time<now||time>horizon)return;const ev={time,kind,m,token,seq:seq++};let l=0,r=events.length;const cmp=(a,b)=>a.time-b.time||(priority[a.kind]??9)-(priority[b.kind]??9)||a.seq-b.seq;while(l<r){const mid=(l+r)>>1;if(cmp(events[mid],ev)<=0)l=mid+1;else r=mid;}events.splice(l,0,ev);};
 for(let d=0;d<p.workingDays;d++){schedule(d*1440,'SHIFT_START');schedule(d*1440+shift,'SHIFT_END');}
if(p.controlledRelease)for(let i=1;i<=gross;i++)for(let ki=0;ki<2;ki++){const t=(i-1)*(releaseSpan/Math.max(1,gross))+(ki?releaseSpan/Math.max(1,gross)/2:0);schedule(Math.min(t,horizon),'RELEASE',null,(i-1)*2+ki);}
 function seedFailure(m){if(p.explicitDowntime===false)return;const mtbf=m.e.mtbfHours*60;if(!(mtbf>0)||!(m.e.mttrMinutes>0))throw Error('Invalid reliability');schedule(now-Math.log(Math.max(1e-12,rng()))*mtbf,'MACHINE_FAILURE',m);}
 for(const m of machines){seedFailure(m);if(p.explicitDowntime!==false){if(!(m.e.pmIntervalMinutes>0)||!(m.e.pmDurationMinutes>0))throw Error('Invalid PM');schedule(m.e.pmIntervalMinutes,'PM_START',m);}}
 for(const op of ops)if(op.availableAtMin>0)schedule(op.availableAtMin,'WAKE');
 const inShift=()=>isWithinShift(now,p.workingDays,shift);
 function push(stage,item){item.arrivedStageAtMin=now;q[stage].push(item);const cfg=configs.get(stage);if(cfg)schedule(now+cfg.maxBatchWaitMin,'WAKE');}
 for(const s of [configs.get('COLD_STORAGE')])if(s)schedule(s.maxBatchWaitMin,'WAKE');
 function releaseMould(item){if(item.mould){const m=moulds.find(m=>m.id===item.mould);if(!m||m.item!==item.itemId)throw Error('Mould ownership mismatch');m.item=null;item.mould=null;}}
 function releaseOperator(j){if(j.op){j.op.job=null;j.op.availableAtMin=now;j.op=null;}}
 function findOperator(m){return ops.find(o=>o.job===null&&o.availableAtMin<=now&&o.skills.includes(m.e.requiredSkill));}
 function resume(m){const j=m.job;if(!j||j.running||j.blocked||m.down||!inShift())return;const op=findOperator(m);if(!op)return;op.job=j.id;j.op=op;j.running=true;j.started=now;j.token++;schedule(now+j.remaining,'STAGE_COMPLETE',m,j.token);trace(j.everStarted?'STAGE_RESUME':'STAGE_START',m.e.equipmentId+' '+j.id,{jobId:j.id,stage:m.e.stage,items:j.items.map(i=>i.itemId),operatorId:op.operatorId});j.everStarted=true;}
 function pause(m,reason){const j=m.job;if(!j||!j.running)return;j.remaining=Math.max(0,j.remaining-(now-j.started));j.running=false;j.token++;releaseOperator(j);trace('STAGE_PAUSE',reason,{jobId:j.id,stage:m.e.stage});}
 function scale(m){if(p.explicitDowntime===false)return 1/p.effectiveAvailability;const fail=m.e.mttrMinutes/(m.e.mtbfHours*60+m.e.mttrMinutes);const pm=m.e.pmDurationMinutes/(m.e.pmIntervalMinutes+m.e.pmDurationMinutes);const estimated=1-(1-fail)*(1-pm);return 1/Math.min(1,p.effectiveAvailability/Math.max(.0001,1-estimated));}
 function batchFor(m,c){const s=m.e.stage,items=q[s];if(!items?.length)return null;let n=Math.min(c.batchSize,items.length);if(s==='ASSEMBLY'){const fr=items.filter(i=>i.partType==='FRAME'),fk=items.filter(i=>i.partType==='FORK');n=Math.min(c.batchSize,fr.length,fk.length);if(!n)return null;const pair=[...fr.slice(0,n),...fk.slice(0,n)];if(n<c.batchSize&&now-Math.min(...pair.map(x=>x.arrivedStageAtMin))<c.maxBatchWaitMin)return null;return pair;}
 if(s==='FRAME_MOULDING'||s==='FORK_MOULDING'){const kind=s==='FRAME_MOULDING'?'FRAME':'FORK';n=Math.min(n,items.filter(i=>i.mould).length+moulds.filter(m=>m.kind===kind&&m.item===null).length);}
 if(!n||n<c.batchSize&&now-items[0].arrivedStageAtMin<c.maxBatchWaitMin)return null;return items.slice(0,n);}
 function startPm(m){if(!m.pmDue||m.job||m.down)return false;m.pmDue=false;m.down=true;m.repairToken++;schedule(now+m.e.pmDurationMinutes,'PM_COMPLETE',m,m.repairToken);trace('PM_START',m.e.equipmentId);return true;}
 function dispatch(){if(!inShift()){tryUnblock();return;}for(const m of machines){if(m.down)continue;if(m.job){resume(m);continue;}if(startPm(m))continue;const cfg=configs.get(m.e.stage);if(!cfg||!findOperator(m))continue;const batch=batchFor(m,cfg);if(!batch)continue;const s=m.e.stage;if(s==='FRAME_MOULDING'||s==='FORK_MOULDING'){for(const item of batch){if(item.mould)continue;const mould=moulds.find(x=>x.kind===item.partType&&x.item===null);if(!mould)throw Error('No mould');mould.item=item.itemId;item.mould=mould.id;}}
 q[s]=q[s].filter(i=>!batch.includes(i));const duration=(cfg.baseDurationMin+cfg.setupDurationMin)*scale(m);m.job={id:'JOB-'+(++jobSeq),items:batch,remaining:duration,duration,token:jobSeq*100000,op:null,running:false,everStarted:false};resume(m);}tryUnblock();}
 function outputOf(j,s){let output=j.items;if(s==='ASSEMBLY'){const fr=j.items.filter(i=>i.partType==='FRAME'),fk=j.items.filter(i=>i.partType==='FORK');if(fr.length!==fk.length)throw Error('Unpaired assembly');output=fr.map((f,i)=>({itemId:'BIKE-'+f.itemId+'-'+fk[i].itemId,partType:'BICYCLE_SET',lotId:f.lotId,parts:[...f.parts,...fk[i].parts],arrivedStageAtMin:now,reworkCount:0,mould:null}));}return output;}
 function destOf(item,s){return s==='KITTING'?item.partType+'_LAYUP':s==='DEMOULDING'?(item._v2dest||(item._v2dest=rng()<p.autoclaveRate?'AUTOCLAVE':'MACHINING')):nextStage[s];}
 function pushDest(item,dest,fromStage){if(p.transporterCount===undefined){push(dest,item);return;}const travel=(p.transportTimesMin&&p.transportTimesMin[fromStage+'>'+dest])||0;if(transportersFree>0){transportersFree--;const sq=++transitSeq;transit.push({item,dest,seq:sq});schedule(Math.min(p.workingDays*1440,now+travel),'TRANSIT_DONE',null,sq);}else pendingTransfers.push({item,dest,from:fromStage});}
function drainTransport(){while(transportersFree>0&&pendingTransfers.length){const t=pendingTransfers.shift();transportersFree--;const sq=++transitSeq;transit.push({item:t.item,dest:t.dest,seq:sq});const travel=(p.transportTimesMin&&p.transportTimesMin[t.from+'>'+t.dest])||0;schedule(Math.min(p.workingDays*1440,now+travel),'TRANSIT_DONE',null,sq);}}
function flushComplete(m){const j=m.job,c=configs.get(m.e.stage),s=m.e.stage;j.blocked=false;m.blocked=false;releaseOperator(j);m.job=null;trace('STAGE_COMPLETE',m.e.equipmentId+' '+j.id,{jobId:j.id,stage:s,items:j.items.map(i=>i.itemId)});
 let output=j._v2output||outputOf(j,s);
 for(const item of output){if(rng()<c.scrapRate){releaseMould(item);scrap.push(item);continue;}
 if(rng()<c.reworkRate){reworkCycles++;item.reworkCount++;if(item.reworkCount>(p.maxReworks??3)){releaseMould(item);scrap.push(item);}else if(s==='ASSEMBLY'){// Paired rework is not representable in this candidate; quarantine conservatively.
 scrap.push(item);
 }else push(s,item);continue;}
 if(s==='DEMOULDING')releaseMould(item);
 if(s==='DISPATCH'){dispatchAttempts++;if(c.destructiveSampleEveryN&&dispatchAttempts%c.destructiveSampleEveryN===0)samples.push(item);else finished.push(item);continue;}
 const dest=destOf(item,s);if(!dest)throw Error('No route for '+s);pushDest(item,dest,s);}}
function capsBlocked(output,s){const need=new Map();for(const item of output){const d=s==='DEMOULDING'?'AUTOCLAVE':destOf(item,s);if(!d)continue;need.set(d,(need.get(d)||0)+1);}for(const [d,n] of need){const cap=p.stageBufferCaps[d];const occ=q[d].length+transit.filter(t=>t.dest===d).length+pendingTransfers.filter(t=>t.dest===d).length;if(cap!==undefined&&occ>0&&occ+n>cap)return true;}return false;}
// NOTE: DEMOULDING peek counts items against AUTOCLAVE conservatively WITHOUT
// consuming the autoclave rng roll; the roll happens once, at the original
// point inside flushComplete. This keeps caps-on/no-block trajectories
// identical to caps-off (rng stream preserved).
function tryUnblock(){if(!p.stageBufferCaps)return;for(const m of machines){if(!m.job?.blocked)continue;if(!capsBlocked(m.job._v2output||outputOf(m.job,m.e.stage),m.e.stage)){m.job._v2output=m.job._v2output||outputOf(m.job,m.e.stage);flushComplete(m);}}}
function complete(m){const j=m.job;if(!j)return;if(!p.stageBufferCaps){flushComplete(m);return;}const s=m.e.stage;if(s==='DISPATCH'){flushComplete(m);return;}const output=outputOf(j,s);j._v2output=output;if(!capsBlocked(output,s)){flushComplete(m);return;}j.blocked=true;j.running=false;m.blocked=true;releaseOperator(j);trace('STAGE_BLOCKED',m.e.equipmentId+' '+j.id,{jobId:j.id,stage:s});schedule(Math.min(p.workingDays*1440,now+1),'WAKE');}
 function advance(t){const dt=t-now;for(const m of machines){if(m.down)m.downtime+=dt;else if(m.job?.running)m.busy+=dt;else if(m.job?.blocked)m.blockedMin+=dt;}now=t;}
 while(events.length){const ev=events.shift();advance(ev.time);const m=ev.m;switch(ev.kind){
 case 'SHIFT_START':trace('SHIFT_START','calendar');break;
 case 'SHIFT_END':trace('SHIFT_END','calendar');for(const x of machines)if(!x.e.continuousCycleException)pause(x,'SHIFT_END');break;
 case 'STAGE_COMPLETE':if(m.job?.running&&m.job.token===ev.token&&!m.down)complete(m);break;
 case 'MACHINE_FAILURE':if(!m.down){pause(m,'MACHINE_FAILURE');if(m.job&&p.failurePolicy==='RESTART')m.job.remaining=m.job.duration;m.down=true;m.repairToken++;schedule(now+m.e.mttrMinutes,'REPAIR_COMPLETE',m,m.repairToken);trace('MACHINE_FAILURE',m.e.equipmentId);}else seedFailure(m);break;
 case 'REPAIR_COMPLETE':if(ev.token===m.repairToken){m.down=false;trace('REPAIR_COMPLETE',m.e.equipmentId);seedFailure(m);}break;
 case 'PM_START':m.pmDue=true;startPm(m);schedule(now+m.e.pmIntervalMinutes,'PM_START',m);break;
 case 'PM_COMPLETE':if(ev.token===m.repairToken){m.down=false;trace('PM_COMPLETE',m.e.equipmentId);}break;
 case 'RELEASE':{const ri=Math.floor(ev.token/2)+1,rkind=ev.token%2?'FORK':'FRAME';push('COLD_STORAGE',{itemId:rkind+'-'+ri,partType:rkind,lotId:'LOT-'+Math.ceil(ri/25),parts:[rkind+'-'+ri],arrivedStageAtMin:now,reworkCount:0,mould:null});trace('RELEASE',rkind+'-'+ri);break;}
 case 'TRANSIT_DONE':{const ti=transit.findIndex(t=>t.seq===ev.token);if(ti>=0){const done=transit.splice(ti,1)[0];transportDone++;push(done.dest,done.item);transportersFree++;drainTransport();}break;}
 }dispatch();}
 advance(horizon);const active=machines.flatMap(m=>m.job?.items??[]),all=[...Object.values(q).flat(),...active,...transit.map(t=>t.item),...pendingTransfers.map(t=>t.item),...finished,...scrap,...samples];const counts=new Map();for(const i of all)for(const id of i.parts)counts.set(id,(counts.get(id)||0)+1);const conserved=counts.size===gross*2&&[...counts.values()].every(n=>n===1);const held=moulds.filter(m=>m.item!==null);const mouldConserved=held.every(m=>all.filter(i=>i.itemId===m.item&&i.mould===m.id).length===1);
 return {seed:p.seed,completedSaleableBicycles:finished.length,grossStarts:gross,scrappedFrames:scrap.filter(i=>i.partType==='FRAME').length,scrappedForks:scrap.filter(i=>i.partType==='FORK').length,scrappedBikes:scrap.filter(i=>i.partType==='BICYCLE_SET').length,destructiveSamplesTaken:samples.length,reworkCycles,wipCounts:{...Object.fromEntries(Object.entries(q).map(([k,v])=>[k,v.length])),FINISHED_SALEABLE:finished.length,SCRAP_BIN:scrap.length,ACTIVE:active.length},mouldsCurrentlyHeld:held.length,resourceBusyMinutes:Object.fromEntries(machines.map(m=>[m.e.equipmentId,m.busy])),resourceDowntimeMinutes:Object.fromEntries(machines.map(m=>[m.e.equipmentId,m.downtime])),resourceBlockedMinutes:Object.fromEntries(machines.map(m=>[m.e.equipmentId,m.blockedMin||0])),transportCompletedLegs:transportDone,transportPendingEnd:transit.length+pendingTransfers.length,eventLog:log,conserved:conserved&&mouldConserved,finishedGenealogy:finished.map(i=>({serial:i.itemId,components:i.parts})),assumptions:{provenance:'SCENARIO',availabilityModel:'expected calendar failure/PM calibration; not measured',sharedStageUnit:'component except assembly and dispatch'}};
}
function runSeededMonteCarlo(runs,baseSeed,target,build){if(!Number.isInteger(runs)||runs<1||runs>10000)throw Error('Invalid runs');const results=Array.from({length:runs},(_,i)=>runEventDrivenSimulation({...build(baseSeed+i*104729),recordEvents:false}));if(results.some(r=>!r.conserved))throw Error('Conservation failure');const xs=results.map(r=>r.completedSaleableBicycles).sort((a,b)=>a-b),p=q=>xs[Math.floor(q*(xs.length-1))];const probability=xs.filter(x=>x>=target).length/runs;return{runs,p10Saleable:p(.1),p50Saleable:p(.5),p90Saleable:p(.9),probabilityMeetingTargetPct:100*probability,meetsProposed95PctObjective:probability>=.95};}
export { runEventDrivenSimulation, runSeededMonteCarlo, isWithinShift };
export default { runEventDrivenSimulation, runSeededMonteCarlo, isWithinShift };
