import engine from './factory-twin-enhanced-des.mjs';
import {buildEnhancedScenarioParams} from './factory-twin-enhanced-scenario.mjs';
import {getCommandFacility} from './factory-command-v5-facilities.mjs';
import {buildDesMotionFrames,summarizeMachineryStates} from './factory-command-v5-des-motion.mjs';

// Concept-layout links, not a one-to-one binding to commissioned devices.
const zones={
 COLD_STORAGE:'prepreg-storage',PLY_CUTTING:'prepreg-laser',KITTING:'preparation',
 FRAME_LAYUP:'jigs-moulds',FORK_LAYUP:'jigs-moulds',FRAME_MOULDING:'jigs-moulds',FORK_MOULDING:'jigs-moulds',
 DEMOULDING:'frame-dressing',AUTOCLAVE:'curing',MACHINING:'frame-dressing',INSPECTION:'frame-qa',
 SURFACE_PREP:'paint-booth',PAINTING:'paint-booth',DRYING:'paint-booth',ASSEMBLY:'production',DISPATCH:'dispatch'
};

export function runManufacturingWorkflow(scenario){
 const params=buildEnhancedScenarioParams(scenario);
 const result=engine.runEventDrivenSimulation({...params,recordEvents:true});
 if(!result.conserved)throw new Error('Scenario did not conserve components and moulds');
 const row=(stage,extra)=>({stage,zone:zones[stage],jobs:0,units:0,...extra});
 const stages=params.stages.map(({stage})=>row(stage,{queued:result.wipCounts[stage]}));
 const byStage=new Map(stages.map(entry=>[entry.stage,entry]));
 const assembly=params.equipment.filter(asset=>asset.stage==='ASSEMBLY').map(({stage,equipmentId:id})=>row(stage,{id}));
 const byStation=new Map(assembly.map(entry=>[entry.id,entry]));
 for(const event of result.eventLog){
  if(event.kind!=='STAGE_COMPLETE')continue;
  // Completions count work processed, not first-pass yield; rework may revisit a stage.
  const units=event.items.length/(event.stage==='ASSEMBLY'?2:1);
  for(const entry of [byStage.get(event.stage),byStation.get(event.equipmentId)].filter(Boolean)){
   entry.jobs++;entry.units+=units;
  }
 }
 return {scenario,status:'SCENARIO_ONLY',seed:result.seed,days:params.workingDays,conserved:result.conserved,
  admitted:result.admittedGrossStarts,unadmitted:result.unadmittedOrders,
  stages,assembly,example:result.finishedGenealogy[0]??null,
 motionFrames:buildDesMotionFrames(result.eventLog,params.workingDays*1440),
  machineryStates:summarizeMachineryStates(buildDesMotionFrames(result.eventLog,params.workingDays*1440),result.eventLog),
  dispatch:{completed:byStage.get('DISPATCH').units,saleable:result.completedSaleableBicycles,
   sampled:result.destructiveSamplesTaken,scrapped:result.scrappedBikes,sampleInterval:params.destructiveSampleEveryN??null}};
}

