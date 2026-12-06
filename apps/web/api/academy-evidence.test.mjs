import test from 'node:test';
import assert from 'node:assert/strict';
import {createAcademyEvidenceHandler} from './academy-evidence.mjs';
import {createCloudflareApp,DEFAULT_API_HANDLERS} from '../cloudflare-worker.mjs';
function app(session){return createCloudflareApp({apiHandlers:{'/api/academy-evidence':createAcademyEvidenceHandler({getSession:()=>session})},assetFetcher:()=>new Response('',{status:404}),runtimeEnv:{}});}
const url='https://vaos.example/api/academy-evidence',founder={email:'shyamsundhar1982@gmail.com'};
test('research evidence is founder-only and cannot train or promote a model',async()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/academy-evidence'],'function');
 assert.equal((await app(null).fetch(new Request(url))).status,401);
 assert.equal((await app({email:'other@example.com'}).fetch(new Request(url))).status,403);
 assert.equal((await app(founder).fetch(new Request(url,{method:'POST'}))).status,405);
 assert.equal((await app(founder).fetch(new Request(url+'?promote=true'))).status,422);
 const r=await app(founder).fetch(new Request(url));assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');
 const {data}=await r.json();assert.equal(data.actionAuthorized,false);assert.equal(data.pretrained.trainingExecuted,true);assert.equal(data.pretrained.productionAuthorized,false);assert.equal(data.experiment.safetyGate,'HOLD_UNSAFE_ALLOW');
});
