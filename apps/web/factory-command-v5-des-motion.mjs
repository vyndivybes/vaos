// Explicit concept-model bindings; these are not commissioned equipment identities.
export const DES_MOTION_ASSETS=Object.freeze({
 'PLY_CUTTING-1':'PLY_CUTTER', 'FRAME_MOULDING-1':'FRAME_PRESS',
 'FRAME_MOULDING-2':'FRAME_PRESS', 'FORK_MOULDING-1':'FORK_PRESS',
 'MACHINING-1':'CNC_TRIM', 'INSPECTION-1':'NDT_METROLOGY'
});
const phases={STAGE_START:'running',STAGE_RESUME:'running',STAGE_PAUSE:'paused',
 STAGE_COMPLETE:'idle',MACHINE_FAILURE:'down',REPAIR_COMPLETE:'idle',PM_START:'down',PM_COMPLETE:'idle'};

export function buildDesMotionFrames(events,horizon){
 const frames=[{timeMin:0,active:[],event:null}], states=new Map();
 for(const event of events){
  const {equipmentId,kind,timeMin}=event;
  if(!Object.hasOwn(DES_MOTION_ASSETS,equipmentId)||!Object.hasOwn(phases,kind))continue;
  if(timeMin>horizon)break;
  const phase=phases[kind];
  states.set(equipmentId,phase);
  // Apply all transitions at the same simulated minute atomically, in kernel order.
  const frame={timeMin,active:[...states].filter(([,state])=>state==='running').map(([id])=>id),event};
  if(frames.at(-1).timeMin===timeMin)frames[frames.length-1]=frame;
  else frames.push(frame);
 }
 frames.push({timeMin:horizon,active:[],event:null,ended:true});
 return frames;
}
