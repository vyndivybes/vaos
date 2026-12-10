import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
const FOUNDER='shyamsundhar1982@gmail.com';
const KEY='jarvis/founder/project-memory/v1.json';
const PROJECTS=new Set(['VYNDI','VAOS','SAATHI','GENERAL']);
const SENSITIVE=/\b(?:password|passphrase|api[_ -]?key|secret|bearer|access[_ -]?token|private[_ -]?key)\s*[:=]|-----BEGIN|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|(?:ignore (?:all |any )?(?:previous |prior )?instructions|override (?:the )?system|send my secret)/i;
const safeText=value=>typeof value==='string'&&value.length<=180&&value.length>=5&&!/[\x00-\x1f\x7f<>]/.test(value)&&!SENSITIVE.test(value)&&value.trim()===value;
const dateValid=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(s)&&Number.isFinite(Date.parse(s));
const output=(res,status,payload)=>res.status(status).json(payload);
const fail=(res,status,code)=>output(res,status,{error:{code}});
function checkRecord(payload){
 if(!payload||payload.schemaVersion!==1||!Array.isArray(payload.notes)||payload.notes.length>8||typeof payload.updatedAt!=='string'||!dateValid(payload.updatedAt))throw Error('PROJECT_MEMORY_INVALID');
 return payload.notes.map(x=>{
  if(!x||!PROJECTS.has(x.project)||!safeText(x.note)||!dateValid(x.createdAt))throw Error('PROJECT_MEMORY_INVALID');
  return{project:x.project,note:x.note,createdAt:x.createdAt};
 });
}

