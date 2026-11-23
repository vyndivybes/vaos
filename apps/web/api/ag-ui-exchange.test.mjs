import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionToken,SESSION_COOKIE} from '../lib/auth.mjs';
import {createAgUiArchiveHandler} from './ag-ui-exchange.mjs';
import {createCloudflareApp,DEFAULT_API_HANDLERS} from '../cloudflare-worker.mjs';

const origin='https://vaos.example';
const url=origin+'/api/ag-ui/agent-exchange';
const founder=SESSION_COOKIE+'='+createSessionToken('shyamsundhar1982@gmail.com');
const other=SESSION_COOKIE+'='+createSessionToken('kaaviyam1519@gmail.com');
const input={threadId:'thread-123',runId:'run-123',messages:[],tools:[],context:[],state:{},forwardedProps:{period:'daily'}};
const report={schemaVersion:'VAOS_AGENT_EXCHANGE_V1',period:{kind:'daily'},
  readOnly:true,productionWriteAuthorized:false,
  summary:{observedAgents:3,heldAgents:13},agents:[],
  jarvis:{semanticMemoryUpdated:false}};
function app(env){
 return createCloudflareApp({apiHandlers:{'/api/ag-ui/agent-exchange':createAgUiArchiveHandler()},
   assetFetcher:()=>new Response('missing',{status:404}),runtimeEnv:env});
}
function bucket(value){
 return {async get(){return value===undefined?null:{text:async()=>JSON.stringify(value)}}};
}
function send(worker,{body=input,cookie=founder,requestOrigin=origin,method='POST',headers={}}={}){
 return worker.fetch(new Request(url,{method,headers:{cookie,origin:requestOrigin,
   'content-type':'application/json',accept:'text/event-stream',...headers},
   ...(method==='POST'?{body:JSON.stringify(body)}:{})}));
}
test('AG-UI is a separately gated founder-only route',async()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/ag-ui/agent-exchange'],'function');
 const worker=app({VAOS_AG_UI_ARCHIVE_CONTROL:'founder-archive-replay-v1',VAOS_ARTIFACTS:bucket(report)});
 assert.equal((await send(worker,{cookie:''})).status,401);
 assert.equal((await send(worker,{cookie:other})).status,403);
 assert.equal((await send(worker,{requestOrigin:'https://evil.example'})).status,403);
 assert.equal((await send(worker,{method:'GET'})).status,405);
 assert.equal((await send(app({VAOS_ARTIFACTS:bucket(report)}))).status,409);
});
test('AG-UI rejects forwarded tools, prompts, unsafe state and invalid periods',async()=>{
 const worker=app({VAOS_AG_UI_ARCHIVE_CONTROL:'founder-archive-replay-v1',VAOS_ARTIFACTS:bucket(report)});
 for(const changed of [
   {...input,messages:[{role:'user',content:'place order'}]},
   {...input,tools:[{name:'purchase'}]},
   {...input,state:{purchaseApproved:true}},
   {...input,forwardedProps:{period:'all'}},
   {...input,forwardedProps:{period:'daily',secret:'x'}}
 ])assert.equal((await send(worker,{body:changed})).status,422);
});
test('AG-UI returns bounded SSE archive evidence, not operational data',async()=>{
 const worker=app({VAOS_AG_UI_ARCHIVE_CONTROL:'founder-archive-replay-v1',VAOS_ARTIFACTS:bucket(report)});
 const response=await send(worker);
 assert.equal(response.status,200);
 assert.match(response.headers.get('content-type'),/^text\/event-stream/);
 assert.equal(response.headers.get('cache-control'),'no-store');
 const events=(await response.text()).trim().split(/\n\n/).map(line=>JSON.parse(line.slice(6)));
 assert.deepEqual(events.map(e=>e.type),['RUN_STARTED','TEXT_MESSAGE_START','TEXT_MESSAGE_CONTENT','TEXT_MESSAGE_END','RUN_FINISHED']);
 assert.match(events[2].delta,/13 agent slots on HOLD/);
 assert.equal(events.some(e=>e.type.startsWith('TOOL_')),false);
});
test('AG-UI fails closed when archive is missing or corrupted',async()=>{
 const env={VAOS_AG_UI_ARCHIVE_CONTROL:'founder-archive-replay-v1'};
 assert.equal((await send(app({...env,VAOS_ARTIFACTS:bucket(undefined)}))).status,404);
 assert.equal((await send(app({...env,VAOS_ARTIFACTS:bucket({...report,readOnly:false})}))).status,503);
 assert.equal((await send(app(env))).status,503);
});
