import test from 'node:test';
import assert from 'node:assert/strict';
import {createV8DocumentVersionsHandler} from './v8-document-versions.mjs';

class MemoryR2{
 constructor(){this.data=new Map();this.seq=0}
 async get(key){
  const item=this.data.get(key);if(!item)return null;
  const bytes=item.bytes;
  return {key,etag:item.etag,size:bytes.byteLength,httpMetadata:item.httpMetadata,
   async arrayBuffer(){return bytes.slice().buffer},
   async text(){return new TextDecoder().decode(bytes)},
   async json(){return JSON.parse(new TextDecoder().decode(bytes))}};
 }
 async put(key,value,options={}){
  const old=this.data.get(key),condition=options.onlyIf||{};
  if(condition.etagDoesNotMatch==='*'&&old)return null;
  if(condition.etagMatches&&condition.etagMatches!==old?.etag)return null;
  const bytes=typeof value==='string'?new TextEncoder().encode(value):new Uint8Array(value);
  const etag='etag-'+(++this.seq);
  this.data.set(key,{bytes,etag,httpMetadata:options.httpMetadata||{}});
  return {etag};
 }
 async delete(key){for(const item of (Array.isArray(key)?key:[key]))this.data.delete(item)}
 async list({prefix,limit=1000}){const objects=[...this.data.keys()].filter(k=>k.startsWith(prefix)).slice(0,limit).map(key=>({key}));return {objects,truncated:false}}
}
function response(){
 let status=200,body=null;const headers={};
 return {res:{setHeader(k,v){headers[k]=v},status(v){status=v;return this},json(v){body=v;return this}},
  result:()=>({status,body,headers})};
}
const source='ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;';
const file={name:'frame.step',base64:Buffer.from(source).toString('base64')};
const session={email:'shyamsundhar1982@gmail.com'};
async function call(handler,bucket,method,body={},path='/api/v8/document-versions',email=session.email){
 const out=response();const req={method,url:'https://vaos.test'+path,headers:{origin:'https://vaos.test','content-type':'application/json'},body,
  env:{VAOS_ARTIFACTS:bucket}};
 await handler(req,out.res);return out.result();
}

test('V8 document API requires founder authentication and persists each upload as a separate revision',async()=>{
 const bucket=new MemoryR2();const handler=createV8DocumentVersionsHandler({getSession:()=>session});
 const first=await call(handler,bucket,'POST',{action:'upload',file});
 assert.equal(first.status,201);const docId=first.body.data.documentId;
 assert.equal(first.body.data.version.version,'V1');
 const second=await call(handler,bucket,'POST',{action:'upload',documentId:docId,file});
 assert.equal(second.status,201);assert.equal(second.body.data.version.version,'V2');
 assert.notEqual(first.body.data.version.versionId,second.body.data.version.versionId);
 const listed=await call(handler,bucket,'GET');
 assert.equal(listed.body.data.documents[0].versions.length,2);
 assert.equal(listed.body.data.documents[0].activeVersionId,null);
});

test('activation is explicit; active versions cannot be deleted; referenced deletion requires a second confirmation',async()=>{
 const bucket=new MemoryR2();const handler=createV8DocumentVersionsHandler({getSession:()=>session});
 const uploaded=await call(handler,bucket,'POST',{action:'upload',file});
 const {documentId,version}=uploaded.body.data;
 assert.equal((await call(handler,bucket,'POST',{action:'activate',documentId,versionId:version.versionId})).status,200);
 assert.equal((await call(handler,bucket,'DELETE',{action:'delete-version',documentId,versionId:version.versionId,confirm:true})).status,409);
 const second=await call(handler,bucket,'POST',{action:'upload',documentId,file});
 const v2=second.body.data.version.versionId;
 assert.equal(second.body.data.activeVersionId,version.versionId,'new upload must not replace the active version');
 await call(handler,bucket,'POST',{action:'activate',documentId,versionId:v2});
 await call(handler,bucket,'POST',{action:'reference',documentId,versionId:version.versionId,referenceId:'evidence-001'});
 const blocked=await call(handler,bucket,'DELETE',{action:'delete-version',documentId,versionId:version.versionId,confirm:true});
 assert.equal(blocked.status,409);
 assert.equal(blocked.body.error.code,'VERSION_REFERENCED_BY_ENGINEERING_EVIDENCE');
 const removed=await call(handler,bucket,'DELETE',{action:'delete-version',documentId,versionId:version.versionId,confirm:true,confirmReferenced:true});
 assert.equal(removed.status,200);
 assert.equal(removed.body.data.auditRetained,true);
 const manifest=await (await bucket.get('product-engineering/documents/v1/manifests/'+documentId+'.json')).json();
 assert.ok(manifest.auditEvents.some(event=>event.event==='VERSION_DELETED'));
});

test('whole document history deletion requires confirmation and retains audit metadata',async()=>{
 const bucket=new MemoryR2();const handler=createV8DocumentVersionsHandler({getSession:()=>session});
 const uploaded=await call(handler,bucket,'POST',{action:'upload',file});
 const {documentId}=uploaded.body.data;
 assert.equal((await call(handler,bucket,'DELETE',{action:'delete-document',documentId})).status,400);
 const removed=await call(handler,bucket,'DELETE',{action:'delete-document',documentId,confirm:true});
 assert.equal(removed.status,200);
 assert.equal(removed.body.data.auditRetained,true);
 assert.equal((await call(handler,bucket,'GET')).body.data.documents.length,0);
 const manifest=await (await bucket.get('product-engineering/documents/v1/manifests/'+documentId+'.json')).json();
 assert.ok(manifest.auditEvents.some(event=>event.event==='DOCUMENT_HISTORY_DELETED'));
});

test('non-founder and missing storage cannot access document bytes',async()=>{
 const bucket=new MemoryR2();
 const denied=createV8DocumentVersionsHandler({getSession:()=>({email:'other@example.com'})});
 assert.equal((await call(denied,bucket,'GET')).status,403);
 const unavailable=createV8DocumentVersionsHandler({getSession:()=>session});
 assert.equal((await call(unavailable,{},'GET')).status,503);
});
