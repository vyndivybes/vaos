import {GRADES,TIERS,CARD_FIELDS,derivePrepreg,validatePrepregCards,replaceDatasheet,buildPrepregVariant,admitReferenceBundle} from './engineering-thread-prepreg.mjs';
import {TORAY_TECHNICAL_DATASHEETS} from './factory-twin-laminate-test-data.mjs';
import {createDefinition,patchInventory,patchSchedule} from './engineering-thread.mjs';
import {analyzeLaminate} from './factory-twin-clt-engine.mjs';
const labels={E1GPa:'E1 (GPa)',E2GPa:'E2 (GPa)',G12GPa:'G12 (GPa)',nu12:'ν12',XtMPa:'Xt (MPa)',XcMPa:'Xc (MPa)',YtMPa:'Yt (MPa)',YcMPa:'Yc (MPa)',S12MPa:'S12 (MPa)',fawGm2:'FAW (g/m²)',resinMassPct:'Resin content (wt %)',fiberDensityGcm3:'Fibre density (g/cm³)',resinDensityGcm3:'Resin density (g/cm³)',curedPlyThicknessMm:'Explicit CPT (mm; blank = derive)'};
const isWoven=id=>/WOV|TWILL|(?:^|[-_])TW(?:[-_0-9]|$)|FABRIC/i.test(id);
const fmt=x=>typeof x==='number'&&Number.isFinite(x)?Number(x.toPrecision(6)).toLocaleString('en-IN',{maximumFractionDigits:9}):'—';
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
export function supplierReferenceCards(){
 return Object.fromEntries(GRADES.map(id=>{const t=TORAY_TECHNICAL_DATASHEETS[id],c=t.composite;return [id,{E1GPa:c.E1Pa/1e9,XtMPa:c.XtPa/1e6,XcMPa:c.XcPa/1e6,YtMPa:c.YtPa/1e6,S12MPa:c.inPlaneShearPa/1e6,fiberDensityGcm3:t.fiber.densityKgM3/1000,source:t.document+' · reference '+t.resinSystem+' · lot averages, not allowables'}]}));
}
// Controls are local to the current Design Studio. No network write, no approval escalation.
export function initPrepregControls(getSource,{doc=document,onInvalidate=()=>{}}={}){
 const root=doc.getElementById('engineeringPrepregControls');if(!root)return {resolveSource:getSource};
 const get=id=>doc.getElementById(id),tier=get('prepregTier'),grade=get('prepregGrade'),fields=get('prepregFields'),src=get('prepregSource'),output=get('prepregResults'),zone=get('prepregZone'),assign=get('prepregAssignments'),step=get('stepFile'),stepStatus=get('prepregStepStatus'),scope=get('engineeringThreadScope');
 let cards=validatePrepregCards({schema:'VAOS_PREPREG_CARDS_V1',cards:supplierReferenceCards()}),maps=Object.fromEntries(Object.keys(TIERS).map(k=>[k,{}])),selectedHash=null,pending=false,serial=0,materialSerial=0,timer=null,referencePlySheet=null;
 const say=(message)=>{output.textContent=message;};
 const map=()=>maps[tier.value]||{};
 const opt=(value,label=value)=>{const o=doc.createElement('option');o.value=value;o.textContent=label;return o};
 const currentSource=()=>{const s=getSource();if(pending||selectedHash&&s.cadSha256!==selectedHash)return {...s,cadSha256:null,patchAreas:{}};return s};
 function changed(message){onInvalidate(message);if(scope)scope.checked=false;}
 function baseCardInputs(){
  grade.replaceChildren(...GRADES.map(g=>opt(g)));
  tier.replaceChildren(opt('base','Original ply book'),...Object.keys(TIERS).map(t=>opt(t,t[0].toUpperCase()+t.slice(1))));
  grade.value='T700S';
 }
 function renderFields(){
  fields.replaceChildren();const c=cards[grade.value]||{};
  for(const [k,bounds] of Object.entries(CARD_FIELDS)){
   const label=doc.createElement('label');label.textContent=labels[k]||k;
   const input=doc.createElement('input');input.type='number';input.min=String(bounds[0]);input.max=String(bounds[1]);input.step='any';input.value=c[k]??'';input.dataset.prepregField=k;
   input.addEventListener('input',()=>{++materialSerial;cards[grade.value]={...cards[grade.value],[k]:input.value===''?null:Number(input.value)};changed('Material input edited — republish after review.');calculate();});label.append(input);fields.append(label);
  }
  src.value=c.source||'';
 }
 function sourceRows(s=currentSource()){
  const actual=s.plyBook?.plies||[];return actual.length?actual:(referencePlySheet?.rows||[]).filter(p=>p.size===s.size);
 }
 function renderAssignments(){
  assign.replaceChildren();const s=currentSource(),rows=sourceRows(s);
  const prev=zone.value;const zones=[...new Set(rows.map(p=>p.patchId))];zone.replaceChildren(...zones.map(z=>opt(z)));
  if(zones.includes(prev))zone.value=prev;
  if(tier.value==='base'){assign.textContent='Select a tier to create a separate editable development variant.';return;}
  const m=map(),list=rows.filter(p=>p.patchId===zone.value);
  if(!s.plyBook?.plies?.length&&referencePlySheet){const notice=doc.createElement('p');notice.textContent=referencePlySheet.revision+' · source starter rows only; incomplete topology, no full stack or publication.';assign.append(notice);}
  if(!list.length){assign.textContent='Load the controlled Ply Book in Design Studio first.';return;}
  for(const p of list){
   const label=doc.createElement('label');label.textContent=p.id+' · '+p.materialId+' · '+(p.orientationLabel||p.orientationDeg+'°')+' · '+p.quantity+' × ';
   const sel=doc.createElement('select');sel.append(opt('','Assign explicitly'),opt('SOURCE','Keep original source card'),...(isWoven(p.materialId)?[]:TIERS[tier.value].map(g=>opt(g))));
   sel.value=m[p.id]||'';
   sel.addEventListener('change',()=>{if(sel.value)m[p.id]=sel.value;else delete m[p.id];changed('Ply assignment changed — republish after review.');calculate();});
   label.append(sel);assign.append(label);
  }
 }
 function resolveSource(){
  const s=currentSource();if(pending||selectedHash&&!s.cadSha256)throw Error('Replacement STEP has not been matched to a successfully loaded CAD reference');
  if(tier.value==='base')return s;
  if(!s.cadSha256)throw Error('Load and verify the STEP reference before publishing a tier');
  return buildPrepregVariant(s,{tier:tier.value,cards,assignments:map()});
 }
 function calculate(){
  try{
   const checked=validatePrepregCards({schema:'VAOS_PREPREG_CARDS_V1',cards});
   const card=checked[grade.value],d=derivePrepreg(card),s=currentSource();
   const lines=['DEVELOPMENT SCREENING · not a production allowable set',
    grade.value+' · '+(card.source||'source missing')+(card.datasheetSha256?' · SHA '+card.datasheetSha256.slice(0,16):''),
    'Cured ply thickness '+fmt(d.curedPlyThicknessMm)+' mm ('+d.thicknessBasis+') · prepreg mass '+fmt(d.prepregArealMassGm2)+' g/m² · density '+fmt(d.densityGcm3)+' g/cm³ · Vf '+fmt(d.fiberVolumeFraction===null?null:100*d.fiberVolumeFraction)+'%',
    'CAD: '+(s.cadSha256?'verified reference '+s.cadSha256.slice(0,16):'unmatched / geometry-dependent results on HOLD')];
   if(tier.value!=='base'){
    const rows=sourceRows(s),m=map(),missing=rows.filter(p=>!m[p.id]);
    lines.push(tier.value.toUpperCase()+' · '+(rows.length-missing.length)+'/'+rows.length+' source rows explicitly assigned.');
    if(!s.plyBook?.plies?.length&&referencePlySheet){
     lines.push(referencePlySheet.revision+' · '+referencePlySheet.source+' · reference starter sheet, not full laminate');
     for(const p of rows.filter(x=>x.patchId===zone.value)){
      const selected=m[p.id];const derived=selected&&selected!=='SOURCE'?derivePrepreg(checked[selected]):null;
      lines.push(p.id+' · '+(p.orientationLabel||p.orientationDeg+'°')+' · '+p.materialId+' → '+(selected||'unassigned')+' · source CPT '+fmt(p.thicknessMm)+' mm · candidate CPT '+fmt(derived?.curedPlyThicknessMm)+' mm · candidate prepreg '+fmt(derived?.prepregArealMassGm2)+' g/m²');
     }
     lines.push('Complete stack/CLT and geometry-linked mass HOLD — source rows do not establish complete overlap, physical side or layup order.');
    }else if(rows.length&&!missing.length){
     const v=buildPrepregVariant(s,{tier:tier.value,cards,assignments:m}),definition=createDefinition({...v,scopeConfirmed:true});
     const p=patchInventory(definition).find(p=>p.patchId===zone.value&&p.side===get('prepregSide').value);
     if(p){
      lines.push(p.patchId+' / '+p.side+' · '+p.plyCount+' plies · '+fmt(p.thicknessMm)+' mm');
      const stack=patchSchedule(definition,p.patchId,p.side);
      if(stack.status==='DEVELOPMENT'){
       const q=analyzeLaminate({units:{length:'mm',stress:'Pa'},plies:stack.plies.map(x=>({...x.material,thickness:x.thicknessMm,angleDeg:x.angleDeg})),loads:{Nx:0,Ny:0,Nxy:0,Mx:0,My:0,Mxy:0}});
       const abd=q.abd||q;lines.push('CLT stiffness (zero load): A11 '+fmt(abd.A[0][0])+' N/m · D11 '+fmt(abd.D[0][0])+' N·m');
      }else lines.push('CLT HOLD — '+stack.reason);
      const patchRows=definition.plies.filter(x=>x.patchId===p.patchId&&(x.side===p.side||x.side==='BOTH'));
      const known=patchRows.every(x=>definition.materials[x.materialId]?.prepregArealMassGm2>0);
      const area=get('prepregArea').value===''?null:Number(get('prepregArea').value),price=get('prepregPrice').value===''?null:Number(get('prepregPrice').value);
      const gsm=known?patchRows.reduce((a,x)=>a+x.quantity*definition.materials[x.materialId].prepregArealMassGm2,0):null;
      const kg=s.cadSha256&&gsm!==null&&area>0?gsm*area/1e9:null;
      lines.push('Patch prepreg estimate (uniform explicit area): '+fmt(gsm)+' g/m² · '+fmt(kg)+' kg · material cost ₹'+fmt(kg!==null&&price>0?kg*price:null));
     }
    }
   }
   say(lines.join('\n'));
  }catch(e){say('HOLD — '+e.message);}
 }
 function refresh(){renderAssignments();calculate();}
 baseCardInputs();renderFields();refresh();
 grade.addEventListener('change',()=>{renderFields();calculate();});
 tier.addEventListener('change',()=>{changed('Tier changed — review source scope and republish.');refresh();});
 zone.addEventListener('change',()=>{renderAssignments();calculate();});
 for(const id of ['prepregSide','prepregArea','prepregPrice'])get(id).addEventListener('input',calculate);
 src.addEventListener('input',()=>{++materialSerial;cards[grade.value]={...cards[grade.value],source:src.value||null};changed('Material source changed.');calculate();});
 get('prepregPropose').addEventListener('click',()=>{
  if(tier.value==='base')return;
  for(const p of sourceRows()){
   if(isWoven(p.materialId)){map()[p.id]='SOURCE';continue;}
   // A proposal, not an approved substitution. T300 and M40J remain explicit per-ply choices.
   map()[p.id]=tier.value!=='economical'&&/T800/i.test(p.materialId)&&Math.abs(p.orientationDeg%180)===0?'T800H':'T700S';
  }
  changed('Candidate assignments populated — review each ply before publication.');refresh();
 });
 get('prepregRefresh').addEventListener('click',refresh);
 get('prepregCardImport').addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;const epoch=++materialSerial;
  try{if(file.size>500000)throw Error('Material JSON exceeds 500 KB');const next=validatePrepregCards(JSON.parse(await file.text()));if(epoch!==materialSerial)return;cards={...cards,...next};changed('Structured material card imported.');renderFields();calculate();}catch(err){if(epoch===materialSerial)say('HOLD — '+err.message);}
 });
 get('prepregPdf').addEventListener('change',async e=>{
  const file=e.target.files?.[0],g=grade.value;if(!file)return;const epoch=++materialSerial;
  try{if(!/\.pdf$/i.test(file.name)||file.size>20_000_000||!file.size)throw Error('Select a PDF up to 20 MB');const bytes=await file.arrayBuffer(),hash=await digest(bytes);if(epoch!==materialSerial)return;cards[g]=replaceDatasheet(cards[g],file.name,hash);changed('Datasheet replaced — numeric transcription required.');renderFields();calculate();}catch(err){if(epoch===materialSerial)say('HOLD — '+err.message);}
 });
 get('prepregBundleImport').addEventListener('change',async e=>{
  const file=e.target.files?.[0];if(!file)return;const epoch=++materialSerial,geometryEpoch=serial;
  try{
   if(file.size>15_000_000)throw Error('Reference bundle exceeds 15 MB');
   const admitted=await admitReferenceBundle(JSON.parse(await file.text()));
   if(epoch!==materialSerial||geometryEpoch!==serial)return;
   if(!step)throw Error('STEP picker unavailable');
   const dt=new DataTransfer();dt.items.add(new File([admitted.bytes],admitted.filename,{type:'application/octet-stream'}));
   step.files=dt.files;
   cards={...cards,...admitted.cards};referencePlySheet=admitted.referencePlySheet;maps=Object.fromEntries(Object.keys(TIERS).map(k=>[k,{}]));
   changed('Private reference bundle admitted; loading STEP and material cards.');
   renderFields();step.dispatchEvent(new Event('change',{bubbles:true}));refresh();
  }catch(err){if(epoch===materialSerial)say('HOLD — '+err.message);}
 });
 get('prepregCardExport').addEventListener('click',()=>{
  try{const checked=validatePrepregCards({schema:'VAOS_PREPREG_CARDS_V1',cards});const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'VAOS_PREPREG_CARDS_V1',cards:checked},null,2)],{type:'application/json'}));const a=doc.createElement('a');a.href=url;a.download='VAOS_prepreg_cards.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){say('HOLD — '+e.message);}
 });
 get('prepregReplaceStep').addEventListener('click',()=>step?.click());
 step?.addEventListener('change',async()=>{
  const n=++serial,file=step.files?.[0];if(timer)clearInterval(timer);selectedHash=null;pending=true;get('prepregArea').value='';
  changed('STEP changed — previous geometry-specific snapshot invalidated.');stepStatus.textContent='Reading replacement STEP…';calculate();
  try{
   if(!file||!/\.(step|stp)$/i.test(file.name)||!file.size)throw Error('Select a nonempty STEP/STP');
   const h=await digest(await file.arrayBuffer());if(n!==serial)return;selectedHash=h;
   let ticks=0;const check=()=>{if(n!==serial)return;const matches=getSource().cadSha256===h;
    if(matches){pending=false;stepStatus.textContent=file.name+' · matched SHA-256 '+h+' · remap patch areas before analysis.';clearInterval(timer);refresh();}
    else if(++ticks>=120){clearInterval(timer);stepStatus.textContent=file.name+' · SHA-256 '+h+' · CAD import not verified; geometry-dependent outputs remain HOLD.';calculate();}
   };timer=setInterval(check,500);check();
  }catch(e){if(n===serial){stepStatus.textContent='HOLD — '+e.message;calculate();}}
 });
 return {resolveSource,refresh};
}
