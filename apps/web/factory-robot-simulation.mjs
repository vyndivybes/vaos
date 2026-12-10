// Browser-only simulation. No network, PLC writes, vendor commands or production inventory.
const cell=(id,equipmentId,model,payloadKg,reachM,zone,source)=>Object.freeze({id,equipmentId,model,payloadKg,reachM,zone,source,axes:6,physicalAuthorized:false,geometry:'REPRESENTATIVE_NOT_OEM_CAD'});
export const ROBOT_CELLS=Object.freeze([
 cell('ply','ROBOT-PLY-01','FANUC LR Mate 200iD/7LC',7,.911,'preparation','https://www.fanucamerica.com/products/robot/lr-mate-200id-7lc'),
 cell('paint','ROBOT-PAINT-01','FANUC P-40iA',5,1.3,'paint-booth','https://www.fanucamerica.com/products/robot/p-40ia'),
 cell('store','ROBOT-STORE-01','FANUC M-20iD/25',25,1.831,'store01','https://www.fanucamerica.com/products/robot/m-20id-25')
]);
const items=Object.freeze({
 'PLY-DEMO-01':{cell:'ply',bin:'PLY-A01',lot:'SYNTHETIC-P1',revision:'DEMO',massKg:.25},
 'PLY-DEMO-02':{cell:'ply',bin:'PLY-B01',lot:'SYNTHETIC-P2',revision:'DEMO',massKg:.35},
 'KIT-DEMO-01':{cell:'store',bin:'ST-A01',lot:'SYNTHETIC-S1',revision:'DEMO',massKg:5},
 'KIT-DEMO-02':{cell:'store',bin:'ST-B01',lot:'SYNTHETIC-S2',revision:'DEMO',massKg:8},
 'FRAME-DEMO-01':{cell:'paint',bin:'FIXTURE-01',lot:'SYNTHETIC-F1',revision:'DEMO',massKg:0},
 'FRAME-DEMO-02':{cell:'paint',bin:'FIXTURE-01',lot:'SYNTHETIC-F2',revision:'DEMO',massKg:0}
});
const phases=Object.freeze({store:['IDENTIFY','PICK','TRANSFER','PLACE'],issue:['VERIFY_REQUEST','PICK','TRANSFER','HANDOVER'],coat:['VERIFY_FIXTURE','COAT_PASS','COAT_PASS_RETURN','INSPECTION_HOLD']});
export function createRobotSimulation(){
 const state=Object.fromEntries(ROBOT_CELLS.map(c=>[c.id,{status:'IDLE',inventory:[],handover:null,job:null,completed:[],phase:0}]));
 const snapshot=()=>JSON.parse(JSON.stringify(state));
 const reject=reason=>({ok:false,reason});
 function submit(id,action,item,options={}){
  const s=state[id],spec=items[item],robot=ROBOT_CELLS.find(c=>c.id===id);
  if(!s||!spec||spec.cell!==id||!robot||options?.physicalAuthorized||!Object.hasOwn(phases,action))return reject('INVALID_SCENARIO_REQUEST');
  if(s.job)return reject('CELL_BUSY');
  if((id==='paint')!==(action==='coat'))return reject('WRONG_CELL');
  if(action==='coat'&&(options.fixtureReady!==true||s.completed.includes(item)))return reject('FIXTURE_OR_INSPECTION_HOLD');
  const held=s.inventory.find(x=>x.item===item);
  if(action==='store'&&(held||s.completed.includes(item)||s.inventory.some(x=>x.bin===spec.bin)))return reject('DUPLICATE_OR_BIN_OCCUPIED');
  if(action==='issue'&&!held)return reject('STOCK_NOT_AVAILABLE');
  // Conservative synthetic tool allowance, not an approved physical load case.
  if(spec.massKg+(id==='store'?4:1)>robot.payloadKg)return reject('PAYLOAD_HOLD');
  s.job={action,item,bin:spec.bin,lot:spec.lot,revision:spec.revision};s.phase=0;s.status=phases[action][0];s.handover=null;
  return {ok:true};
 }
 function step(id){
  const s=state[id];if(!s?.job)return false;
  const j=s.job;
  s.phase++;
  if(s.phase<phases[j.action].length){s.status=phases[j.action][s.phase];return true;}
  if(j.action==='store'){s.inventory.push({...j});s.status='STORED';}
  if(j.action==='issue'){s.inventory=s.inventory.filter(x=>x.item!==j.item);s.handover=j.item;s.completed.push(j.item);s.status='HANDOVER_COMPLETE';}
  if(j.action==='coat'){s.completed.push(j.item);s.status='INSPECTION_HOLD';}
  s.job=null;return true;
 }
 return {submit,step,snapshot};
}
export const robotSimulation=createRobotSimulation();
export function mountRobotSimulationPanel(host,{onFocus=()=>{}}={}){
 if(!host?.ownerDocument)return ()=>{};
 const doc=host.ownerDocument;
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n};
 const nodes=new Map();
 for(const c of ROBOT_CELLS){
  const card=el('section');card.className='command-panel';card.dataset.robotCell=c.id;
  card.append(el('h3',c.model),el('p',c.equipmentId+' · '+c.payloadKg+' kg · '+c.reachM+' m · SCENARIO'));
  const label=el('label','Synthetic item '),select=el('select');
  for(const [id,spec] of Object.entries(items))if(spec.cell===c.id){const option=el('option',id+' → '+spec.bin);option.value=id;select.append(option)}
  label.append(select);card.append(label);
  const controls=el('div');controls.className='command-product-controls';
  const status=el('p');status.setAttribute('role','status');
  const inventory=el('p'),buttons=[];
  const error=el('p');error.setAttribute('role','status');
  let fixture=null;
  if(c.id==='paint'){const l=el('label',' Synthetic fixture ready ');fixture=el('input');fixture.type='checkbox';l.append(fixture);controls.append(l);}
  for(const [action,title] of c.id==='paint'?[['coat','Simulate coating']]:[['store',c.id==='ply'?'Sort into ply tray':'Receive and stack'],['issue','Request and hand over']]){
   const button=el('button',title);button.type='button';buttons.push(button);
   button.addEventListener('click',()=>{const result=robotSimulation.submit(c.id,action,select.value,{fixtureReady:fixture?.checked===true});error.textContent=result.ok?'':result.reason;refresh();});
   controls.append(button);
  }
  const focus=el('button','Locate robot in factory');focus.type='button';focus.addEventListener('click',()=>onFocus(c));controls.append(focus);
  card.append(controls,status,inventory,error);host.append(card);nodes.set(c.id,{status,inventory,buttons});
 }
 function refresh(){const state=robotSimulation.snapshot();for(const [id,n] of nodes){const s=state[id];n.status.textContent=s.status+(s.job?' · '+s.job.item+' · '+s.job.bin:'');n.inventory.textContent='Simulation inventory: '+(s.inventory.map(x=>x.item+' @ '+x.bin).join(', ')||'empty')+(s.handover?' · Handed over '+s.handover:'');for(const b of n.buttons)b.disabled=!!s.job;}}
 const timer=setInterval(()=>{if(doc.hidden)return;for(const c of ROBOT_CELLS)robotSimulation.step(c.id);refresh();},1100);
 refresh();
 return ()=>clearInterval(timer);
}
