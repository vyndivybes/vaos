import {validateV8PlyBookPacket} from './v8-plybook.mjs';
import {patchSchedule} from './engineering-thread.mjs';
import {analyzeLaminate} from './factory-twin-clt-engine.mjs';

const LOAD_KEYS=Object.freeze(['Nx','Ny','Nxy','Mx','My','Mxy']);
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const hold=reason=>({status:'HOLD',reason,physicalValidation:false,certification:false,productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false});

/**
 * Run analytical plane-stress CLT from the exact admitted Ply Book packet.
 * No material defaults, load defaults, synthetic layup or solver authority.
 */
export function analyzeV8PlyBookCLT(packet,{patchId,side,loads}={}){
 try{
  const admitted=validateV8PlyBookPacket(packet);
  if(admitted.status!=='READY_FOR_ENGINEERING_REVIEW')return hold('Material provenance is incomplete; CLT admission remains on HOLD.');
  if(typeof patchId!=='string'||!patchId.trim()||!['LEFT','RIGHT'].includes(side))return hold('Select an explicit patch ID and LEFT/RIGHT side.');
  if(!loads||typeof loads!=='object'||!LOAD_KEYS.every(k=>finite(loads[k])))return hold('All six load resultants Nx, Ny, Nxy, Mx, My and Mxy must be explicit finite numbers.');
  const schedule=patchSchedule(admitted.definition,patchId,side);
  if(schedule.status!=='DEVELOPMENT')return hold(schedule.reason||'Canonical Ply Book did not admit this patch/side schedule.');
  if(!schedule.plies.length||schedule.plies.length>256)return hold('CLT requires 1–256 explicit physical plies for the selected patch/side.');
  const analysis=analyzeLaminate({
   units:{length:'mm',stress:'Pa'},
   plies:schedule.plies.map(p=>({
    materialId:p.materialId,angleDeg:p.angleDeg,thickness:p.thicknessMm,
    E1:p.material.E1,E2:p.material.E2,G12:p.material.G12,nu12:p.material.nu12
   })),
   loads:{Nx:loads.Nx,Ny:loads.Ny,Nxy:loads.Nxy,Mx:loads.Mx,My:loads.My,Mxy:loads.Mxy}
  });
  return {
   status:'ANALYTICAL_CLT',
   analysisKind:'CLASSICAL_LAMINATION_THEORY_PLANE_STRESS',
   configurationId:admitted.configurationId,geometryRevision:admitted.revision,
   plyRevision:admitted.plyRevision,cadSha256:admitted.cadSha256,
   patchId,side,plyCount:schedule.plies.length,loads:{...loads},
   analysis,physicalValidation:false,certification:false,
   productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false
  };
 }catch(error){return hold(String(error?.message||error));}
}

