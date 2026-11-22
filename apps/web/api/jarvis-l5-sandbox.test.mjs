import test from 'node:test';
import assert from 'node:assert/strict';
import {runJarvisL5Sandbox} from '../../../intelligence/jarvis-l5-sandbox.mjs';
import {createJarvisL5SandboxHandler} from './jarvis-l5-sandbox.mjs';
import {createSessionToken,SESSION_COOKIE} from '../lib/auth.mjs';
import {DEFAULT_API_HANDLERS,createCloudflareApp} from '../cloudflare-worker.mjs';

const FOUNDER='shyamsundhar1982@gmail.com';
const PATH='/api/jarvis-l5-sandbox';
const payload={operation:'SIMULATE_ALL',confirm:true};

function harness(runtimeEnv={VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_L5_SIMULATION_CONTROL:'founder-l5-simulation-v1'})}){
 const handler=createJarvisL5SandboxHandler();
 const app=createCloudflareApp({apiHandlers:{[PATH]:handler},assetFetcher:async()=>new Response('',{status:404}),runtimeEnv});
 const request=({who=FOUNDER,origin='https://vaos.example',body=payload,method='POST'}={})=>{
  const headers={'content-type':'application/json',origin};
  if(who)headers.cookie=SESSION_COOKIE+'='+createSessionToken(who);
  return new Request('https://vaos.example'+PATH,{method,headers,...(method==='POST'?{body:JSON.stringify(body)}:{})});
 };
 return {app,request};
}
test('L5 sandbox routes all fifteen prepared business actions in memory only',()=>{
 const run=runJarvisL5Sandbox();
 assert.equal(run.schemaVersion,'VAOS_JARVIS_L5_SANDBOX_V1');
 assert.equal(run.status,'SIMULATION_COMPLETE');
 assert.equal(run.mode,'ISOLATED_IN_MEMORY');
 assert.equal(run.authorityLevel,'L5_SIMULATED');
 assert.equal(run.simulatedMutations,15);
 assert.equal(run.productionMutations,0);
 assert.equal(run.externalCalls,0);
 assert.equal(run.inferenceCalls,0);
 assert.equal(run.persistedRecords,0);
 assert.equal(run.routeCount,30);
 assert.equal(new Set(run.actions.map(x=>x.actionType)).size,15);
 assert.ok(run.actions.every(x=>x.policyDecision==='PREPARE_ONLY'&&x.simulatedDecision==='SIMULATED_IN_MEMORY'&&x.productionExecutionEnabled===false));
 assert.equal(run.productionWriteAuthorized,false);
});
test('L5 sandbox is registered in the real Worker route map',()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS[PATH],'function');
});
test('founder sees simulated action receipts without production authorization',async()=>{
 const h=harness(),res=await h.app.fetch(h.request());
 assert.equal(res.status,200);
 assert.equal(res.headers.get('cache-control'),'no-store');
 const d=(await res.json()).data;
 assert.equal(d.actions.length,15);assert.equal(d.productionWriteAuthorized,false);
 assert.equal(d.actions.filter(x=>x.simulatedDecision==='SIMULATED_IN_MEMORY').length,15);
});
test('absent feature flag holds before simulation',async()=>{
 const h=harness({});
 assert.equal((await h.app.fetch(h.request())).status,409);
});
test('L5 sandbox rejects unauthenticated, unauthorized, cross-origin, malformed and actual-write requests',async()=>{
 const h=harness();
 for(const [request,code] of [
  [{who:null},401],
  [{who:'outsider@invalid.example'},401],
  [{origin:'https://evil.example'},403],
  [{method:'GET'},405],
  [{body:{operation:'SIMULATE_ALL',confirm:false}},422],
  [{body:{operation:'PRODUCTION_EXECUTE',confirm:true}},422],
  [{body:{...payload,productionWriteAuthorized:true}},422]
 ]){
  const r=await h.app.fetch(h.request(request));
  assert.equal(r.status,code,JSON.stringify(request));
 }
});
