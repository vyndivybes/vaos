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

// Lifecycle states observable from DES machinery transitions. STAGE_COMPLETE
// returns a machine to idle while incrementing its completion count, so the
// full Idle -> Running -> {Paused|Down|Idle(Completed)} loop is represented.
export const MACHINERY_LIFECYCLE_STATES = Object.freeze(['idle', 'running', 'paused', 'down']);
const durationBucket = (state) =>
  state === 'running' ? 'runningMinutes' : state === 'paused' ? 'pausedMinutes' : state === 'down' ? 'downMinutes' : 'idleMinutes';

/**
 * Bind every mapped machine to its DES transitions and dwell time.
 * Pure projection of `buildDesMotionFrames` output plus the raw event log:
 * `completions` counts STAGE_COMPLETE (a job finished on that machine),
 * `transitions` counts all lifecycle events, and the *_Minutes buckets give
 * modeled dwell in each state. Nothing is claimed as measured telemetry.
 */
export function summarizeMachineryStates(frames, events = []) {
  if (!Array.isArray(frames) || frames.length < 1) throw Error('Invalid DES frames');
  if (!Array.isArray(events)) throw Error('Invalid DES events');
  const ids = Object.keys(DES_MOTION_ASSETS);
  const machines = Object.fromEntries(
    ids.map((id) => [id, { statesSeen: [], transitions: 0, completions: 0, runningMinutes: 0, pausedMinutes: 0, downMinutes: 0, idleMinutes: 0 }]),
  );
  for (let i = 0; i < frames.length - 1; i++) {
    const span = frames[i + 1].timeMin - frames[i].timeMin;
    if (!(span > 0)) continue;
    for (const id of ids) {
      const state = frames[i].states?.[id] ?? 'idle';
      machines[id][durationBucket(state)] += span;
    }
  }
  for (const event of events) {
    const machine = machines[event?.equipmentId];
    if (!machine || !Object.hasOwn(phases, event.kind)) continue;
    machine.transitions++;
    if (event.kind === 'STAGE_COMPLETE') machine.completions++;
    const state = phases[event.kind];
    if (!machine.statesSeen.includes(state)) machine.statesSeen.push(state);
  }
  return {
    machines,
    totalCompletions: ids.reduce((n, id) => n + machines[id].completions, 0),
    lifecycleStates: MACHINERY_LIFECYCLE_STATES,
  };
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