export function mountV8Clt(host){
 if(!host)return ()=>{};
 const doc=host.ownerDocument;
 const el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const root=el('section','panel v8-clt-workflow');
 root.append(el('h3','','Ply Book → Analytical CLT'));
 root.append(el('p','subtitle','Uses the same imported, provenance-checked Ply Book packet. Select a patch and side, then enter all six load resultants explicitly. Results are analytical screening only.'));
 root.append(el('p','v8-product-engineering-boundary','NO FEA · NO PHYSICAL VALIDATION · NO CERTIFICATION · NO RELEASE'));
 const file=el('input','');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Import admitted Ply Book packet');
 const fileLabel=el('label','suite-file','Import Ply Book packet');fileLabel.append(file);root.append(fileLabel);
 const identity=el('p','subtitle','No Ply Book packet loaded.');identity.setAttribute('role','status');root.append(identity);
 const selectors=el('div','v8-clt-controls');
 const patch=el('select','');patch.setAttribute('aria-label','Patch ID');patch.disabled=true;
 const side=el('select','');side.setAttribute('aria-label','Patch side');side.disabled=true;
 for(const [value,label] of [['LEFT','LEFT'],['RIGHT','RIGHT']]){const o=el('option','',label);o.value=value;side.append(o);}
 selectors.append(el('label','','Patch ID'),patch,el('label','','Side'),side);root.append(selectors);
 const loadGrid=el('div','v8-clt-loads');
 const inputs={};
 const units={Nx:'N/m',Ny:'N/m',Nxy:'N/m',Mx:'N',My:'N',Mxy:'N'};
 for(const key of LOAD_KEYS){
  const wrap=el('label','',key+' ('+units[key]+')');
  const input=el('input','');input.type='number';input.step='any';input.value='';input.required=true;input.setAttribute('aria-label',key+' '+units[key]);
  inputs[key]=input;wrap.append(input);loadGrid.append(wrap);
 }
 root.append(loadGrid);
 const run=el('button','','Run analytical CLT');run.type='button';run.disabled=true;root.append(run);
 const output=el('pre','v8-clt-output','Awaiting a complete source packet and explicit loads.');output.setAttribute('aria-live','polite');root.append(output);
 let packet=null;
 file.addEventListener('change',async()=>{
  packet=null;patch.replaceChildren();patch.disabled=true;side.disabled=true;run.disabled=true;
  const selected=file.files?.[0];if(!selected){identity.textContent='No Ply Book packet loaded.';return;}
  if(selected.size<2||selected.size>5_000_000){identity.textContent='Packet must be a non-empty JSON file no larger than 5 MB.';return;}
  try{
   const parsed=JSON.parse(await selected.text());
   const admitted=validateV8PlyBookPacket(parsed);
   if(admitted.status!=='READY_FOR_ENGINEERING_REVIEW')throw Error('Material provenance is HOLD; resolve supplier evidence before CLT.');
   packet=parsed;
   for(const id of [...new Set(admitted.definition.plies.map(p=>p.patchId))].sort()){
    const option=el('option','',id);option.value=id;patch.append(option);
   }
   patch.disabled=false;side.disabled=false;run.disabled=patch.options.length===0;
   identity.textContent=admitted.configurationId+' · geometry '+admitted.revision+' · Ply Book '+admitted.plyRevision+' · '+admitted.materials.length+' material provenance references verified.';
   output.textContent='Source admitted. Enter all six load resultants; no load defaults are applied.';
  }catch(error){identity.textContent='HOLD · '+String(error?.message||error);output.textContent='No analysis executed.';}
 });
 run.addEventListener('click',()=>{
  const loads={};for(const key of LOAD_KEYS){if(inputs[key].value.trim()===''){output.textContent='HOLD · all six load resultants are required.';return;}loads[key]=Number(inputs[key].value);}
  const result=analyzeV8PlyBookCLT(packet,{patchId:patch.value,side:side.value,loads});
  output.textContent=result.status==='ANALYTICAL_CLT'
   ? 'ANALYTICAL CLT · '+result.configurationId+' · '+result.patchId+' / '+result.side+' · '+result.plyCount+' plies\nA (N/m):\n'+result.analysis.A.map(row=>row.map(v=>v.toExponential(4)).join('  ')).join('\n')+'\nB (N):\n'+result.analysis.B.map(row=>row.map(v=>v.toExponential(4)).join('  ')).join('\n')+'\nD (N·m):\n'+result.analysis.D.map(row=>row.map(v=>v.toExponential(4)).join('  ')).join('\n')+'\nMid-plane strain: '+result.analysis.midplaneStrain.map(v=>v.toExponential(4)).join(', ')+'\nCurvature (1/m): '+result.analysis.curvature.map(v=>v.toExponential(4)).join(', ')+'\n\nSCREENING ONLY · NO FEA / PHYSICAL VALIDATION / CERTIFICATION / RELEASE'
   : result.status+' · '+result.reason;
 });
 host.replaceChildren(root);
 return ()=>{file.value='';host.replaceChildren();};
}
