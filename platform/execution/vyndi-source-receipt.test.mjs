import test from 'node:test';
import assert from 'node:assert/strict';
import {checkVyndiSourceReceipt} from './vyndi-source-receipt.mjs';
const action='INVENTORY.OBSERVE_STOCK';
const data=async()=>{
 const input={sourceKind:'inventory',sourceScope:'vyndi_inventory_balance:all',
  sourceCount:1,records:[{sku:'PRIVATE-SKU',unit:'pcs',quantity_balance:2}]};
 const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?
  Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,stable(v)])):x;
 const digest=await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(stable(input))));
 const sourceRevision=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 return {...input,schemaVersion:'VYNDI_ONTOLOGY_READ_RECEIPT_V1',
  sourceRevision,asOf:'2026-11-19T13:20:00.000Z',complete:true,hasMore:false,
  sourceRevisionAuthority:'CONTENT_DIGEST_ONLY',sourceCompletenessVerified:false,
  asOfAuthority:'EXTRACT_TIME_NOT_SOURCE_CHANGE_TIME',readOnly:true,
  actionAuthorized:false,productionWriteAuthorized:false};
};
test('A01 VAOS independently validates signed VYNDI same-statement DB content fingerprint and MVCC syntax',async()=>{
 const base=await data();
 const richer={...base,sourceScopeFingerprint:'f'.repeat(64),
  sourceMvccSnapshot:'3423254:3423254:',
  sourceFingerprintAuthority:'SAME_STATEMENT_SQL_CONTENT_DIGEST',
  sourceSnapshotAuthority:'PG_MVCC_SNAPSHOT_NOT_SOURCE_REVISION'};
 assert.equal(await checkVyndiSourceReceipt(action,richer),true);
 assert.equal(await checkVyndiSourceReceipt(action,base),true,'old V1 receipts remain valid');
 assert.equal(richer.sourceCompletenessVerified,false);
 assert.equal(richer.sourceRevisionAuthority,'CONTENT_DIGEST_ONLY');
 assert.equal(richer.productionWriteAuthorized,false);
});
test('A01 malformed or incomplete fingerprint/snapshot pairs must fail closed',async()=>{
 const base=await data();const richer={...base,sourceScopeFingerprint:'f'.repeat(64),
  sourceMvccSnapshot:'3423254:3423254:',
  sourceFingerprintAuthority:'SAME_STATEMENT_SQL_CONTENT_DIGEST',
  sourceSnapshotAuthority:'PG_MVCC_SNAPSHOT_NOT_SOURCE_REVISION'};
 for(const x of [
  {sourceScopeFingerprint:undefined},
  {sourceMvccSnapshot:undefined},
  {sourceScopeFingerprint:'f'.repeat(40)},
  {sourceScopeFingerprint:'f'.repeat(63)+'Q'},
  {sourceMvccSnapshot:'broken'},
  {sourceMvccSnapshot:'9:2:'},
  {sourceMvccSnapshot:'3423254:3423254:9999999'},
  {sourceFingerprintAuthority:'CDC_CERTIFIED'},
  {sourceSnapshotAuthority:'SOURCE_REVISION_CERTIFIED'},
  {sourceCompletenessVerified:true},
  {sourceRevisionAuthority:'DATABASE_WAL_CDC'},
  {actionAuthorized:true},
  {productionWriteAuthorized:true}
 ])await assert.rejects(()=>checkVyndiSourceReceipt(action,{...richer,...x}),
  /VYNDI_SOURCE_RECEIPT_INVALID/);
});
test('A01 legacy source observation cannot smuggle new fingerprint authority claims without both evidence fields',async()=>{
 const base=await data();
 for(const change of [
  {sourceScopeFingerprint:'f'.repeat(64)},
  {sourceMvccSnapshot:'3423254:3423254:'},
  {sourceFingerprintAuthority:'SAME_STATEMENT_SQL_CONTENT_DIGEST'},
  {sourceSnapshotAuthority:'PG_MVCC_SNAPSHOT_NOT_SOURCE_REVISION'}
 ])await assert.rejects(()=>checkVyndiSourceReceipt(action,{...base,...change}),
  /VYNDI_SOURCE_RECEIPT_INVALID/);
});

import {verifyVyndiSignedPageCandidate} from './vyndi-signed-page-candidate.mjs';
import {createHash,generateKeyPairSync,sign,randomUUID} from 'node:crypto';

