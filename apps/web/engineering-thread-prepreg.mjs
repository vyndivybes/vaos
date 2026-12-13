// Development-only prepreg input adapter. No physical or release authorization.
export const TIERS=Object.freeze({
 economical:Object.freeze(['T300','T700S']),
 premium:Object.freeze(['T700S','T800H']),
 pro:Object.freeze(['T700S','T800H','M40J'])
});
export const GRADES=Object.freeze(['T300','T700S','T800H','M40J']);
export const CARD_FIELDS=Object.freeze({
 E1GPa:[0.000001,1000],E2GPa:[0.000001,1000],G12GPa:[0.000001,1000],nu12:[0,.999999],
 XtMPa:[.000001,10000],XcMPa:[.000001,10000],YtMPa:[.000001,10000],YcMPa:[.000001,10000],S12MPa:[.000001,10000],
 fawGm2:[.000001,3000],resinMassPct:[.000001,99.999999],fiberDensityGcm3:[.000001,10],resinDensityGcm3:[.000001,10],
 curedPlyThicknessMm:[.000001,10]
});
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/i.test(v);
const validText=(v,max)=>typeof v==='string'&&v.trim()&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
export function derivePrepreg(card={}){
 const {fawGm2:f,resinMassPct:r,fiberDensityGcm3:df,resinDensityGcm3:dr}=card;
 const explicit=finite(card.curedPlyThicknessMm,...CARD_FIELDS.curedPlyThicknessMm)?card.curedPlyThicknessMm:null;
 const missing={curedPlyThicknessMm:explicit,derivedCptMm:null,prepregArealMassGm2:null,densityGcm3:null,fiberVolumeFraction:null,thicknessBasis:explicit===null?'MISSING':'EXPLICIT_INPUT'};
 if(!finite(f,...CARD_FIELDS.fawGm2)||!finite(r,...CARD_FIELDS.resinMassPct)||!finite(df,...CARD_FIELDS.fiberDensityGcm3)||!finite(dr,...CARD_FIELDS.resinDensityGcm3))return missing;
 const areal=f/(1-r/100),fiberMm=f/df/1000,resinMm=(areal-f)/dr/1000,derived=fiberMm+resinMm,cpt=explicit??derived;
 return {curedPlyThicknessMm:cpt,derivedCptMm:derived,prepregArealMassGm2:areal,densityGcm3:areal/(cpt*1000),fiberVolumeFraction:fiberMm/cpt,thicknessBasis:explicit===null?'DERIVED_SCREENING':'EXPLICIT_INPUT'};
}
export function validatePrepregCards(packet){
 if(!obj(packet)||packet.schema!=='VAOS_PREPREG_CARDS_V1'||!obj(packet.cards)||!Object.keys(packet.cards).length)throw Error('Material card schema required');
 const result={};
 for(const [id,card] of Object.entries(packet.cards)){
  if(!GRADES.includes(id)||!obj(card))throw Error('Unknown material grade');
  const out={};
  for(const [k,bounds] of Object.entries(CARD_FIELDS)){
   const v=card[k]??null;if(v!==null&&!finite(v,...bounds))throw Error(id+' invalid '+k);out[k]=v;
  }
  if(out.E1GPa!==null&&out.E2GPa!==null&&out.nu12!==null&&out.nu12**2*out.E2GPa/out.E1GPa>=1)throw Error(id+' unstable elastic card');
  if(card.source!=null&&!validText(card.source,220))throw Error('Invalid material source');
  if(card.datasheetSha256!=null&&!sha(card.datasheetSha256))throw Error('Invalid datasheet SHA-256');
  out.source=card.source??null;out.datasheetSha256=card.datasheetSha256?.toLowerCase()??null;
  result[id]=out;
 }
 return result;
}
export function replaceDatasheet(card,name,hash){
 if(!validText(name,160)||!sha(hash))throw Error('Datasheet filename and hash required');
 return {...Object.fromEntries(Object.keys(CARD_FIELDS).map(k=>[k,null])),source:name+' (transcription pending)',datasheetSha256:hash.toLowerCase()};
}
export function buildPrepregVariant(source,{tier,cards,assignments}={}){
 if(!Object.hasOwn(TIERS,tier)||!obj(source)||!obj(assignments)||!obj(cards))throw Error('Invalid tier or source');
 if(!sha(source.cadSha256))throw Error('Loaded STEP SHA-256 required');
 if(!Array.isArray(source.plyBook?.plies)||!source.plyBook.plies.length)throw Error('Import the controlled source ply book first');
 if(!/^(?:R1|Rev[\s_-]*1(?:[\s_-]*Issue[\s_-]*A)?)$/i.test(source.plyBook.revision||''))throw Error('Admit the Rev-1 ply schedule first');
 const ids=new Set(source.plyBook.plies.map(p=>p.id));
 if(Object.keys(assignments).some(id=>!ids.has(id)))throw Error('Unknown source ply assignment');
 const normalized=validatePrepregCards({schema:'VAOS_PREPREG_CARDS_V1',cards});
 const id=source.configurationId+'-'+tier.toUpperCase();
 if(id.length>120)throw Error('Variant configuration identity too long');
 const retainedIds=new Set(source.plyBook.plies.filter(p=>assignments[p.id]==='SOURCE').map(p=>p.materialId));
 const materialCards={...source.materialCards},materialDensity={...source.materialDensity};
 const plies=source.plyBook.plies.map(p=>{
  if(!Object.hasOwn(assignments,p.id))throw Error('Explicit ply assignment required: '+p.id);
  const grade=assignments[p.id];
  if(grade==='SOURCE')return {...p};
  if(/WOV|TWILL|(?:^|[-_])TW(?:[-_0-9]|$)|FABRIC/i.test(p.materialId))throw Error('Woven ply requires its separate source card: '+p.id);
  if(!TIERS[tier].includes(grade))throw Error('Material outside selected tier: '+grade);
  if(retainedIds.has(grade))throw Error('Replacement would overwrite a retained source material card: '+grade+'; use a distinct controlled material identity or assign all affected plies explicitly');
  if(grade==='M40J'&&(!/^(?:UD-)?T800[SH](?:-UD)?(?:-\d+)?$/i.test(p.materialId)||typeof p.orientationDeg!=='number'||!Number.isFinite(p.orientationDeg)||Math.abs(p.orientationDeg%180)>1e-9))throw Error('M40J candidates must be explicitly selected existing axial T800 plies: '+p.id);
  const m=normalized[grade];if(!m?.source)throw Error('Explicit material source required: '+grade);
  const d=derivePrepreg(m);if(!d.curedPlyThicknessMm)throw Error('Explicit or derived cured ply thickness required: '+grade);
  if(d.fiberVolumeFraction!==null&&d.fiberVolumeFraction>=1)throw Error('Nonphysical fiber fraction: '+grade);
  materialCards[grade]={E1GPa:m.E1GPa,E2GPa:m.E2GPa,G12GPa:m.G12GPa,nu12:m.nu12,prepregArealMassGm2:d.prepregArealMassGm2,source:('DEVELOPMENT '+m.source+(m.datasheetSha256?' SHA256 '+m.datasheetSha256:'')).slice(0,300)};
  if(d.densityGcm3!==null)materialDensity[grade]=d.densityGcm3;else delete materialDensity[grade];
  return {...p,materialId:grade,thicknessMm:d.curedPlyThicknessMm};
 });
 if(tier==='pro'&&!source.plyBook.plies.some(p=>assignments[p.id]==='M40J'))throw Error('Pro tier requires explicit axial M40J candidate ply assignment');
 return {...source,configurationId:id,plyBook:{...source.plyBook,configurationId:id,revision:source.plyBook.revision,plies},materialCards,materialDensity,patchAreas:{},bom:{items:(source.bom?.items||[]).map(item=>({...item,massG:null}))},productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false};
}

