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
