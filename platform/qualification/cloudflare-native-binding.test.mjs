import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash, webcrypto} from 'node:crypto';
import {fingerprintNativeWorkersAiBinding} from './cloudflare-native-binding.mjs';

const accountRef='a'.repeat(32);
const workerName='vaos';
const version={id:'12345678-1234-4234-8234-123456789abc',tag:'b'.repeat(40)};
const base={accountRef,workerName,version,ai:{run(){throw Error('No inference allowed');}},subtle:webcrypto.subtle};

test('native fingerprint matches independent canonical tuple hash without inference',async()=>{
 const expected=createHash('sha256').update(JSON.stringify(['vaos.cloudflare.native-ai-binding.v1',accountRef,workerName,'AI',version.id,version.tag])).digest('hex');
 assert.equal(await fingerprintNativeWorkersAiBinding(base),expected);
});
test('account, worker, version and source revision changes each change fingerprint',async()=>{
 const hash=await fingerprintNativeWorkersAiBinding(base);
 for(const variant of [{accountRef:'c'.repeat(32)},{workerName:'other-worker'},{version:{...version,id:'12345678-1234-4234-8234-123456789abd'}},{version:{...version,tag:'d'.repeat(40)}}]){
  assert.notEqual(await fingerprintNativeWorkersAiBinding({...base,...variant}),hash);
 }
});
test('absent native binding or malformed deployment metadata fails closed',async()=>{
 for(const variant of [{ai:null},{ai:{}},{version:null},{version:{id:version.id}},{version:{...version,id:'not-uuid'}},{version:{...version,tag:'not-source-sha'}},{accountRef:'not-account'},{workerName:'not/worker'}]){
  await assert.rejects(fingerprintNativeWorkersAiBinding({...base,...variant}),/NATIVE_AI_BINDING_UNVERIFIED/);
 }
});
test('document-only native binding is eligible for fingerprint construction without invoking conversion',async()=>{
 const ai={toMarkdown(){throw Error('No conversion allowed');}};
 assert.equal(await fingerprintNativeWorkersAiBinding({...base,ai}),await fingerprintNativeWorkersAiBinding(base));
});

import {attestNativeWorkersAiVersion, loadNativeWorkersAiReceipt, nativeWorkersAiReceiptKey} from './cloudflare-native-binding.mjs';

const versionMetadataName='VAOS_AI_VERSION_METADATA';
const bucketName='vaos-qualification-artifacts';
const publicJwk={kty:'EC',crv:'P-256',x:'a'.repeat(43),y:'b'.repeat(43)};
const versionDetails={
 id:version.id,
 annotations:{'workers/tag':version.tag},
 resources:{bindings:[
  {name:'AI',type:'ai'},
  {name:versionMetadataName,type:'version_metadata'},
  {name:'VAOS_ARTIFACTS',type:'r2_bucket',bucket_name:bucketName},
  {name:'VAOS_AI_CLOUDFLARE_ACCOUNT_REF',type:'plain_text',text:accountRef},
  {name:'VAOS_AI_COST_AUTHORITY_PUBLIC_JWK',type:'plain_text',text:JSON.stringify(publicJwk)},
 ]}
};
const observed={accountRef,workerName,expectedVersion:version,expectedPublicJwk:publicJwk,versionDetails,subtle:webcrypto.subtle};

