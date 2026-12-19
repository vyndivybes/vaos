// Native V8 BOM admission and manufacturing scenario evidence.
// Reuses the canonical engineering-thread definition; no parallel BOM schema,
// procurement authority, released work instruction, or production write.
import {createDefinition,manufacturingProjection} from './engineering-thread.mjs';
import {validateV8PlyBookPacket} from './v8-plybook.mjs';

const SHA256=/^[a-f0-9]{64}$/i;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max=240)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
const stable=v=>Array.isArray(v)?v.map(stable):record(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const encode=v=>JSON.stringify(stable(v));
async function digest(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(encode(value))))].map(b=>b.toString(16).padStart(2,'0')).join('');}
const authority={productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false,procurementAuthorized:false};

export function validateV8BomPacket(packet,{sourceFileSha256}={}){
 if(!record(packet)||packet.schema!=='VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1')throw Error('Import the canonical V8 Ply Book material packet containing its BOM');
 if(!SHA256.test(sourceFileSha256||''))throw Error('SHA-256 of the imported packet is required');
 const admitted=validateV8PlyBookPacket(packet);
 const definition=createDefinition(packet.source);
 const rows=definition.bom;
 if(!rows.length)throw Error('Canonical engineering BOM is empty; no BOM evidence can be admitted');
 const evidence=record(packet.bomEvidence)?packet.bomEvidence:{};
 const ids=rows.map(r=>r.id);
 if(new Set(ids).size!==ids.length)throw Error('Duplicate canonical BOM row IDs');
 const references=rows.map(row=>{
  const e=record(evidence[row.id])?evidence[row.id]:null;
  const complete=!!e&&text(e.supplier,160)&&text(e.supplierPartNumber,120)&&text(e.revision,100)&&text(e.unitOfMeasure,40)&&text(e.sourceDocument,240)&&SHA256.test(e.sourceSha256||'');
  return {bomId:row.id,qty:row.qty,massG:row.massG,description:row.description,
   supplier:complete?e.supplier:null,supplierPartNumber:complete?e.supplierPartNumber:null,
   sourceRevision:complete?e.revision:null,unitOfMeasure:complete?e.unitOfMeasure:null,
   sourceDocument:complete?e.sourceDocument:null,sourceSha256:complete?e.sourceSha256.toLowerCase():null,
   status:complete?'SOURCE_REFERENCED':'HOLD'};
 });
 const ready=references.length>0&&references.every(r=>r.status==='SOURCE_REFERENCED');
 return {schema:'VAOS_V8_BOM_ADMISSION_V1',status:ready?'READY_FOR_ENGINEERING_REVIEW':'HOLD',
  configurationId:admitted.configurationId,geometryRevision:admitted.revision,plyRevision:admitted.plyRevision,
  cadSha256:admitted.cadSha256,bomRows:rows,references,sourceFileSha256:sourceFileSha256.toLowerCase(),
  evidenceBoundary:'Source document digests are recorded as supplied; source-document bytes are not independently verified by this workflow.',
  ...authority};
}

export async function createV8BomManufacturingEvidence(packet,{sourceFileSha256,scenario={}}={}){
 const admitted=validateV8BomPacket(packet,{sourceFileSha256});
 if(admitted.status!=='READY_FOR_ENGINEERING_REVIEW')throw Error('BOM source references are incomplete; evidence export remains on HOLD');
 const definition=createDefinition(packet.source);
 const scenarioInputs={trimWastePct:scenario.trimWastePct??null,starts:scenario.starts??null,minutesPerPly:scenario.minutesPerPly??null,pricePerKg:scenario.pricePerKg??null};
 const projection=manufacturingProjection(definition,{areasMm2:definition.referencePatchAreasMm2,...scenarioInputs});
 const evidence={schema:'VAOS_V8_BOM_MANUFACTURING_EVIDENCE_V1',
  binding:{configurationId:admitted.configurationId,geometryRevision:admitted.geometryRevision,
   plyRevision:admitted.plyRevision,cadSha256:admitted.cadSha256,
   bomSha256:await digest(admitted.bomRows),sourceFileSha256:admitted.sourceFileSha256},
  bomRows:admitted.bomRows,references:admitted.references,scenarioInputs,projection,
  evidenceBoundary:admitted.evidenceBoundary,...authority};
 evidence.evidenceSha256=await digest(evidence);
 return evidence;
}

