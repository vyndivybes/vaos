import {utilityTopology, estimateUtilityLoad, UTILITY_LOAD_IDS} from './factory-command-v5-utility-model.mjs';
import {DESIGN_TARGET_PER_MONTH,SPINE_TRUTH,SPINE_GROUPS,SPINE_PHASES,spineForPhase} from './factory-utility-register.mjs';
export {DESIGN_TARGET_PER_MONTH,SPINE_TRUTH,SPINE_GROUPS,SPINE_ITEMS,SPINE_PHASES,spineForPhase} from './factory-utility-register.mjs';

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