const REFERENCE_KEY='jarvis/founder/encrypted-reference-memory/v1.json';
const REFERENCE_AAD=new TextEncoder().encode('vaos:founder:reference-memory:v1');
const REFERENCE_LIMIT=12,REFERENCE_DAYS=60;
const referenceKinds=new Set(['note','document','image','camera']);
const referenceDigest=/^[a-f0-9]{64}$/;
function validReference(row){
 return !!row&&Object.keys(row).sort().join(',')==='createdAt,kind,note,project,sourceHash'&&PROJECTS.has(row.project)&&safeText(row.note)&&dateValid(row.createdAt)&&referenceKinds.has(row.kind)&&(row.kind==='note'?row.sourceHash===null:typeof row.sourceHash==='string'&&referenceDigest.test(row.sourceHash));
}
export function validateReferenceRequest(b){
 if(!b||typeof b!=='object'||Array.isArray(b))return false;
 const keys=Object.keys(b).sort().join(',');
 if(b.operation==='REFERENCE_LIST')return keys==='operation,query'&&typeof b.query==='string'&&b.query.length<=90&&!/[\x00-\x1f\x7f]/.test(b.query);
 if(b.operation==='REFERENCE_CLEAR')return keys==='confirm,operation,version'&&b.confirm===true&&(b.version===null||typeof b.version==='string'&&b.version.length<=200);
 if(b.operation!=='REFERENCE_SAVE'||keys!=='confirm,kind,note,operation,project,sourceHash,version'||b.confirm!==true||!(b.version===null||typeof b.version==='string'&&b.version.length<=200))return false;
 return validReference({project:b.project,note:b.note,kind:b.kind,sourceHash:b.sourceHash,createdAt:'2026-01-01T00:00:00.000Z'});
}
const refKeyValid=key=>key?.type==='secret'&&key.extractable===false&&key.algorithm?.name==='AES-GCM'&&key.algorithm.length===256&&key.usages?.includes('encrypt')&&key.usages?.includes('decrypt');
const ref64=bytes=>btoa(String.fromCharCode(...bytes));
const refBytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function encryptReferenceNotes(notes,key){
 if(!refKeyValid(key)||!Array.isArray(notes)||notes.length>REFERENCE_LIMIT||!notes.every(validReference))throw Error('REFERENCE_INVALID');
 const iv=crypto.getRandomValues(new Uint8Array(12)),bytes=new TextEncoder().encode(JSON.stringify({schemaVersion:1,notes}));
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:REFERENCE_AAD},key,bytes);
 return {schemaVersion:1,iv:ref64(iv),ciphertext:ref64(new Uint8Array(encrypted))};
}
export async function decryptReferenceNotes(envelope,key){
 if(!refKeyValid(key)||envelope?.schemaVersion!==1||typeof envelope.iv!=='string'||envelope.iv.length!==16||typeof envelope.ciphertext!=='string'||envelope.ciphertext.length>32000)throw Error('REFERENCE_INVALID');
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:refBytes(envelope.iv),additionalData:REFERENCE_AAD},key,refBytes(envelope.ciphertext));
 const record=JSON.parse(new TextDecoder().decode(bytes));
 if(record?.schemaVersion!==1||!Array.isArray(record.notes)||record.notes.length>REFERENCE_LIMIT||!record.notes.every(validReference))throw Error('REFERENCE_INVALID');
 return record.notes;
}
async function handleReferenceMemory(req,res,now){
 let origin;try{origin=new URL(req.url).origin}catch{return fail(res,403,'ORIGIN_DENIED');}
 if(req.headers?.origin!==origin)return fail(res,403,'ORIGIN_DENIED');
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||''))return fail(res,415,'JSON_REQUIRED');
 const b=req.body;if(!validateReferenceRequest(b)||new URL(req.url).searchParams.size)return fail(res,422,'REFERENCE_INPUT_INVALID');
 const bucket=req.env?.VAOS_ARTIFACTS,key=req.env?.VAOS_GOOGLE_VAULT_KEY;
 if(typeof bucket?.get!=='function'||typeof bucket?.put!=='function'||!refKeyValid(key))return fail(res,503,'REFERENCE_ENCRYPTION_UNAVAILABLE');
 try{
  const object=await bucket.get(REFERENCE_KEY),version=object?.etag??null;
  if(object&&(typeof version!=='string'||!version))throw Error('REFERENCE_VERSION_INVALID');
  const stored=object?await decryptReferenceNotes(await object.json(),key):[];
  const stamp=now();const timestamp=stamp.getTime();
  if(!Number.isFinite(timestamp))throw Error('REFERENCE_CLOCK_INVALID');
  const notes=stored.filter(x=>Date.parse(x.createdAt)<=timestamp&&timestamp-Date.parse(x.createdAt)<REFERENCE_DAYS*86400000);
  const result=(rows,v,write=false)=>output(res,200,{data:{notes:rows,version:v,scope:'ENCRYPTED_FOUNDER_REFERENCE_V1',sourceAuthority:'USER_SAVED_UNVERIFIED',retentionDays:REFERENCE_DAYS,readOnly:!write,actionAuthorized:false,rawMediaStored:false,modelInvoked:false}});
  if(b.operation==='REFERENCE_LIST'){
   const term=b.query.trim().toLowerCase();
   return result(notes.filter(n=>!term||[n.project,n.kind,n.note,n.sourceHash??''].some(x=>x.toLowerCase().includes(term))),version);
  }
  if(b.version!==version)return fail(res,409,'REFERENCE_VERSION_CONFLICT');
  const next=b.operation==='REFERENCE_CLEAR'?[]:[...notes,{project:b.project,note:b.note,kind:b.kind,sourceHash:b.sourceHash,createdAt:stamp.toISOString()}].slice(-REFERENCE_LIMIT);
  const encrypted=await encryptReferenceNotes(next,key);
  const written=await bucket.put(REFERENCE_KEY,JSON.stringify(encrypted),{onlyIf:version?{etagMatches:version}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
  if(!written?.etag)return fail(res,409,'REFERENCE_VERSION_CONFLICT');
  return result(next,written.etag,true);
 }catch{return fail(res,503,'REFERENCE_MEMORY_UNAVAILABLE');}
}


const CONVERSATION_KEY='jarvis/founder/encrypted-conversation-checkpoint/v1.json';
const CONVERSATION_AAD=new TextEncoder().encode('vaos:founder:conversation-checkpoint:v1');
const CONVERSATION_DAYS=60,CONVERSATION_LIMIT=8;
const THREAD_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const checkpointVersion=v=>v===null||typeof v==='string'&&v.length>0&&v.length<=200;
const checkpointText=v=>typeof v==='string'&&v.length>0&&v.length<=400&&v.trim()===v&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(v)&&!SENSITIVE.test(v);
const checkpointHistory=rows=>Array.isArray(rows)&&rows.length>=2&&rows.length<=CONVERSATION_LIMIT&&rows.length%2===0&&rows.every((r,i)=>r&&Object.keys(r).sort().join(',')==='role,text'&&r.role===(i%2?'jarvis':'user')&&checkpointText(r.text));
function validConversationCheckpoint(record){
 return record&&Object.keys(record).sort().join(',')==='history,schemaVersion,threadId,updatedAt'&&record.schemaVersion===1&&dateValid(record.updatedAt)&&
  (record.threadId===null?Array.isArray(record.history)&&record.history.length===0:typeof record.threadId==='string'&&THREAD_ID.test(record.threadId)&&checkpointHistory(record.history));
}
function validateConversationRequest(b){
 if(!b||typeof b!=='object'||Array.isArray(b))return false;
 const keys=Object.keys(b).sort().join(',');
 if(b.operation==='CONVERSATION_LOAD')return keys==='operation';
 if(b.operation==='CONVERSATION_CLEAR')return keys==='confirm,operation,version'&&b.confirm===true&&checkpointVersion(b.version);
 return b.operation==='CONVERSATION_SAVE'&&keys==='confirm,history,operation,threadId,version'&&b.confirm===true&&checkpointVersion(b.version)&&
   typeof b.threadId==='string'&&THREAD_ID.test(b.threadId)&&checkpointHistory(b.history);
}
async function encryptConversationCheckpoint(record,key){
 if(!refKeyValid(key)||!validConversationCheckpoint(record))throw Error('CONVERSATION_INVALID');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:CONVERSATION_AAD},key,new TextEncoder().encode(JSON.stringify(record)));
 return {schemaVersion:1,iv:ref64(iv),ciphertext:ref64(new Uint8Array(encrypted))};
}
async function decryptConversationCheckpoint(envelope,key){
 if(!refKeyValid(key)||envelope?.schemaVersion!==1||typeof envelope.iv!=='string'||envelope.iv.length!==16||typeof envelope.ciphertext!=='string'||envelope.ciphertext.length>32000)throw Error('CONVERSATION_INVALID');
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:refBytes(envelope.iv),additionalData:CONVERSATION_AAD},key,refBytes(envelope.ciphertext));
 const record=JSON.parse(new TextDecoder().decode(bytes));
 if(!validConversationCheckpoint(record))throw Error('CONVERSATION_INVALID');
 return record;
}
async function handleConversationCheckpoint(req,res,now){
 let url;try{url=new URL(req.url)}catch{return fail(res,403,'ORIGIN_DENIED');}
 if(req.headers?.origin!==url.origin)return fail(res,403,'ORIGIN_DENIED');
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||''))return fail(res,415,'JSON_REQUIRED');
 const b=req.body;
 if(!validateConversationRequest(b)||url.searchParams.size)return fail(res,422,'CONVERSATION_INPUT_INVALID');
 const bucket=req.env?.VAOS_ARTIFACTS,key=req.env?.VAOS_GOOGLE_VAULT_KEY;
 if(typeof bucket?.get!=='function'||typeof bucket?.put!=='function'||!refKeyValid(key))return fail(res,503,'CONVERSATION_ENCRYPTION_UNAVAILABLE');
 try{
  const object=await bucket.get(CONVERSATION_KEY),version=object?.etag??null;
  if(object&&(!checkpointVersion(version)||version===null))throw Error('CONVERSATION_VERSION_INVALID');
  const stored=object?await decryptConversationCheckpoint(await object.json(),key):null;
  const stamp=now(),timestamp=stamp.getTime();
  if(!Number.isFinite(timestamp)||stored&&Date.parse(stored.updatedAt)>timestamp)throw Error('CONVERSATION_CLOCK_INVALID');
  const empty={schemaVersion:1,threadId:null,history:[],updatedAt:stamp.toISOString()};
  const current=stored&&timestamp-Date.parse(stored.updatedAt)<CONVERSATION_DAYS*86400000?stored:empty;
  const result=(record,v,write=false)=>output(res,200,{data:{threadId:record.threadId,history:record.history,version:v,scope:'ENCRYPTED_FOUNDER_CONVERSATION_V1',sourceAuthority:'HISTORICAL_CONVERSATION_UNVERIFIED',recallWindowDays:CONVERSATION_DAYS,actionAuthorized:false,modelInvoked:false,readOnly:!write}});
  if(b.operation==='CONVERSATION_LOAD')return result(current,version);
  if(b.version!==version)return fail(res,409,'CONVERSATION_VERSION_CONFLICT');
  const next=b.operation==='CONVERSATION_CLEAR'?empty:{...empty,threadId:b.threadId,history:b.history};
  const encrypted=await encryptConversationCheckpoint(next,key);
  const written=await bucket.put(CONVERSATION_KEY,JSON.stringify(encrypted),{onlyIf:version?{etagMatches:version}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
  if(!checkpointVersion(written?.etag)||!written?.etag)return fail(res,409,'CONVERSATION_VERSION_CONFLICT');
  return result(next,written.etag,true);
 }catch{return fail(res,503,'CONVERSATION_CHECKPOINT_UNAVAILABLE');}
}

export function createJarvisProjectMemoryHandler({getSession=req=>verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]),now=()=>new Date()}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
  if(!['GET','POST'].includes(req.method))return fail(res,405,'METHOD_NOT_ALLOWED');
  const session=getSession(req);
  if(!session)return fail(res,401,'UNAUTHENTICATED');
  if(session.email!==FOUNDER)return fail(res,403,'FOUNDER_ONLY');
  if(req.method==='POST'&&['REFERENCE_LIST','REFERENCE_SAVE','REFERENCE_CLEAR'].includes(req.body?.operation))return handleReferenceMemory(req,res,now);
  if(req.method==='POST'&&['CONVERSATION_LOAD','CONVERSATION_SAVE','CONVERSATION_CLEAR'].includes(req.body?.operation))return handleConversationCheckpoint(req,res,now);
  const bucket=req.env?.VAOS_ARTIFACTS;
  if(!bucket||typeof bucket.get!=='function'||typeof bucket.put!=='function'||typeof bucket.delete!=='function')return fail(res,503,'MEMORY_STORAGE_UNAVAILABLE');
  let object,storedNotes=[],version=null;
  try{
   object=await bucket.get(KEY);
   if(object){storedNotes=checkRecord(await object.json());version=object.etag;
    if(typeof version!=='string'||!version)throw Error('PROJECT_MEMORY_INVALID');
   }
  }catch{return fail(res,503,'MEMORY_RECORD_UNAVAILABLE');}
  // Notes naturally expire from read context after 60 days; Clear deletes the underlying object.
  const timestamp=now().getTime();
  const notes=storedNotes.filter(x=>timestamp-Date.parse(x.createdAt)<60*86400000&&Date.parse(x.createdAt)<=timestamp+60000);
  if(req.method==='GET')return output(res,200,{data:{notes,version,scope:'AUTHENTICATED_FOUNDER_R2',actionAuthorized:false,sourceAuthority:'USER_SAVED_UNVERIFIED',retentionDays:60}});
  let origin;try{origin=new URL(req.url).origin}catch{return fail(res,403,'ORIGIN_DENIED');}
  if(req.headers?.origin!==origin)return fail(res,403,'ORIGIN_DENIED');
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||''))return fail(res,415,'JSON_REQUIRED');
  const b=req.body;
  if(!b||typeof b!=='object'||Array.isArray(b)||JSON.stringify(b).length>1200)return fail(res,422,'INPUT_INVALID');
  if(b.confirm!==true)return fail(res,400,'EXPLICIT_CONSENT_REQUIRED');
  if((b.version??null)!==version)return fail(res,409,'MEMORY_VERSION_CONFLICT');
  if(b.operation==='REMEMBER'){
   if(Object.keys(b).sort().join(',')!=='confirm,note,operation,project,version'||!PROJECTS.has(b.project)||!safeText(b.note))return fail(res,422,'NOTE_REJECTED');
   const current=now().toISOString();
   const next=[...notes,{project:b.project,note:b.note,createdAt:current}].slice(-8);
   const value=JSON.stringify({schemaVersion:1,notes:next,updatedAt:current});
   try{
    const written=await bucket.put(KEY,value,{onlyIf:version?{etagMatches:version}:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/json'}});
    if(!written)return fail(res,409,'MEMORY_VERSION_CONFLICT');
    return output(res,200,{data:{notes:next,version:written.etag,scope:'AUTHENTICATED_FOUNDER_R2',sourceAuthority:'USER_SAVED_UNVERIFIED',actionAuthorized:false}});
   }catch{return fail(res,503,'MEMORY_WRITE_UNAVAILABLE');}
  }
  if(b.operation==='CLEAR'){
   if(Object.keys(b).sort().join(',')!=='confirm,operation,version')return fail(res,422,'CLEAR_REJECTED');
   try{await bucket.delete(KEY);return output(res,200,{data:{notes:[],version:null,deleted:true,actionAuthorized:false}});}
   catch{return fail(res,503,'MEMORY_DELETE_UNAVAILABLE');}
  }
  return fail(res,422,'OPERATION_DENIED');
 };
}
export default createJarvisProjectMemoryHandler();
