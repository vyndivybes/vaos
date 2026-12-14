/** Founder-only, immutable STEP/XLSX source archive for V8 Product Engineering. */
import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import {validateV8EngineeringDocument,nextV8DocumentVersion,canDeleteV8DocumentVersion} from '../v8-document-versions.mjs';

const FOUNDER='shyamsundhar1982@gmail.com';
const ROOT='product-engineering/documents/v1/';
const ID=/^[0-9a-f-]{36}$/i;
const VERSION=/^v[0-9a-f-]{36}$/i;
const fail=(res,status,code)=>res.status(status).json(apiError(code,code.replace(/_/g,' ')));
const safeId=()=>crypto.randomUUID();
async function digestHex(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');}
const manifestKey=id=>ROOT+'manifests/'+id+'.json';
const fileKey=(id,version,name)=>ROOT+'files/'+id+'/'+version+'/'+encodeURIComponent(name);

export function createV8DocumentVersionsHandler({
 getSession=req=>verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE]),
 now=()=>new Date(),uuid=safeId,
}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
  if(!['GET','POST','DELETE'].includes(req.method))return fail(res,405,'METHOD_NOT_ALLOWED');
  const session=getSession(req);
  if(!session)return fail(res,401,'UNAUTHENTICATED');
  if(session.email!==FOUNDER)return fail(res,403,'FOUNDER_ONLY');
  if(req.method!=='GET'&&(req.headers?.origin!==new URL(req.url).origin
    ||!/^application\/json(?:\s*;|$)/i.test(req.headers?.['content-type']||'')))
   return fail(res,403,'SAME_ORIGIN_JSON_REQUIRED');
  const bucket=req.env?.VAOS_ARTIFACTS;
  if(!bucket||typeof bucket.get!=='function'||typeof bucket.put!=='function'||typeof bucket.delete!=='function')
   return fail(res,503,'DOCUMENT_STORAGE_UNAVAILABLE');
  const body=req.body&&typeof req.body==='object'&&!Array.isArray(req.body)?req.body:{};
  const url=new URL(req.url);
  try{
   if(req.method==='GET'){
    if(typeof bucket.list!=='function')return fail(res,503,'DOCUMENT_LIST_UNAVAILABLE');
    const listed=await bucket.list({prefix:ROOT+'manifests/',limit:500});
    const docs=[];
    for(const item of listed.objects||[]){
     const id=item.key.slice((ROOT+'manifests/').length).replace(/\.json$/,'');
     if(!ID.test(id))continue;
     const object=await bucket.get(item.key);
     if(!object)continue;
     const manifest=await object.json();
     if(manifest?.schema==='VAOS_V8_DOCUMENT_MANIFEST_V1'&&manifest.deletedAt==null)docs.push(manifest);
    }
    return res.status(200).json({data:{documents:docs,partial:listed.truncated===true,
     supportedTypes:['.step','.stp','.xlsx'],immutableVersions:true,actionAuthorized:false}});
   }
   if(req.method==='POST'&&body.action==='upload'){
    const validated=await validateV8EngineeringDocument(body.file);
    const docId=body.documentId==null?uuid():body.documentId;
    if(!ID.test(docId))return fail(res,422,'DOCUMENT_ID_INVALID');
    const key=manifestKey(docId),prior=await bucket.get(key);
    let manifest=prior?await prior.json():null;
    if(manifest&&manifest.schema!=='VAOS_V8_DOCUMENT_MANIFEST_V1')return fail(res,409,'DOCUMENT_MANIFEST_INVALID');
    if(manifest&&manifest.kind!==validated.kind)return fail(res,409,'DOCUMENT_KIND_MISMATCH');
    if(manifest&&manifest.deletedAt)return fail(res,410,'DOCUMENT_HISTORY_DELETED');
    if(manifest&&manifest.name.toLowerCase()!==validated.name.toLowerCase())return fail(res,409,'DOCUMENT_NAME_MISMATCH');
    const versions=manifest?.versions||[];
    if(versions.length>=200)return fail(res,409,'DOCUMENT_VERSION_LIMIT');
    const versionId='v'+uuid();
    const objectKey=fileKey(docId,versionId,validated.name);
    const version=nextV8DocumentVersion(versions,{versionId,sha256:validated.sha256,objectKey,
     name:validated.name,kind:validated.kind,sizeBytes:validated.sizeBytes,uploadedAt:now().toISOString(),
     uploadedBy:session.email,geometryQualification:validated.geometryQualification||null,
     workbookImport:validated.workbookImport||null,sourceBoundary:validated.sourceBoundary});
    // Store the exact source bytes in R2 under a never-reused version key.
    const binary=validated.bytes;
    try{
     await bucket.put(objectKey,binary,{onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{
      contentType:validated.kind==='CAD_STEP'?'application/step':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      contentDisposition:'attachment; filename="'+validated.name.replace(/["\\\\]/g,'_')+'"'
     },customMetadata:{documentId:docId,versionId,sha256:validated.sha256,kind:validated.kind}});
     const readback=await bucket.get(objectKey);
     if(!readback||readback.size!==validated.sizeBytes
      ||await digestHex(new Uint8Array(await readback.arrayBuffer()))!==validated.sha256){
      await bucket.delete(objectKey);return fail(res,503,'DOCUMENT_STORAGE_READBACK_FAILED');
     }
    }catch{await bucket.delete(objectKey);return fail(res,503,'DOCUMENT_STORAGE_WRITE_FAILED')}
    const next={schema:'VAOS_V8_DOCUMENT_MANIFEST_V1',documentId:docId,name:validated.name,kind:validated.kind,
     activeVersionId:manifest?.activeVersionId||null,versions:[...versions,version],
     createdAt:manifest?.createdAt||now().toISOString(),updatedAt:now().toISOString(),
     deletedAt:null,actionAuthorized:false,
     auditEvents:[...(manifest?.auditEvents||[]),{event:'VERSION_UPLOADED',documentId:docId,versionId,
      sha256:validated.sha256,actor:session.email,at:now().toISOString()}]};
    const saved=await bucket.put(key,JSON.stringify(next),{onlyIf:prior?{etagMatches:prior.etag}:{etagDoesNotMatch:'*'},
     httpMetadata:{contentType:'application/json'}});
    if(!saved?.etag){await bucket.delete(objectKey);return fail(res,409,'DOCUMENT_VERSION_CONFLICT_RETRY');}
    return res.status(201).json({data:{documentId:docId,version,activeVersionId:next.activeVersionId,
     persisted:true,actionAuthorized:false}});
   }
   const docId=body.documentId||url.searchParams.get('documentId');
   if(!ID.test(docId||''))return fail(res,422,'DOCUMENT_ID_INVALID');
   const key=manifestKey(docId),object=await bucket.get(key);
   if(!object)return fail(res,404,'DOCUMENT_NOT_FOUND');
   const manifest=await object.json();
   if(manifest?.schema!=='VAOS_V8_DOCUMENT_MANIFEST_V1')return fail(res,503,'DOCUMENT_MANIFEST_INVALID');
   if(req.method==='POST'&&body.action==='activate'){
    if(!VERSION.test(body.versionId||''))return fail(res,422,'VERSION_ID_INVALID');
    const target=manifest.versions.find(v=>v.versionId===body.versionId&&v.status!=='DELETED');
    if(!target)return fail(res,404,'DOCUMENT_VERSION_NOT_FOUND');
    const previous=manifest.activeVersionId;
    manifest.versions=manifest.versions.map(v=>({...v,status:v.versionId===target.versionId?'ACTIVE':
     (v.status==='ACTIVE'?'RETAINED':v.status)}));
    manifest.activeVersionId=target.versionId;manifest.updatedAt=now().toISOString();
    manifest.auditEvents=[...(manifest.auditEvents||[]),{event:'VERSION_ACTIVATED',documentId:docId,
     previousVersionId:previous,versionId:target.versionId,actor:session.email,at:now().toISOString()}];
    const saved=await bucket.put(key,JSON.stringify(manifest),{onlyIf:{etagMatches:object.etag},httpMetadata:{contentType:'application/json'}});
    if(!saved?.etag)return fail(res,409,'DOCUMENT_VERSION_CONFLICT_RETRY');
    return res.status(200).json({data:{documentId:docId,activeVersionId:target.versionId,actionAuthorized:false}});
   }
   if(req.method==='POST'&&body.action==='reference'){
    if(!VERSION.test(body.versionId||'')||typeof body.referenceId!=='string'
     ||! /^[A-Za-z0-9._:-]{1,160}$/.test(body.referenceId))return fail(res,422,'DOCUMENT_REFERENCE_INVALID');
    const target=manifest.versions.find(v=>v.versionId===body.versionId&&v.status!=='DELETED');
    if(!target)return fail(res,404,'DOCUMENT_VERSION_NOT_FOUND');
    if(!target.references.includes(body.referenceId))target.references.push(body.referenceId);
    manifest.updatedAt=now().toISOString();
    manifest.auditEvents=[...(manifest.auditEvents||[]),{event:'VERSION_REFERENCED',documentId:docId,
     versionId:target.versionId,referenceId:body.referenceId,actor:session.email,at:now().toISOString()}];
    const saved=await bucket.put(key,JSON.stringify(manifest),{onlyIf:{etagMatches:object.etag},httpMetadata:{contentType:'application/json'}});
    if(!saved?.etag)return fail(res,409,'DOCUMENT_VERSION_CONFLICT_RETRY');
    return res.status(200).json({data:{referenced:true,actionAuthorized:false}});
   }
   if(req.method==='POST'&&body.action==='download'){
    if(!VERSION.test(body.versionId||''))return fail(res,422,'VERSION_ID_INVALID');
    const target=manifest.versions.find(v=>v.versionId===body.versionId&&v.status!=='DELETED');
    if(!target)return fail(res,404,'DOCUMENT_VERSION_NOT_FOUND');
    const stored=await bucket.get(target.objectKey);
    if(!stored)return fail(res,503,'DOCUMENT_BYTES_UNAVAILABLE');
    const array=await stored.arrayBuffer();
    if(await digestHex(new Uint8Array(array))!==target.sha256)return fail(res,503,'DOCUMENT_BYTES_DIGEST_MISMATCH');
    return new Response(array,{headers:{'Content-Type':stored.httpMetadata?.contentType||'application/octet-stream',
     'Content-Disposition':'attachment; filename="'+target.name.replace(/["\\\\]/g,'_')+'"',
     'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
   }
   if(req.method==='DELETE'&&body.action==='delete-version'){
    if(body.confirm!==true||!VERSION.test(body.versionId||''))return fail(res,400,'DELETE_CONFIRMATION_REQUIRED');
    const target=manifest.versions.find(v=>v.versionId===body.versionId);
    const gate=canDeleteV8DocumentVersion(target);
    if(!gate.allowed&&gate.reason!=='VERSION_REFERENCED_BY_ENGINEERING_EVIDENCE')return fail(res,409,gate.reason);
    if(gate.reason==='VERSION_REFERENCED_BY_ENGINEERING_EVIDENCE'&&body.confirmReferenced!==true)
     return res.status(409).json({error:{code:'VERSION_REFERENCED_BY_ENGINEERING_EVIDENCE',message:'This version is referenced by engineering evidence. Confirm deletion to remove file bytes while retaining the evidence record and audit metadata.',affectedReferences:target.references}});
    target.status='DELETED';target.deletedAt=now().toISOString();target.deletedBy=session.email;
    manifest.updatedAt=now().toISOString();
    manifest.auditEvents=[...(manifest.auditEvents||[]),{event:'VERSION_DELETED',documentId:docId,
     versionId:target.versionId,actor:session.email,at:now().toISOString(),retainedReferences:target.references||[]}];
    const saved=await bucket.put(key,JSON.stringify(manifest),{onlyIf:{etagMatches:object.etag},httpMetadata:{contentType:'application/json'}});
    if(!saved?.etag)return fail(res,409,'DOCUMENT_VERSION_CONFLICT_RETRY');
    await bucket.delete(target.objectKey);
    return res.status(200).json({data:{deleted:true,versionId:target.versionId,auditRetained:true}});
   }
   if(req.method==='DELETE'&&body.action==='delete-document'){
    if(body.confirm!==true)return fail(res,400,'DELETE_CONFIRMATION_REQUIRED');
    const affectedReferences=manifest.versions.flatMap(v=>(v.references||[]).map(referenceId=>({version:v.version,referenceId})));
    if(affectedReferences.length&&body.confirmReferenced!==true)
     return res.status(409).json({error:{code:'DOCUMENT_HISTORY_REFERENCED',message:'Document history is referenced by engineering evidence. Confirm deletion to remove stored file bytes while preserving evidence records.',affectedReferences}});
    manifest.activeVersionId=null;
    manifest.versions=manifest.versions.map(v=>({...v,status:'DELETED',deletedAt:now().toISOString(),deletedBy:session.email}));
    manifest.deletedAt=now().toISOString();manifest.updatedAt=now().toISOString();
    manifest.auditEvents=[...(manifest.auditEvents||[]),{event:'DOCUMENT_HISTORY_DELETED',documentId:docId,
     actor:session.email,versionCount:manifest.versions.length,at:now().toISOString(),affectedReferences}];
    const saved=await bucket.put(key,JSON.stringify(manifest),{onlyIf:{etagMatches:object.etag},httpMetadata:{contentType:'application/json'}});
    if(!saved?.etag)return fail(res,409,'DOCUMENT_VERSION_CONFLICT_RETRY');
    for(const version of manifest.versions)await bucket.delete(version.objectKey);
    return res.status(200).json({data:{deleted:true,versionsDeleted:manifest.versions.length,auditRetained:true}});
   }
   return fail(res,422,'DOCUMENT_ACTION_INVALID');
  }catch(error){
   const code=String(error?.message||'').match(/^[A-Z0-9_]{3,80}$/)?.[0]||'DOCUMENT_OPERATION_FAILED';
   return fail(res,422,code);
  }
 };
}
export default createV8DocumentVersionsHandler();
