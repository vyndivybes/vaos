import {utilityTopology, estimateUtilityLoad, UTILITY_LOAD_IDS} from './factory-command-v5-utility-model.mjs';
// Utility & controls spine audit for the 300 frames + forks / month design target.
// Every row is a DESIGN CONCEPT: capacities need vendor sizing and site survey.
// Nothing here is observed plant data, a purchase order or a certified rating.
export const DESIGN_TARGET_PER_MONTH = 300;
export const SPINE_TRUTH = 'DESIGN CONCEPT · not commissioned · no live OT/PLC';

// phase: first progressive-startup phase that needs the item.
// inTwin: already represented as equipment or a room in the existing 3D twin.
const item = (id, group, name, spec, phase, inTwin = false) => Object.freeze({ id, group, name, spec, phase, inTwin });

export const SPINE_GROUPS = Object.freeze([
  ['electrical', 'Electrical power'],
  ['pneumatic', 'Compressed air'],
  ['vacuum', 'Vacuum'],
  ['thermal', 'Cleanroom, cooling & cold chain'],
  ['extraction', 'Dust extraction & cure'],
  ['process', 'Process machinery'],
  ['controls', 'Controls, PCB & instrumentation']
]);

export const SPINE_ITEMS = Object.freeze([
  item('el-ht', 'electrical', 'HT incomer + distribution transformer', 'Sized after connected-load list; 415 V 3-phase LT side', 1),
  item('el-pcc', 'electrical', 'Power Control Centre (PCC)', 'Main LT incomer, bus-section, metering', 1),
  item('el-mcc', 'electrical', 'Motor Control Centre (MCC)', 'Compressor, vacuum, AHU, chiller, extraction feeders', 1),
  item('el-apfc', 'electrical', 'APFC panel', 'Power-factor correction for inductive load', 2),
  item('el-dg', 'electrical', 'DG set + changeover', 'Backup for autoclave cure completion and cold storage', 1),
  item('el-ups', 'electrical', 'Online UPS', 'Keeps PLC, DAQ and network alive through transfers', 1),
  item('el-earth', 'electrical', 'Earthing, lightning & surge protection', 'Needed for sensitive instrumentation', 1),
  item('el-ems', 'electrical', 'Energy metering (sub-meters)', 'Per-utility kWh for later cost evidence', 2),

  item('air-comp', 'pneumatic', 'Rotary screw air compressor', '8–10 bar design range', 1),
  item('air-dryer', 'pneumatic', 'Refrigerated air dryer + filters', 'Dry, oil-free air for presses, tools and paint', 1),
  item('air-tank', 'pneumatic', 'Air receiver tank', 'Buffers press and tool demand', 1),
  item('air-loop', 'pneumatic', 'Distribution loop + drains', 'Ring main with condensate separator', 1),

  item('vac-skid', 'vacuum', 'Central vacuum pump skid', 'Down to about −0.95 bar for bagging', 1),
  item('vac-trap', 'vacuum', 'Resin cold trap + manifold', 'Protects pumps; per-station vacuum ports', 2),

  item('th-ahu', 'thermal', 'Cleanroom AHU with HEPA', 'Prepreg storage, cutting and layup rooms', 1, true),
  item('th-chiller', 'thermal', 'Process chiller', 'Cooling for presses, autoclave and AHU coils', 2),
  item('th-dehum', 'thermal', 'Dehumidification', 'Humidity control for prepreg handling', 2),
  item('th-cold', 'thermal', 'Prepreg cold storage', 'Freezer capacity for sealed rolls', 1, true),

  item('ex-dust', 'extraction', 'Class-H carbon-dust extraction', 'Conductive-dust rated collector for dressing and trimming', 1, true),
  item('ex-paint', 'extraction', 'Paint booth filtration', 'Enclosed booth with filtered exhaust', 2, true),
  item('ex-ir', 'extraction', 'IR cure oven', 'Cures paint and coatings after the booth', 2),

  item('pr-auto', 'process', 'Autoclave', 'Cures loaded moulds', 1, true),
  item('pr-cut', 'process', 'Prepreg laser cutter', 'Enclosed cutter with local extraction', 1, true),
  item('pr-press', 'process', 'Heated bladder-moulding presses', 'Multi-daylight; added as volume ramps', 2),
  item('pr-cnc', 'process', 'CNC trimmer', 'Trims and finishes cured frames', 2),
  item('pr-fork', 'process', 'Fork press', 'Forms fork components', 2),
  item('pr-ndt', 'process', 'Ultrasonic NDT station', 'Non-destructive inspection of cured parts', 2),
  item('pr-jig', 'process', 'Alignment jig', 'Frame geometry check before paint', 1, true),

  item('ct-plc', 'controls', 'PLC cabinets (per cell)', 'Cell logic, interlocks and recipe execution', 1),
  item('ct-daq', 'controls', 'DAQ / thermocouple boards (PCB)', 'Cure-profile, pressure and vacuum logging', 1),
  item('ct-safety', 'controls', 'Safety relays + E-stop network', 'Guarding and press interlocks', 1),
  item('ct-hmi', 'controls', 'HMI panels + industrial switch', 'Operator interface and plant network', 2),
  item('ct-scada', 'controls', 'SCADA / historian gateway', 'Only link to VAOS once commissioned', 3)
]);

