// V8-native, read-only admission and provenance view for the existing VYNDI Ply Book.
// This adapter reuses the canonical engineering-thread validators; it does not
// create a second Ply Book schema or confer engineering/production authority.
import {createDefinition,sealDefinition,verifyDefinition,validateSourcePlyBook,patchInventory,parseMaterial} from './engineering-thread.mjs';

const SHA256=/^[a-f0-9]{64}$/i;
const text=(v,max=240)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const stable=v=>Array.isArray(v)?v.map(stable):record(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;
const encode=v=>JSON.stringify(stable(v));
async function digest(value){
 const bytes=typeof value==='string'?new TextEncoder().encode(value):value;
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
function provenanceFor(source,evidence){
 const ids=[...new Set(source.plyBook.plies.map(p=>p.materialId))];
 return ids.map(materialId=>{
  const e=record(evidence?.[materialId])?evidence[materialId]:null;
  const sourceCard=source.materialCards?.[materialId];
  const sourceCitation=text(sourceCard?.source,300)?sourceCard.source:null;
  const valid=!!e&&text(e.supplier,160)&&text(e.datasheetRevision,100)&&text(e.sourceDocument,200)&&SHA256.test(e.datasheetSha256||'');
  const anyEvidence=!!e||!!sourceCitation;
  return {
   materialId,sourceCitation,
   supplier:e?.supplier??null,datasheetRevision:e?.datasheetRevision??null,
   datasheetSha256:SHA256.test(e?.datasheetSha256||'')?e.datasheetSha256.toLowerCase():null,
   sourceDocument:e?.sourceDocument??null,lotId:text(e?.lotId,120)?e.lotId:null,
   provenanceStatus:valid?'VERIFIED_REFERENCE':anyEvidence?'INVALID_SOURCE_EVIDENCE':'MISSING_SOURCE_EVIDENCE'
  };
 });
}
export function validateV8PlyBookPacket(packet){
 if(!record(packet)||packet.schema!=='VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1'||!record(packet.source))throw Error('Expected VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1 packet');
 const source=packet.source;
 if(source.scopeConfirmed!==true)throw Error('Explicit configuration/size scope confirmation is required');
 if(!SHA256.test(source.cadSha256||''))throw Error('Exact loaded CAD/STEP SHA-256 is required');
 validateSourcePlyBook(source);
 const materialIds=[...new Set(source.plyBook.plies.map(p=>p.materialId))];
 for(const ply of source.plyBook.plies){
  if(!Number.isSafeInteger(ply.layupOrder)||ply.layupOrder<1||!['OML','MID','IML'].includes(ply.surface))throw Error('Every physical ply requires explicit layup order and OML/MID/IML surface');
 }
 for(const id of materialIds){
  if(!record(source.materialCards?.[id]))throw Error('Explicit material card missing: '+id);
  parseMaterial(source.materialCards[id]);
 }
 const definition=createDefinition(source);
 const materials=provenanceFor(source,packet.materialEvidence);
 const ready=materials.length>0&&materials.every(m=>m.provenanceStatus==='VERIFIED_REFERENCE');
 return {
  schema:'VAOS_V8_PLYBOOK_VALIDATION_V1',
  status:ready?'READY_FOR_ENGINEERING_REVIEW':'HOLD',
  configurationId:definition.configurationId,revision:definition.revision,plyRevision:definition.plyRevision,size:definition.size,
  cadSha256:definition.cadSha256,plyRowCount:definition.plies.length,
  physicalPlyCount:definition.plies.reduce((n,p)=>n+p.quantity*(p.side==='BOTH'?2:1),0),
  materials,patchInventory:patchInventory(definition),
  definition,productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false
 };
}
export async function buildV8PlyBookEvidenceBundle(packet,{sourceFileSha256}={}){
 if(!SHA256.test(sourceFileSha256||''))throw Error('SHA-256 of the imported source file is required');
 const validated=validateV8PlyBookPacket(packet);
 const definitionPacket=await sealDefinition(validated.definition);
 const bundle={
  schema:'VAOS_V8_PLYBOOK_EVIDENCE_BUNDLE_V1',
  sourceFileSha256:sourceFileSha256.toLowerCase(),
  definitionPacket,
  materialProvenance:validated.materials,
  validationStatus:validated.status,
  configuration:{configurationId:validated.configurationId,revision:validated.revision,plyRevision:validated.plyRevision,size:validated.size,cadSha256:validated.cadSha256},
  patchInventory:validated.patchInventory,
  productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false
 };
 bundle.evidenceSha256=await digest(encode(bundle));
 return bundle;
}
export async function verifyV8PlyBookEvidenceBundle(bundle){
 if(!record(bundle)||bundle.schema!=='VAOS_V8_PLYBOOK_EVIDENCE_BUNDLE_V1'||!SHA256.test(bundle.evidenceSha256||'')||!SHA256.test(bundle.sourceFileSha256||''))throw Error('Invalid Ply Book evidence bundle or source digest');
 const {evidenceSha256,...unsigned}=bundle;
 if(await digest(encode(unsigned))!==evidenceSha256.toLowerCase())throw Error('Ply Book evidence digest mismatch');
 const definition=await verifyDefinition(bundle.definitionPacket);
 if(bundle.productionAuthorized!==false||bundle.releaseAuthorized!==false||bundle.actuationAuthorized!==false)throw Error('Ply Book evidence cannot carry production authority');
 if(bundle.configuration?.cadSha256!==definition.cadSha256||bundle.configuration?.configurationId!==definition.configurationId||bundle.configuration?.revision!==definition.revision||bundle.configuration?.plyRevision!==definition.plyRevision)throw Error('Ply Book configuration binding mismatch');
 const expected=[...new Set(definition.plies.map(p=>p.materialId))].sort();
 if(!Array.isArray(bundle.materialProvenance)||bundle.materialProvenance.length!==expected.length)throw Error('Material provenance evidence missing or duplicated');
 const actual=bundle.materialProvenance.map(m=>m?.materialId).sort();
 if(new Set(actual).size!==actual.length||actual.some((id,i)=>id!==expected[i]))throw Error('Material provenance does not match the Ply Book material IDs');
 for(const m of bundle.materialProvenance){
  if(!record(m))throw Error('Invalid material provenance row');
  const valid=text(m.supplier,160)&&text(m.datasheetRevision,100)&&text(m.sourceDocument,200)&&SHA256.test(m.datasheetSha256||'');
  const any=!!(m.supplier||m.datasheetRevision||m.sourceDocument||m.datasheetSha256||m.sourceCitation);
  const expected=valid?'VERIFIED_REFERENCE':any?'INVALID_SOURCE_EVIDENCE':'MISSING_SOURCE_EVIDENCE';
  if(m.provenanceStatus!==expected)throw Error('Material provenance status mismatch');
 }
 const expectedStatus=bundle.materialProvenance.every(m=>m.provenanceStatus==='VERIFIED_REFERENCE')?'READY_FOR_ENGINEERING_REVIEW':'HOLD';
 if(bundle.validationStatus!==expectedStatus)throw Error('Material provenance summary status mismatch');
 const expectedInventory=patchInventory(definition);
 if(encode(expectedInventory)!==encode(bundle.patchInventory))throw Error('Patch inventory does not match the canonical Ply Book');
 return {valid:true,definition,validationStatus:bundle.validationStatus,productionAuthorized:false};
}
export function mountV8PlyBook(host){
 if(!host)return ()=>{};
 const doc=host.ownerDocument,el=(tag,cls,content)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n;};
 const root=el('section','panel v8-plybook');
 const head=el('div','panel-head');head.append(el('h3','','Controlled Ply Book & Material Provenance'),el('span','panel-kicker','V8 · read-only admission'));root.append(head);
 root.append(el('p','subtitle','Import the existing controlled VYNDI Ply Book packet. V8 validates the original row schema, exact CAD digest, configuration scope, material cards and supplier evidence; it does not silently fill missing values.'));
 const boundary=el('p','v8-product-engineering-boundary','AUTHORITY: ENGINEERING REVIEW ONLY · NO RELEASE · NO PRODUCTION WRITE OR ACTUATION');root.append(boundary);
 const file=el('input','');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Import controlled Ply Book and material provenance JSON');
 const label=el('label','suite-file','Import controlled Ply Book packet');label.append(file);root.append(label);
 const status=el('p','subtitle','No source packet loaded.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);
 const summary=el('div','v8-plybook-summary');root.append(summary);
 const exportButton=el('button','','Export content-addressed evidence bundle');exportButton.type='button';exportButton.disabled=true;root.append(exportButton);
 let current=null,bundle=null;
 const render=()=>{
  summary.replaceChildren();if(!current)return;
  const rows=[
   ['Configuration',current.configurationId+' · '+current.size],
   ['Revisions','Geometry '+current.revision+' · Ply Book '+current.plyRevision],
   ['CAD SHA-256',current.cadSha256],
   ['Ply rows / physical sides',current.plyRowCount+' / '+current.physicalPlyCount],
   ['Material provenance',current.materials.filter(m=>m.provenanceStatus==='VERIFIED_REFERENCE').length+'/'+current.materials.length+' verified references'],
  ];
  for(const [k,v] of rows){const p=el('p','','');const b=el('strong','',k+': ');p.append(b,doc.createTextNode(v));summary.append(p);}
  for(const p of current.patchInventory){summary.append(el('p','',p.patchId+' / '+p.side+' · '+p.plyCount+' plies · '+p.thicknessMm.toFixed(3)+' mm'));}
  for(const m of current.materials){summary.append(el('p','',m.materialId+' · '+m.provenanceStatus+' · '+(m.supplier||m.sourceCitation||'source citation missing')));}
 };
 file.addEventListener('change',async()=>{
  current=null;bundle=null;exportButton.disabled=true;summary.replaceChildren();
  const selected=file.files?.[0];if(!selected){status.textContent='No source packet loaded.';return;}
  if(selected.size<2||selected.size>5_000_000){status.textContent='Packet must be a non-empty JSON file no larger than 5 MB.';return;}
  try{
   const bytes=await selected.arrayBuffer(),sourceFileSha256=await digest(bytes),packet=JSON.parse(new TextDecoder().decode(bytes));
   current=validateV8PlyBookPacket(packet);
   bundle=await buildV8PlyBookEvidenceBundle(packet,{sourceFileSha256});
   status.textContent=current.status+' · validated locally · source SHA-256 '+sourceFileSha256;
   exportButton.disabled=false;render();
  }catch(error){status.textContent='HOLD · '+(error?.message||'Packet validation failed');}
 });
 exportButton.addEventListener('click',()=>{
  if(!bundle)return;
  const blob=new Blob([JSON.stringify(bundle,null,2)+'\n'],{type:'application/json'});
  const url=URL.createObjectURL(blob),anchor=el('a','');anchor.href=url;anchor.download='vaos-plybook-evidence-'+(current?.configurationId||'review')+'.json';anchor.click();URL.revokeObjectURL(url);
 });
 host.replaceChildren(root);
 return ()=>{host.replaceChildren();current=null;bundle=null;};
}