export async function admitReferenceBundle(packet){
 if(!obj(packet)||packet.schema!=='VAOS_ENGINEERING_INPUT_BUNDLE_V1')throw Error('Invalid reference bundle schema');
 const c=packet.cad;
 if(!obj(c)||!validText(c.filename,200)||!/\.(step|stp)$/i.test(c.filename)||!sha(c.sha256)||typeof c.contentBase64!=='string'||c.contentBase64.length>13_333_336)throw Error('STEP reference bundle requires filename, digest and up to 10 MB of bytes');
 const cards=validatePrepregCards(packet.materialCards);
 let bytes;try{bytes=Uint8Array.from(atob(c.contentBase64),v=>v.charCodeAt(0))}catch{throw Error('Invalid STEP base64');}
 if(!bytes.length||bytes.length>10_000_000)throw Error('STEP reference size invalid');
 const decoder=new TextDecoder('ascii');
 if(!decoder.decode(bytes.subarray(0,64)).trimStart().startsWith('ISO-10303-21;')||!decoder.decode(bytes.subarray(-128)).trimEnd().endsWith('END-ISO-10303-21;'))throw Error('STEP exchange-file boundaries invalid');
 const actual=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 if(actual!==c.sha256.toLowerCase())throw Error('STEP reference hash mismatch');
 return {filename:c.filename,sha256:actual,bytes,cards,referencePlySheet:packet.referencePlySheet==null?null:validateReferencePlySheet(packet.referencePlySheet)};
}

export function validateReferencePlySheet(sheet){
 if(!obj(sheet)||!validText(sheet.source,220)||!validText(sheet.revision,100)||!sha(sheet.sha256)||!Array.isArray(sheet.rows)||!sheet.rows.length||sheet.rows.length>2000)throw Error('Invalid reference ply sheet');
 const ids=new Set();
 const rows=sheet.rows.map(p=>{
  if(!obj(p)||!validText(p.id,120)||!validText(p.patchId,120)||!validText(p.materialId,120)||!['XS','S','M','L','XL'].includes(p.size)||!(finite(p.orientationDeg,-360,360)||(p.orientationDeg===null&&validText(p.orientationLabel,40)&&/WOV|TWILL|(?:^|[-_])TW(?:[-_0-9]|$)|FABRIC/i.test(p.materialId)))||!finite(p.thicknessMm,.000001,10)||!Number.isSafeInteger(p.quantity)||p.quantity<1||p.quantity>256)throw Error('Invalid reference ply row');
  if(ids.has(p.id))throw Error('Duplicate source ply ID');ids.add(p.id);
  const out={id:p.id,size:p.size,patchId:p.patchId,materialId:p.materialId,orientationDeg:p.orientationDeg,thicknessMm:p.thicknessMm,quantity:p.quantity};
  for(const k of ['orientationLabel','sourceSide','sourceSurface','sourceStatus','sourceNote'])if(validText(p[k],220))out[k]=p[k];
  return out;
 });
 return {source:sheet.source,revision:sheet.revision,sha256:sheet.sha256.toLowerCase(),rows,productionAuthorized:false};
}