export const SPINE_PHASES = Object.freeze([
  Object.freeze({ id: 1, name: 'Phase 1 · Pilot cell', months: '1–12' }),
  Object.freeze({ id: 2, name: 'Phase 2 · Ramp', months: '13–24' }),
  Object.freeze({ id: 3, name: 'Phase 3 · Full rate', months: '25–36' })
]);

export function spineForPhase(phase) {
  const p = Math.min(3, Math.max(1, Math.trunc(Number(phase)) || 1));
  const rows = SPINE_ITEMS.filter(row => row.phase <= p);
  const modelled = rows.filter(row => row.inTwin).length;
  const meta = SPINE_PHASES.find(row => row.id === p);
  return {
    phase: p, name: meta.name, months: meta.months,
    designShareOfTarget: null,
    designUnitsPerMonth: null,
    required: rows.length, modelled, missingInTwin: rows.length - modelled, rows
  };
}

const el = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};

export function mountUtilitySpine(host) {
  if (!host || typeof document === 'undefined') return null;
  const head = el('p', SPINE_TRUTH, 'spine-truth');
  const switcher = el('div', undefined, 'spine-phases');
  switcher.setAttribute('role', 'group');
  switcher.setAttribute('aria-label', 'Progressive startup phase');
  const summary = el('p', undefined, 'spine-summary');
  summary.setAttribute('role', 'status');
  const table = el('div', undefined, 'spine-groups');
  const planNote=el('p','HOLD · awaiting approved VYNDI plan','spine-summary');
  planNote.setAttribute('role','status');
  let plan=null,currentPhase=1;
  const inputs=new Map();
  const calculator=el('details',undefined,'spine-calculator');calculator.append(el('summary','Electrical energy estimate · scenario inputs only'));
  const form=el('form',undefined,'spine-load-form');
  const field=(label,type,min,max,step)=>{
    const wrap=el('label',label+' '),control=el(type==='select'?'select':'input');
    if(type!=='select'){control.type=type;control.min=String(min);control.max=String(max);control.step=String(step);}
    wrap.append(control);form.append(wrap);return control;
  };
  const equipment=field('Equipment','select');
  const quantity=field('Quantity','number',1,1000,1);
  const rating=field('Electrical input (kW each)','number',0,10000,'any');
  const hours=field('Available operating hours/month','number',0,744,'any');
  const duty=field('Mean load factor (0–1)','number',0,1,'any');
  const tariff=field('Electricity tariff (INR/kWh, optional)','number',0,1000,'any');
  for(const input of [quantity,rating,hours,duty])input.required=true;
  const save=el('button','Set scenario input');save.type='submit';form.append(save);
  const clear=el('button','Remove selected input');clear.type='button';form.append(clear);
  const estimate=el('p');estimate.setAttribute('role','status');
  calculator.append(el('p','Enter documented equipment input ratings or explicit assumptions. Not measured demand, peak kVA, equipment sizing or procurement authority.'),form,estimate);
  function restoreInputs(){const row=inputs.get(equipment.value);quantity.value=row?.quantity??'';rating.value=row?.ratedInputKw??'';hours.value=row?.hours??'';duty.value=row?.dutyFactor??'';}
  function showEstimate(){
    const required=spineForPhase(currentPhase).rows.filter(r=>UTILITY_LOAD_IDS.includes(r.id)).map(r=>r.id);
    const active=required.flatMap(id=>inputs.has(id)?[inputs.get(id)]:[]);
    const result=estimateUtilityLoad(required,active,tariff.value===''?null:tariff.valueAsNumber);
    const n=v=>v===null?'Unknown':v.toLocaleString('en-IN',{maximumFractionDigits:2});
    estimate.textContent=result.status+' · '+active.length+'/'+required.length+' listed load inputs · connected subtotal '+n(result.connectedKw)+' kW · monthly energy '+n(result.energyKwh)+' kWh · energy charge INR '+n(result.costInr)+'. Missing inputs are not zero. Excludes demand charges and taxes.';
  }
  equipment.addEventListener('change',restoreInputs);tariff.addEventListener('input',showEstimate);
  clear.addEventListener('click',()=>{inputs.delete(equipment.value);restoreInputs();showEstimate()});
  form.addEventListener('submit',event=>{event.preventDefault();if(!form.reportValidity())return;
    inputs.set(equipment.value,{id:equipment.value,quantity:quantity.valueAsNumber,ratedInputKw:rating.valueAsNumber,hours:hours.valueAsNumber,dutyFactor:duty.valueAsNumber});showEstimate();});
  function renderPlan(){const p=plan?.status==='APPROVED_PLAN_ONLY'?plan.phases.find(x=>x.phase===currentPhase):null;
    planNote.textContent=p?'Approved demand plan · revision '+plan.revision+' · '+p.from+' to '+p.to+' · '+p.minUnits+'–'+p.maxUnits+' planned units/month · '+p.totalUnits+' units in phase. Not physical production or installed capacity.':'HOLD · no current approved 36-month demand plan. Phase output is not inferred.';
  }
  document.addEventListener('vaos:utility-plan',event=>{plan=event.detail;renderPlan()});
  const buttons = SPINE_PHASES.map(meta => {
    const button = el('button', meta.name + ' (months ' + meta.months + ')');
    button.type = 'button';
    button.addEventListener('click', () => render(meta.id));
    switcher.append(button);
    return button;
  });
  function render(phase) {
    const data = spineForPhase(phase);
    currentPhase=data.phase;
    host.dataset.utilityPhase=String(data.phase);
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(SPINE_PHASES[i].id === data.phase)));
    summary.textContent = data.name + ' · '+DESIGN_TARGET_PER_MONTH+' saleable bicycles/month full-rate design target (not actual). '+data.required+' proposed register items; '+data.modelled+' reference representation flags, '+data.missingInTwin+' not represented by those flags. '+utilityTopology(data.phase).length+' conceptual dependency links. No MEP routing or rating verified.';
    renderPlan();
    const selected=equipment.value;
    equipment.replaceChildren(...data.rows.filter(row=>UTILITY_LOAD_IDS.includes(row.id)).map(row=>{
      const option=el('option',row.name);option.value=row.id;return option;
    }));
    if([...equipment.options].some(x=>x.value===selected))equipment.value=selected;
    restoreInputs();showEstimate();
    document.dispatchEvent(new CustomEvent('vaos:utility-phase',{detail:{phase:data.phase}}));
    table.replaceChildren();
    for (const [groupId, label] of SPINE_GROUPS) {
      const rows = data.rows.filter(row => row.group === groupId);
      if (!rows.length) continue;
      const section = el('section', undefined, 'spine-group');
      section.append(el('h3', label));
      const list = el('ul');
      for (const row of rows) {
        const li = el('li');
        li.append(el('strong', row.name), el('span', ' — ' + row.spec),
          el('em', row.inTwin ? ' · reference representation' : ' · not modelled', row.inTwin ? 'spine-in' : 'spine-out'));
        list.append(li);
      }
      section.append(list);
      table.append(section);
    }
  }
  host.replaceChildren(head, switcher, summary, planNote, calculator, table);
  render(1);
  return { render };
}

if (typeof document !== 'undefined') {
  const mount = () => mountUtilitySpine(document.getElementById('command-utility-spine'));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
}
