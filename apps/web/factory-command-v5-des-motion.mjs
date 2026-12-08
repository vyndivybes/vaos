// Explicit concept-model bindings; these are not commissioned equipment identities.
import {INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';
import {SCENARIO_STAGE_DEFINITIONS} from './factory-twin-corrected-des-params.mjs';
const scenarioIds=SCENARIO_STAGE_DEFINITIONS.flatMap(([stage,count])=>Array.from({length:count},(_,i)=>stage+'-'+(i+1)));
const placementById=new Map(INDUSTRIAL_LAYOUT.map(p=>[p.id,p.assetId]));
export const DES_MOTION_ASSETS=Object.freeze(Object.fromEntries(scenarioIds.map(id=>{
 const assetId=placementById.get(id);
 if(!assetId)throw Error('Unmapped modeled equipment: '+id);
 return [id,assetId];
})));
const phases={STAGE_START:'running',STAGE_RESUME:'running',STAGE_PAUSE:'paused',
 STAGE_COMPLETE:'idle',MACHINE_FAILURE:'down',REPAIR_COMPLETE:'idle',PM_START:'down',PM_COMPLETE:'idle'};

export function buildDesMotionFrames(events,horizon){
 if(!Array.isArray(events)||!Number.isFinite(horizon)||horizon<0)throw Error('Invalid DES horizon or events');
 const frames=[{timeMin:0,active:[],states:{},event:null}],states=new Map();
 let lastTime=-Infinity;
 for(const event of events){
  const {equipmentId,kind,timeMin}=event;
  if(!Number.isFinite(timeMin)||timeMin<0||timeMin<lastTime)throw Error('Invalid DES event order');
  lastTime=timeMin;
  if(timeMin>horizon)break;
  if(!Object.hasOwn(DES_MOTION_ASSETS,equipmentId)||!Object.hasOwn(phases,kind))continue;
  states.set(equipmentId,phases[kind]);
  // Apply all transitions at the same simulated minute atomically, in kernel order.
  const frame={timeMin,active:[...states].filter(([,state])=>state==='running').map(([id])=>id),states:Object.fromEntries(states),event};
  if(frames.at(-1).timeMin===timeMin)frames[frames.length-1]=frame;
  else frames.push(frame);
 }
 // At horizon, stop preview motion without claiming all production jobs completed.
 const ended={timeMin:horizon,active:[],states:{},event:null,ended:true};
 if(frames.at(-1).timeMin===horizon)frames[frames.length-1]=ended;
 else frames.push(ended);
 return frames;
}

// Reference motion is illustrative. DES replay gates mechanisms; the autoclave
// door clip is a loading demonstration, never a modeled curing motion.
export function desAnimationDirective(id,frame,{playing=true,reducedMotion=false}={}){
 if(reducedMotion)return 'RESET';
 if(frame===null)return playing?'PLAY':'PAUSE';
 if(frame?.ended||id==='AUTOCLAVE-1')return 'RESET';
 const state=frame?.states?.[id]??(frame?.active?.includes(id)?'running':'idle');
 if(state==='running')return playing?'PLAY':'PAUSE';
 if(state==='paused'||state==='down')return 'PAUSE';
 return 'RESET';
}
