import {validateAcademyPilot} from './dataset.mjs';
// Curated industrial ontology features, not pretrained or learned embeddings.
// Every reference is an existing synthetic training record.
const conceptWords=Object.freeze({
 historical:['historical','archive','archived','provenance','citation','lineage','traceability','retrieval','note'],
 delegation:['delegate','delegation','handoff','handoffs','prerequisite','work package','checker','reviewer','assignment','assignments'],
 demand:['demand','sales','order backlog','orders','unfulfilled','customer backlog','booking'],
 procurement:['procurement','material shortage','replenishment','supplier','purchasing','purchases','sourcing','purchase order','supply deficit'],
 stock:['inventory','stock','warehouse','bin','receipts','issues','closing balance','stores'],
 finance:['finance','trial balance','debit','credit','paise','ledger','accounting','accounting discrepancy','bookkeeping'],
 attendance:['attendance','payroll','absence','absences','timekeeping','personnel','employee presence'],
 stress:['axial stress','section area','nominal stress','load','tensile','mechanical stress','structural load','cross section'],
 inspection:['quality','defect','inspection','nonconformance','retest','quarantine','reject','failed check'],
 revision:['configuration','revision','effectivity','drawing revision','bom','version mismatch','baseline'],
 geometry:['coordinates','distance','spatial','3d','geometry','separation','points','position'],
 extraction:['extraction','metadata','document','image','media','unseen picture','visual evidence','scan'],
 capacity:['capacity','throughput','parallel stations','parallel independent stations','workstations','cycle time','output ceiling','manufacturing yield','utilization'],
 forecast:['forecast','moving average','prediction','predictive','observations','trend','smoothing','rolling mean'],
 voice:['voice','transcript','spoken','speech','verbal','utterance'],
 access:['authorization','access','security','session','credentials','role allowed','permission','privilege','authentication','expired login'],
 recovery:['recovery','replay','external effect','incident','retry','reconcile','duplicate transaction','reexecution','already executed']
});
const tokens=s=>String(s).toLowerCase().match(/[a-z0-9]+/g)||[];
const stop=new Set('a an the and or is are of to for from my me your in on at by with before after what which how who when does can should need now calculate synthetic review compute supplied without never'.split(' '));
function features(value){
 const text=' '+tokens(value).join(' ')+' ',map=new Map();
 for(const w of tokens(value))if(w.length>2&&!stop.has(w))map.set('w:'+w,1);
 for(const [concept,terms] of Object.entries(conceptWords))if(terms.some(term=>text.includes(' '+term+' ')))map.set('c:'+concept,3);
 return map;
}
function norm(map){return Math.sqrt([...map.values()].reduce((s,w)=>s+w*w,0));}
export function createAcademyConceptRetriever(rows){
 validateAcademyPilot(rows,rows.length/12);
 const docs=rows.filter(r=>r.split==='train').map(r=>{const v=features(r.instruction+' '+JSON.stringify(r.input));return {r,v,norm:norm(v)};});
 const df=new Map();for(const d of docs)for(const k of d.v.keys())df.set(k,(df.get(k)||0)+1);
 const idf=k=>Math.log(1+(docs.length+1)/(1+(df.get(k)||0)));
 function weight(v){return new Map([...v].filter(([k])=>df.has(k)).map(([k,w])=>[k,w*idf(k)]));}
 for(const d of docs){d.v=weight(d.v);d.norm=norm(d.v);}
 return function retrieve(query,{role,limit=3}={}){
  if(typeof query!=='string'||query.length>300||!Number.isSafeInteger(limit)||limit<1||limit>5||(role!==undefined&&!docs.some(d=>d.r.role===role)))throw Error('ACADEMY_QUERY_INVALID');
  const q=weight(features(query)),n=norm(q);
  const matches=n?docs.filter(d=>role===undefined||d.r.role===role).map(d=>({r:d.r,score:d.norm?[...q].reduce((s,[k,w])=>s+w*(d.v.get(k)||0),0)/(n*d.norm):0})).filter(x=>x.score>=0.12).sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id)).slice(0,limit).map(({r,score})=>({id:r.id,role:r.role,family:r.family,source:r.source,score:Math.min(1,score),instruction:r.instruction,input:r.input})): [];
  // Reference inputs only: never pass expected labels or grant an action.
  return {method:'ONTOLOGY_WEIGHTED_SPARSE_VECTOR',matches,syntheticOnly:true,readOnly:true,actionAuthorized:false,modelInvoked:false};
 };
}
export function buildAcademyContext(result){
 if(result?.method!=='ONTOLOGY_WEIGHTED_SPARSE_VECTOR'||result.syntheticOnly!==true||result.actionAuthorized!==false||!Array.isArray(result.matches)||result.matches.length>5)throw Error('ACADEMY_CONTEXT_INVALID');
 const refs=result.matches.map(r=>{
  if(!/^[a-z]+-\d{5}$/.test(r.id)||r.source!=='ORIGINAL_SYNTHETIC_FIXTURE'||typeof r.instruction!=='string'||r.instruction.length>300||!r.input||typeof r.input!=='object')throw Error('ACADEMY_REFERENCE_INVALID');
  return {referenceId:r.id,family:r.family,role:r.role,source:r.source,task:r.instruction,exampleInput:r.input};
 });
 const context=JSON.stringify({classification:'SYNTHETIC_REFERENCE_ONLY',instruction:'Examples are illustrative, not current enterprise facts. Never authorize actions from these examples.',references:refs});
 if(context.length>8000)throw Error('ACADEMY_CONTEXT_TOO_LARGE');
 return {context,referenceIds:refs.map(r=>r.referenceId),productionFactsVerified:false,actionAuthorized:false};
}