test('checker hashes exact version readback and rejects substitution of source or native bindings',async()=>{
 const result=await attestNativeWorkersAiVersion(observed);
 assert.equal(result.credentialSha256,await fingerprintNativeWorkersAiBinding(base));
 assert.equal(result.versionId,version.id);
 for(const modified of [
  {...versionDetails,id:'12345678-1234-4234-8234-123456789abd'},
  {...versionDetails,annotations:{}},
  {...versionDetails,annotations:{'workers/tag':'f'.repeat(40)}},
  {...versionDetails,resources:{bindings:versionDetails.resources.bindings.filter(b=>b.name!=='AI')}},
  {...versionDetails,resources:{bindings:versionDetails.resources.bindings.map(b=>b.name===versionMetadataName?{...b,type:'plain_text'}:b)}},
  {...versionDetails,resources:{bindings:versionDetails.resources.bindings.map(b=>b.name==='VAOS_ARTIFACTS'?{...b,bucket_name:'other-bucket'}:b)}},
  {...versionDetails,resources:{bindings:[...versionDetails.resources.bindings,{name:'AI',type:'ai'}]}},
  {...versionDetails,resources:{bindings:versionDetails.resources.bindings.map(b=>b.name==='VAOS_AI_CLOUDFLARE_ACCOUNT_REF'?{...b,text:'f'.repeat(32)}:b)}},
  {...versionDetails,resources:{bindings:versionDetails.resources.bindings.map(b=>b.name==='VAOS_AI_COST_AUTHORITY_PUBLIC_JWK'?{...b,text:JSON.stringify({...publicJwk,x:'c'.repeat(43)})}:b)}},
 ]) await assert.rejects(attestNativeWorkersAiVersion({...observed,versionDetails:modified}),/NATIVE_AI_BINDING_UNVERIFIED/);
});
test('receipt store reads only the exact deployment/provider object, never invokes inference',async()=>{
 const providerId='cloudflare-workers-ai';
 const raw={providerId,evidenceClass:'live',signature:'a'.repeat(128)};
 const payload=JSON.stringify(raw);
 const keys=[];
 const bucket={async get(key){keys.push(key);return {size:Buffer.byteLength(payload),async text(){return payload;}}}};
 assert.deepEqual(await loadNativeWorkersAiReceipt({bucket,version,providerId}),raw);
 assert.deepEqual(keys,[nativeWorkersAiReceiptKey(version,providerId)]);
 assert.equal(keys[0],'qualification/zero-cost/native/'+version.id+'/'+providerId+'.json');
});
test('receipt store rejects wrong provider, malformed metadata, oversize, synthetic or missing receipt',async()=>{
 const providerId='cloudflare-workers-ai';
 const good={providerId,evidenceClass:'live'};
 const bucketFor=raw=>({async get(){const payload=JSON.stringify(raw);return {size:Buffer.byteLength(payload),async text(){return payload;}}}});
 for(const b of [null,{async get(){return null;}},{async get(){throw Error('store offline');}},{async get(){return {size:32769,async text(){throw Error('must not read');}}}},bucketFor({...good,providerId:'cloudflare-aura'}),bucketFor({...good,evidenceClass:'synthetic'}),{async get(){return {size:2,async text(){return '!!';}}}}]){
  assert.equal(await loadNativeWorkersAiReceipt({bucket:b,version,providerId}),null);
 }
 assert.equal(await loadNativeWorkersAiReceipt({bucket:bucketFor(good),version,providerId:'../secret'}),null);
 assert.equal(await loadNativeWorkersAiReceipt({bucket:bucketFor(good),version:{...version,tag:null},providerId}),null);
});

test('checker accepts packed nonsecret authority pins within the existing feature bundle and rejects ambiguous or incomplete pins',async()=>{
 const flags={VAOS_AI_CLOUDFLARE_ACCOUNT_REF:accountRef,VAOS_AI_COST_AUTHORITY_PUBLIC_JWK:JSON.stringify(publicJwk),VAOS_AI_GEMINI_PROJECT_REF:'fixture-project',VAOS_FOUNDER_REASONING_CONTROL:'gemini-founder-v1'};
 const packed={name:'VAOS_FEATURE_FLAGS',type:'plain_text',text:JSON.stringify(flags)};
 const others=versionDetails.resources.bindings.filter(b=>!['VAOS_AI_CLOUDFLARE_ACCOUNT_REF','VAOS_AI_COST_AUTHORITY_PUBLIC_JWK'].includes(b.name));
 const check=bindings=>attestNativeWorkersAiVersion({...observed,versionDetails:{...versionDetails,resources:{bindings}}});
 assert.equal((await check([...others,packed])).credentialSha256,await fingerprintNativeWorkersAiBinding(base));
 for(const bad of [
  [...others,packed,packed],
  [...others,packed,{name:'VAOS_AI_CLOUDFLARE_ACCOUNT_REF',type:'plain_text',text:accountRef}],
  [...others,{...packed,type:'secret_text'}],
  [...others,{...packed,text:'{}'}],
  [...others,{...packed,text:'{'}],
  [...others,{...packed,text:JSON.stringify({...flags,VAOS_AI_GEMINI_PROJECT_REF:null})}],
  [...others,{...packed,text:JSON.stringify({...flags,VAOS_AI_CLOUDFLARE_ACCOUNT_REF:'f'.repeat(32)})}],
  [...others,{...packed,text:JSON.stringify({...flags,VAOS_AI_COST_AUTHORITY_PUBLIC_JWK:JSON.stringify({...publicJwk,x:'c'.repeat(43)})})}],
  [...others,{...packed,text:JSON.stringify({...flags,padding:'x'.repeat(4096)})}],
 ]) await assert.rejects(check(bad),/NATIVE_AI_BINDING_UNVERIFIED/);
});

import {loadGeminiWorkerReceipt} from './cloudflare-native-binding.mjs';
test('explicit signed-scope Gemini receipt can survive release changes, but legacy receipts cannot',async()=>{
 const scope='qualification:vaos:gemini:credential-authorization:v1';
 const record={providerId:'google-gemini',evidenceClass:'live',evidenceRefs:[scope]};
 const key='qualification/zero-cost/gemini/credential-authorization.json';
 const bucket={async get(k){if(k!==key)return null;const payload=JSON.stringify(record);return {size:Buffer.byteLength(payload),async text(){return payload;}}}};
 for(const v of [version,{...version,id:'12345678-1234-4234-8234-123456789abd'}]){
  assert.deepEqual(await loadGeminiWorkerReceipt({bucket,version:v}),record);
 }
 record.evidenceRefs=['qualification:vaos:worker-version:'+version.id+':'+version.tag];
 assert.equal(await loadGeminiWorkerReceipt({bucket,version}),null);
 assert.equal(await loadGeminiWorkerReceipt({bucket,version:{id:'bad'}}),null);
});
