import {PROPOSED_EQUIPMENT,makeSyntheticTelemetry} from './factory-twin-commissioning.mjs';

export const REFERENCE_FACTORY_PROFILE=Object.freeze({
 pilot:'CURE-01',sampleIntervalMs:1000,cycleSeconds:60,
 intendedProtocol:'OPC UA · IEC 62541',
 equipment:PROPOSED_EQUIPMENT
});

export const TRIM_REFERENCE_PHASES=Object.freeze([
 {until:4,name:'Idle',clip:null},
 {until:10,name:'Positioning',clip:'TABLE_SLIDE'},
 {until:26,name:'Machining',clip:'SPINDLE_SPIN'},
 {until:32,name:'Unloading',clip:'TABLE_SLIDE'}
]);

export function readTrimReferenceMotion(elapsedSeconds){
 if(!Number.isFinite(elapsedSeconds)||elapsedSeconds<0)return null;
 const elapsed=elapsedSeconds%TRIM_REFERENCE_PHASES.at(-1).until;
 const index=TRIM_REFERENCE_PHASES.findIndex(phase=>elapsed<phase.until);
 const phase=TRIM_REFERENCE_PHASES[index];
 const start=TRIM_REFERENCE_PHASES[index-1]?.until??0;
 return {phase:phase.name,clip:phase.clip,progress:(elapsed-start)/(phase.until-start),elapsed:elapsed-start};
}

const PHASES=Object.freeze([
 {until:.12,name:'Loading',from:0,to:0},
 {until:.45,name:'Ramp',from:0,to:1},
 {until:.75,name:'Hold',from:1,to:1},
 {until:1,name:'Cooldown',from:1,to:0}
]);

export function readReferenceFactorySample(id,elapsedSeconds,now=Date.now()){
 const packet=makeSyntheticTelemetry(id,now);
 if(!packet||!Number.isFinite(elapsedSeconds)||elapsedSeconds<0)return null;
 const sequence=Math.floor(elapsedSeconds)+1;
 if(id==='TRIM-01'){
  const motion=readTrimReferenceMotion(elapsedSeconds);
  return {...packet,sequence,phase:motion.phase};
 }
 if(id!==REFERENCE_FACTORY_PROFILE.pilot)return {...packet,sequence,phase:'Reference sample'};
 const cycleSeconds=Math.floor(elapsedSeconds)%REFERENCE_FACTORY_PROFILE.cycleSeconds;
 const fraction=cycleSeconds/REFERENCE_FACTORY_PROFILE.cycleSeconds;
 const index=PHASES.findIndex(phase=>fraction<phase.until);
 const phase=PHASES[index];
 const start=PHASES[index-1]?.until??0;
 const level=phase.from+(phase.to-phase.from)*(fraction-start)/(phase.until-start);
 // Display-only values for a compressed demo cycle. They are independent of process settings.
 return {...packet,sequence,phase:phase.name,readings:{
  temperatureC:Number((25+100*level).toFixed(1)),
  pressureBar:Number((5*level).toFixed(1)),
  cycleSeconds
 }};
}

export function mountReferenceFactorySimulation(root,{onTrimMotion=()=>{}}={}){
 const equipment=root.querySelector('#command-sim-equipment');
 const run=root.querySelector('#command-sim-run');
 const output=root.querySelector('#command-sim-readings');
 const state=root.querySelector('#command-sim-state');
 for(const asset of REFERENCE_FACTORY_PROFILE.equipment){
  equipment.add(new Option(asset.id+' · '+(asset.id===REFERENCE_FACTORY_PROFILE.pilot?'Autoclave':asset.name),asset.id));
 }
 equipment.value=REFERENCE_FACTORY_PROFILE.pilot;
 let started=performance.now(),elapsed=0,timer=null;
 function render(){
  const seconds=elapsed+(timer===null?0:(performance.now()-started)/1000);
  const sample=readReferenceFactorySample(equipment.value,seconds);
  onTrimMotion(equipment.value==='TRIM-01'?{...readTrimReferenceMotion(seconds),running:timer!==null}:null);
  state.textContent=(timer===null?'Paused':'Running')+' · '+sample.phase+' · Sample '+sample.sequence;
  const units={temperatureC:'Temperature (°C)',pressureBar:'Chamber pressure (bar)',cycleSeconds:'Cycle elapsed (s)'};
  output.replaceChildren(...Object.entries(sample.readings).flatMap(([key,value])=>{
   const label=document.createElement('dt'),reading=document.createElement('dd');
   label.textContent=units[key]??key.replace(/([A-Z])/g,' $1');
   reading.textContent=value;
   return [label,reading];
  }));
 }
 function start(){
  started=performance.now();
  timer=setInterval(render,REFERENCE_FACTORY_PROFILE.sampleIntervalMs);
  run.textContent='Pause simulation';render();
 }
 run.addEventListener('click',()=>{
  if(timer===null){start();return}
  elapsed+=(performance.now()-started)/1000;
  clearInterval(timer);timer=null;run.textContent='Resume simulation';render();
 });
 equipment.addEventListener('change',render);
 start();
 return ()=>clearInterval(timer);
}