export async function verifyV8BomManufacturingEvidence(evidence,packet,{sourceFileSha256}={}){
 if(!record(evidence)||evidence.schema!=='VAOS_V8_BOM_MANUFACTURING_EVIDENCE_V1'||!SHA256.test(evidence.evidenceSha256||''))throw Error('Invalid V8 BOM evidence record');
 const {evidenceSha256,...unsigned}=evidence;
 if(await digest(unsigned)!==evidenceSha256.toLowerCase())throw Error('BOM evidence digest mismatch');
 const current=validateV8BomPacket(packet,{sourceFileSha256});
 if(current.status!=='READY_FOR_ENGINEERING_REVIEW')throw Error('Current BOM source references are HOLD');
 const definition=createDefinition(packet.source);
 const scenario=evidence.scenarioInputs;
 if(!record(scenario)||!['trimWastePct','starts','minutesPerPly','pricePerKg'].every(k=>Object.hasOwn(scenario,k)))throw Error('Manufacturing scenario inputs are missing');
 const expectedProjection=manufacturingProjection(definition,{areasMm2:definition.referencePatchAreasMm2,...scenario});
 if(encode(expectedProjection)!==encode(evidence.projection))throw Error('Manufacturing scenario projection does not match the canonical BOM/Ply Book inputs');
 const expectedBinding={configurationId:current.configurationId,geometryRevision:current.geometryRevision,
  plyRevision:current.plyRevision,cadSha256:current.cadSha256,
  bomSha256:await digest(current.bomRows),sourceFileSha256:current.sourceFileSha256};
 if(encode(expectedBinding)!==encode(evidence.binding)||encode(current.bomRows)!==encode(evidence.bomRows)||encode(current.references)!==encode(evidence.references))
  throw Error('BOM, CAD, geometry or Ply Book revision changed; prior evidence is invalid');
 for(const key of Object.keys(authority))if(evidence[key]!==false)throw Error('BOM evidence cannot carry operational authority');
 return {valid:true,binding:expectedBinding,productionAuthorized:false,procurementAuthorized:false};
}

export function mountV8Bom(host){
 if(!host)return ()=>{};
 const doc=host.ownerDocument,el=(tag,cls,txt)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
 const root=el('section','panel v8-bom-workflow');
 root.append(el('h3','','Engineering BOM & Manufacturing Evidence'));
 root.append(el('p','subtitle','Uses the canonical engineering-thread BOM rows and the same CAD/Ply Book configuration. Every BOM line needs a supplier part, revision, unit and source-document reference. Missing evidence stays on HOLD.'));
 root.append(el('p','v8-product-engineering-boundary','DEVELOPMENT / ENGINEERING REVIEW ONLY · NO PROCUREMENT · NO WORK-INSTRUCTION RELEASE · NO PRODUCTION WRITE'));
 const file=el('input','');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Import canonical engineering BOM packet');
 const label=el('label','suite-file','Import engineering BOM packet');label.append(file);root.append(label);
 const status=el('p','subtitle','No BOM packet loaded.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
 const table=el('div','v8-bom-rows');root.append(table);
 const exportButton=el('button','','Export revision-bound BOM evidence');exportButton.type='button';exportButton.disabled=true;root.append(exportButton);
 let packet=null,sourceFileSha256=null;
 file.addEventListener('change',async()=>{
  packet=null;sourceFileSha256=null;exportButton.disabled=true;table.replaceChildren();
  const selected=file.files?.[0];if(!selected){status.textContent='No BOM packet loaded.';return;}
  if(selected.size<2||selected.size>5_000_000){status.textContent='Packet must be a non-empty JSON file no larger than 5 MB.';return;}
  try{
   const bytes=await selected.arrayBuffer();
   sourceFileSha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
   packet=JSON.parse(new TextDecoder().decode(bytes));
   const result=validateV8BomPacket(packet,{sourceFileSha256});
   for(const row of result.bomRows){
    const ref=result.references.find(r=>r.bomId===row.id);
    const item=el('article','v8-bom-row');
    item.append(el('strong','',row.id+' · '+row.description));
    item.append(el('p','subtitle','Qty '+row.qty+' · mass '+(row.massG===null?'not supplied':row.massG+' g')+' · '+ref.status));
    item.append(el('p','subtitle',ref.status==='HOLD'?'Supplier / part / revision / unit / source document / SHA-256 required.':ref.supplier+' · '+ref.supplierPartNumber+' · '+ref.sourceDocument));
    table.append(item);
   }
   status.textContent=result.status+' · '+result.bomRows.length+' canonical rows · configuration '+result.configurationId+' · geometry '+result.geometryRevision+' · Ply Book '+result.plyRevision+' · source packet '+sourceFileSha256;
   status.textContent+=' · '+result.evidenceBoundary;
   exportButton.disabled=result.status!=='READY_FOR_ENGINEERING_REVIEW';
  }catch(error){status.textContent='HOLD · '+String(error?.message||error);}
 });
 exportButton.addEventListener('click',async()=>{
  if(!packet||!sourceFileSha256)return;
  try{
   const evidence=await createV8BomManufacturingEvidence(packet,{sourceFileSha256});
   const blob=new Blob([JSON.stringify(evidence,null,2)+'\n'],{type:'application/json'});
   const url=URL.createObjectURL(blob),anchor=el('a','');anchor.href=url;anchor.download='vaos-engineering-bom-evidence.json';anchor.click();URL.revokeObjectURL(url);
   status.textContent+=' · Exported integrity-checked evidence; source references are not independently verified.';
  }catch(error){status.textContent='HOLD · '+String(error?.message||error);}
 });
 host.replaceChildren(root);
 return ()=>{host.replaceChildren();packet=null;sourceFileSha256=null;};
}
