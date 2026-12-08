import {validateAcademyPilot} from './dataset.mjs';
// Offline lexical evidence retrieval only. No LLM invocation or private input ingestion.
const words=s=>(String(s).toLowerCase().match(/[a-z0-9]+/g)||[]).filter(x=>x.length>2);
export function createAcademyRetriever(rows){
 validateAcademyPilot(rows,rows.length/12);
 const docs=rows.filter(r=>r.split==='train').map(r=>({id:r.id,role:r.role,source:r.source,instruction:r.instruction,input:r.input,expected:r.expected,tokens:new Set(words(r.instruction+' '+JSON.stringify(r.input)))}));
 const df=new Map();for(const d of docs)for(const w of d.tokens)df.set(w,(df.get(w)||0)+1);
 return function retrieve(query,{role,limit=3}={}){
  if(typeof query!=='string'||query.length>300||!Number.isInteger(limit)||limit<1||limit>5)throw Error('ACADEMY_QUERY_INVALID');
  const terms=[...new Set(words(query))];
  const matches=docs.filter(d=>role===undefined||d.role===role).map(d=>({d,score:terms.reduce((n,w)=>n+(d.tokens.has(w)?Math.log(1+docs.length/(df.get(w)||1)):0),0)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id)).slice(0,limit).map(({d,score})=>({id:d.id,role:d.role,source:d.source,score,instruction:d.instruction,input:d.input,expected:d.expected}));
  return {matches,syntheticOnly:true,readOnly:true,actionAuthorized:false,modelInvoked:false};
 };
}