export function setupManufacturingWorkflow(root,selectFacility,onReplay=()=>{},motionControls){
 const form=root.querySelector('form'),scenario=root.querySelector('select');
 const status=root.querySelector('[role="status"]'),output=root.querySelector('[data-workflow-output]');
 const element=(tag,text)=>{const node=root.ownerDocument.createElement(tag);node.textContent=text;return node};
 const zoneButton=id=>{
  const button=element('button',getCommandFacility(id).name);
  button.type='button';button.onclick=()=>selectFacility(id);
  return button;
 };
 form.onsubmit=event=>{
  event.preventDefault();
  onReplay(null);
  output.replaceChildren();
  if(motionControls){motionControls.hidden=true;motionControls.replaceChildren();}
  try{
   const e=runManufacturingWorkflow(scenario.value),d=e.dispatch;
   const timeline=element('input','');timeline.type='range';timeline.min=0;timeline.max=e.motionFrames.length-1;timeline.value=0;
   const timelineLabel=element('label','Modeled machinery transitions ');timelineLabel.append(timeline);
   const readout=element('p','');readout.setAttribute('role','status');
   const exit=element('button','Return scene to reference motion');exit.type='button';
   const showFrame=()=>{
    const frame=e.motionFrames[Number(timeline.value)];
    const text=`${e.scenario} · modeled minute ${frame.timeMin.toFixed(1)} · ${frame.ended?'horizon reached — preview stopped':frame.event?`${frame.event.kind.replaceAll('_',' ')} (${frame.event.equipmentId})`:'start'} · ${frame.active.join(', ')||'no mapped machines'} active · ${Object.entries(frame.states??{}).filter(([,state])=>state==='down'||state==='paused').map(([id,state])=>`${id}: ${state}`).join(', ')||'no mapped paused/down states'}`;
    readout.textContent=text;timeline.setAttribute('aria-valuetext',text);onReplay({frame,text});
   };
   timeline.oninput=showFrame;
   exit.onclick=()=>{onReplay(null);readout.textContent='Reference motion restored. Move the slider to return to the modeled timeline.';};
   (motionControls??output).append(timelineLabel,readout,exit,element('p','Mint markers show modeled activity. Paused/down mechanisms do not run. The autoclave door remains at its reference position during DES replay, not a certified interlock. Scrub to preview concept motion, not machine-speed playback or live equipment. Multiple changes at one minute are applied together.'));
   if(motionControls){
    motionControls.hidden=false;
    const link=element('a','View simulated machinery at the scene');link.href='#command-motion-controls';output.append(link);
   }
   showFrame();
   const rows=element('ul','');
   for(const s of e.stages){
    const unit=['ASSEMBLY','DISPATCH'].includes(s.stage)?'bicycle sets':'components';
    const item=element('li',s.stage.replaceAll('_',' ')+' · '+s.units+' '+unit+' processed in '+s.jobs+' jobs · '+s.queued+' input items queued at horizon · ');
    item.append(zoneButton(s.zone));rows.append(item);
   }
   const stations=element('ul','');
   for(const s of e.assembly)stations.append(element('li',s.id+' · '+s.units+' frame/fork pairs processed in '+s.jobs+' jobs'));
   output.append(element('h4','Independent frame and fork branches and shared stages'),rows,
    element('h4','Compatible pairing across four modeled assembly stations'),stations,zoneButton('production'),
    element('p',e.example?'Example saleable set: '+e.example.serial+' · '+e.example.components.join(' + ')+
      ' · frame '+e.example.frameVariant+' / fork '+e.example.forkVariant:'No saleable genealogy in this run.'),
    element('h4','Modeled final QA and dispatch'),
    element('p',d.completed+' sets processed · '+d.saleable+' saleable after modeled QA · '+d.scrapped+' bicycle sets scrapped · '+d.sampled+
      ' destructive samples excluded from saleable output. '+(d.sampleInterval?`Every ${d.sampleInterval}th set that clears modeled scrap is sampled.`:'Destructive sampling is disabled in this scenario.')),
    element('p','Final QA outcomes are modeled inside DISPATCH; the layout has a separate QA zone, but the DES does not time it separately.'),
    zoneButton('quality'),documentText(' · '),zoneButton('dispatch'));
   status.textContent=`SCENARIO ONLY · ${e.scenario} · seed ${e.seed} · ${e.days} modeled working days · ${e.admitted} orders admitted / ${e.unadmitted} unadmitted · conservation check passed.`;
  }catch{
   onReplay(null);
   if(motionControls){motionControls.hidden=true;motionControls.replaceChildren();}
   output.replaceChildren();status.textContent='HOLD · Could not calculate conserved scenario evidence.';
  }
 };
 function documentText(text){return root.ownerDocument.createTextNode(text)}
}