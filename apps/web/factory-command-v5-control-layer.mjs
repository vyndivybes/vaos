// Scenario-only control visualization: no hardware communication, no production authority.
import {DES_MOTION_ASSETS} from './factory-command-v5-des-motion.mjs';
import {INDUSTRIAL_LAYOUT,industrialPlacementPose} from './factory-twin-industrial-layout.mjs';
export const CONTROL_STATE_COLORS=Object.freeze({reference:'#718ea5',idle:'#8e9fae',running:'#43e2a7',paused:'#f7ba4d',down:'#ff6873',complete:'#64b5f6',unavailable:'#59616e'});
export const LAB_METHOD_RIGS=Object.freeze(['TEST-01','TEST-02','TEST-01','TEST-03','TEST-02','TEST-04','TEST-04']);
export function projectMachineIndicator(id,frame,playing,plcSample,mapped){
 const source='SCENARIO_ONLY';
 if(id==='AUTOCLAVE-1'&&plcSample){
  const allowed=['INTERLOCK_CHECK','PURGE_VACUUM','RAMP_TO_CURE','CURE_DWELL','CONTROLLED_COOLDOWN','VENT_AND_COMPLETE','COMPLETE','FAULT_ABORT_COOLDOWN','SAFE_HOLD'];
  const fields=['minute','chamberTempC','pressureBar','vacuumBagKpa','heaterDutyPct'];
  if(!allowed.includes(plcSample.state)||!fields.every(k=>Number.isFinite(plcSample[k]))||plcSample.minute<0||plcSample.pressureBar<0||plcSample.heaterDutyPct<0||plcSample.heaterDutyPct>100||typeof plcSample.ventValveOpen!=='boolean'){
   return {id,state:'unavailable',source:'VIRTUAL_PLC_INVALID',physicalControl:false};
  }
  const state=['SAFE_HOLD','FAULT_ABORT_COOLDOWN'].includes(plcSample.state)?'down':plcSample.state==='COMPLETE'?'complete':plcSample.state==='INTERLOCK_CHECK'?'paused':'running';
  return {id,state,source:'VIRTUAL_PLC',minute:plcSample.minute,phase:plcSample.state,temperatureC:plcSample.chamberTempC,pressureBar:plcSample.pressureBar,vacuumKpa:plcSample.vacuumBagKpa,heaterPct:plcSample.heaterDutyPct,ventOpen:plcSample.ventValveOpen,physicalControl:false};
 }
 if(!mapped)return {id,state:'unavailable',source:'NO_MODELED_SIGNAL',physicalControl:false};
 if(!frame)return {id,state:'reference',source:'REFERENCE_MOTION',physicalControl:false};
 if(frame.ended)return {id,state:'idle',source:'DES_HORIZON',minute:frame.timeMin,physicalControl:false};
 const candidate=frame.states?.[id]??(frame.active?.includes(id)?'running':'idle');
 const state=['idle','running','paused','down'].includes(candidate)?candidate:'unavailable';
 return {id,state:state==='running'&&!playing?'paused':state,source:'DES_REPLAY',minute:frame.timeMin,physicalControl:false};
}
export function buildFactoryControlLayer({box,material,bounds,screenMeshes=new Map(),notify=()=>{}}){
 const colors=Object.fromEntries(Object.entries(CONTROL_STATE_COLORS).map(([key,value])=>[key,material('scenario indicator '+key,value,.02,.46,value)]));
 const enclosure=material('virtual HMI surround','#213642',.25,.5);
 const pcb=material('reference PCB substrate','#236a51',.1,.65),chip=material('reference IC','#111b25',.12,.5),contact=material('reference contacts','#c4a35b',.55,.35);
 const entries=new Map();
 let frame=null,playing=true,plcSample=null,labSample=null;
 for(const asset of INDUSTRIAL_LAYOUT){
  const pose=industrialPlacementPose(asset,bounds[asset.assetId]);
  const y=pose.height+.13;
  const backing=box('virtual HMI '+asset.id,.38,.24,.075,asset.x,y,asset.z,enclosure);
  const board=box('virtual PCB '+asset.id,.35,.20,.018,asset.x,y,asset.z+.044,pcb);
  const ic=box('reference control IC '+asset.id,.12,.08,.022,asset.x-.07,y,asset.z+.065,chip);
  const terminals=box('reference terminal strip '+asset.id,.29,.025,.024,asset.x,y-.078,asset.z+.06,contact);
  const lamp=box('state indicator '+asset.id,.075,.075,.03,asset.x+.10,y+.035,asset.z+.07,colors.unavailable);
  for(const mesh of [backing,board,ic,terminals,lamp]){mesh.isPickable=true;mesh.metadata={equipmentId:asset.id,assetId:asset.assetId,zoneId:asset.zoneId,controlBoard:true};}
  entries.set(asset.id,{lamp,screens:screenMeshes.get(asset.id)||[]});
 }
 const read=id=>{if(!entries.has(id))return null;if(labSample?.rig===id)return {id,state:labSample.state,source:labSample.source,physicalControl:false};return projectMachineIndicator(id,frame,playing,plcSample,Object.hasOwn(DES_MOTION_ASSETS,id));};
 function update(){
  for(const [id,{lamp,screens}] of entries){
   const state=read(id);const mat=colors[state.state]||colors.unavailable;
   lamp.material=mat;
   for(const screen of screens)screen.material=mat;
  }
  notify();
 }
 update();
 return {read,setFrame(next){frame=next;update();},setPlaying(next){playing=Boolean(next);update();},setPlcSample(next){plcSample=next;update();},setLabSample(next){labSample=next;update();}};
}

// A virtual PLC sample supersedes the DES activity marker on the autoclave.
export function shouldShowDesActivity(id,frame,playing,plcSample){
 return !(id==='AUTOCLAVE-1'&&plcSample)&&Boolean(frame?.active?.includes(id))&&projectMachineIndicator(id,frame,playing,null,true).state==='running';
}