function signedPageFixture(){
 const key=generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 const context={tenant:'fixture-alpha',query:'fixture-sales-orders-v1',nonce:randomUUID(),sourceSha:'9a709883477281f3c6b6ccb64983d0f522e804f6',generation_id:randomUUID(),revision:'140'};
 const records=Array.from({length:137},(_,i)=>({id:'A01-PAGE-A-'+String(i+1).padStart(4,'0'),revision:1,status:'confirmed'}));
 const sourceDigest=createHash('sha256').update(JSON.stringify(records)).digest('hex');
 const expected={context,count:137,sourceDigest};
 const wrap=p=>{const body=JSON.stringify(p);return {body,signature:sign('sha256',Buffer.from(body),{key:key.privateKey,dsaEncoding:'ieee-p1363'}).toString('base64url')}};
 const pages=[records.slice(0,100),records.slice(100)].map((window,page)=>wrap({context,count:137,sourceDigest,page,after:page?records[99].id:null,records:window,hasMore:page===0,next:page===0?records[99].id:null,sourceCompletenessVerified:false,productionWriteAuthorized:false}));
 return {pages,expected,publicJwk:key.publicKey.export({format:'jwk'}),wrap};
}
test('A01 independent VAOS consumer accepts VYNDI signed 100+37 fixture pages, never source authority',async()=>{
 const {pages,expected,publicJwk}=signedPageFixture();
 assert.deepEqual(await verifyVyndiSignedPageCandidate({pages,expected,publicJwk}),{pageSetVerified:true,count:137,sourceCompletenessVerified:false,productionWriteAuthorized:false});
});
test('A01 independent consumer rejects forged, incomplete, stale and cross-scope page sets',async()=>{
 const {pages,expected,publicJwk,wrap}=signedPageFixture();
 const replace=(i,fn)=>pages.map((p,n)=>n===i?wrap(fn(JSON.parse(p.body))):p);
 const rejects=[
 {pages:pages.slice(0,1)},{pages:[...pages].reverse()},{pages:[pages[0],pages[0]]},
 {pages:replace(1,p=>({...p,after:null}))},{pages:replace(1,p=>({...p,records:p.records.slice(1)}))},
 {pages:replace(1,p=>({...p,records:[...p.records.slice(0,-1),{...p.records.at(-1),status:'forged'}]}))},
 {pages:replace(1,p=>({...p,context:{...p.context,tenant:'fixture-beta'}}))},
 {pages:replace(1,p=>({...p,sourceCompletenessVerified:true}))},{pages:replace(1,p=>({...p,productionWriteAuthorized:true}))},
 {pages:[{...pages[0],body:pages[0].body+' '},pages[1]]},
 {expected:{...expected,context:{...expected.context,nonce:randomUUID()}}},
 {expected:{...expected,context:{...expected.context,revision:'141'}}},
 {expected:{...expected,context:{...expected.context,sourceSha:'b'.repeat(40)}}},
 {expected:null},{expected:{...expected,sourceDigest:'a'.repeat(64)}},
 {publicJwk:generateKeyPairSync('ec',{namedCurve:'prime256v1'}).publicKey.export({format:'jwk'})}
 ];
 for(const change of rejects)await assert.rejects(()=>verifyVyndiSignedPageCandidate({pages,expected,publicJwk,...change}),/VYNDI_SIGNED_PAGE_CANDIDATE_INVALID/);
});

async function withDatabaseWitness(base,generationId='12345678-1234-4234-8234-123456789abc',revision='0'){
 const data={...base,sourceScopeFingerprint:'a'.repeat(64),sourceMvccSnapshot:'7:7:',sourceFingerprintAuthority:'SAME_STATEMENT_SQL_CONTENT_DIGEST',sourceSnapshotAuthority:'PG_MVCC_SNAPSHOT_NOT_SOURCE_REVISION'};
 const binding=JSON.stringify(['VYNDI_A01_REVISION_BINDING_V1',generationId,revision,data.sourceKind,data.sourceScope,data.sourceRevision,data.sourceScopeFingerprint,data.sourceMvccSnapshot,data.asOf]);
 data.databaseRevisionWitness={generationId,revision,authority:'TRANSACTIONAL_SOURCE_COUNTER_OBSERVED',bindingSha256:createHash('sha256').update(binding).digest('hex')};
 return data;
}
test('revision binding rejects tampering and false certification; preserves legacy observation',async()=>{
 const old=await data(),v=await withDatabaseWitness(old);
 assert.equal(await checkVyndiSourceReceipt(action,v),true);
 assert.equal(await checkVyndiSourceReceipt(action,old),true);
 for(const field of [{revision:'1'},{generationId:randomUUID()},{authority:'CDC_CERTIFIED'},{bindingSha256:'a'.repeat(64)},{independentSignatureVerified:true}])
  await assert.rejects(()=>checkVyndiSourceReceipt(action,{...v,databaseRevisionWitness:{...v.databaseRevisionWitness,...field}}),/VYNDI_SOURCE_RECEIPT_INVALID/);
 for(const candidate of [{...v,asOf:'2026-11-19T13:20:01.000Z'},{...v,sourceScopeFingerprint:'b'.repeat(64)},{...old,databaseRevisionWitness:v.databaseRevisionWitness},await withDatabaseWitness(old,randomUUID(),'01'),await withDatabaseWitness(old,randomUUID(),'9223372036854775808')])
  await assert.rejects(()=>checkVyndiSourceReceipt(action,candidate),/VYNDI_SOURCE_RECEIPT_INVALID/);
});
