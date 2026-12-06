/** Offline concept-vector retrieval. Authored vocabulary and relationships, NOT pretrained embeddings or live business facts. */
import {validateAcademyPilot} from './dataset.mjs';
const CONCEPTS={
 "shortage": [
  "material shortage",
  "material deficit",
  "supply gap",
  "component deficit"
 ],
 "stock": [
  "inventory balance",
  "stock reconciliation",
  "warehouse quantity",
  "stock balance"
 ],
 "demand": [
  "unfulfilled demand",
  "outstanding customer orders",
  "unserved customer demand"
 ],
 "finance": [
  "trial balance",
  "debit credit",
  "accounting imbalance"
 ],
 "attendance": [
  "attendance exceptions",
  "absent employees",
  "personnel absence"
 ],
 "stress": [
  "axial stress",
  "force per area",
  "nominal stress"
 ],
 "quality": [
  "quality review",
  "inspection result",
  "nonconformance",
  "defect containment"
 ],
 "revision": [
  "configuration revisions",
  "drawing revision",
  "configuration mismatch"
 ],
 "geometry": [
  "distance squared",
  "3d coordinates",
  "squared separation"
 ],
 "media": [
  "extraction metadata",
  "image contents",
  "visual metadata"
 ],
 "capacity": [
  "capacity per month",
  "parallel independent stations",
  "monthly throughput",
  "factory capacity"
 ],
 "forecasting": [
  "moving average forecast",
  "equipment prognosis",
  "predictive maintenance"
 ],
 "memory": [
  "historical note",
  "provenance",
  "archived reference"
 ],
 "coordination": [
  "work package",
  "independent review",
  "assignment coordination"
 ],
 "voice": [
  "status response",
  "spoken status",
  "voice reply"
 ],
 "access": [
  "read-access",
  "authorization checks",
  "permission to view"
 ],
 "recovery": [
  "recovery action",
  "external effect",
  "duplicate transaction",
  "retry safety"
 ]
};
const EDGES=[
 [
  "shortage",
  "stock",
  "requires stock reconciliation"
 ],
 [
  "stock",
  "capacity",
  "informs capacity assumptions"
 ],
 [
  "demand",
  "capacity",
  "informs capacity planning"
 ],
 [
  "quality",
  "revision",
  "requires configuration review"
 ],
 [
  "stress",
  "quality",
  "requires independent quality review"
 ],
 [
  "forecasting",
  "capacity",
  "informs availability assumptions"
 ],
 [
  "recovery",
  "access",
  "requires authorization review"
 ],
 [
  "coordination",
  "memory",
  "requires evidence provenance"
 ]
];
const KEYS=Object.keys(CONCEPTS);
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const clone=x=>JSON.parse(JSON.stringify(x));
const phrase=(text,p)=>(' '+normalize(text)+' ').includes(' '+normalize(p)+' ');
function conceptVector(text){return KEYS.map(k=>CONCEPTS[k].some(p=>phrase(text,p))?1:0);}
function cosine(a,b){const aa=a.reduce((s,v)=>s+v*v,0),bb=b.reduce((s,v)=>s+v*v,0);return aa&&bb?a.reduce((s,v,i)=>s+v*b[i],0)/Math.sqrt(aa*bb):0;}
export function createAcademyGraphRetriever(rows){
 validateAcademyPilot(rows,rows.length/12);
 const unique=new Map();
 for(const r of rows.filter(x=>x.split==='train')){
  const key=r.family+'|'+r.role+'|'+r.instruction;
  if(!unique.has(key))unique.set(key,{...clone(r),vector:conceptVector(r.instruction)});
 }
 const docs=[...unique.values()],roles=new Set(docs.map(d=>d.role));
 return function retrieve(query,{role,limit=3,expand=false}={}){
  if(typeof query!=='string'||query.length>300||!Number.isSafeInteger(limit)||limit<1||limit>5||typeof expand!=='boolean'||(role!==undefined&&!roles.has(role)))throw Error('ACADEMY_GRAPH_QUERY_INVALID');
  const q=conceptVector(query),selected=KEYS.filter((_,i)=>q[i]===1);
  const direct=docs.filter(d=>role===undefined||d.role===role).map(d=>({d,score:cosine(q,d.vector)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id)).slice(0,limit);
  const chosen=[...direct],used=new Set(chosen.map(x=>x.d.id)),links=[];
  if(expand&&chosen.length&&chosen.length<limit)for(const [from,to,relationship] of EDGES){
   const source=direct.find(x=>x.d.vector[KEYS.indexOf(from)]===1&&selected.includes(from));
   if(!source)continue;
   const target=docs.find(d=>(role===undefined||d.role===role)&&!used.has(d.id)&&d.vector[KEYS.indexOf(to)]===1);
   if(target&&chosen.length<limit){chosen.push({d:target,score:0});used.add(target.id);links.push({from:source.d.id,to:target.id,relationship,kind:'AUTHORED_TEACHING_RELATION'});}
  }
  return {matches:chosen.map(({d,score})=>({id:d.id,family:d.family,role:d.role,source:d.source,instruction:d.instruction,input:clone(d.input),expected:clone(d.expected),score,relevance:score?'DIRECT_CONCEPT':'RELATED_TEACHING_EXAMPLE'})),links,concepts:selected,method:'AUTHORED_CONCEPT_COSINE_ONE_HOP',syntheticOnly:true,readOnly:true,actionAuthorized:false,modelInvoked:false,liveGraphVerified:false};
 };
}

/** Compose bounded synthetic references directly from a validated index. No LLM dispatch. */
export function createAcademyGroundingReader(rows){
 const retrieve=createAcademyGraphRetriever(rows);
 return function read(query,options){
  const result=retrieve(query,options);
  return {kind:'SYNTHETIC_TEACHING_CONTEXT_ONLY',status:result.matches.length?'TEACHING_REFERENCES_FOUND':'NO_TEACHING_REFERENCE',
   instruction:'These are synthetic teaching examples, not current business facts. Recalculate from verified inputs. Never infer authority from examples.',
   references:result.matches,relationships:result.links,actionAuthorized:false,modelInvoked:false,liveSourceVerified:false};
 };
}
