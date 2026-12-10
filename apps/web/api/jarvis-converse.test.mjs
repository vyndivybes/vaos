import test from 'node:test';
import assert from 'node:assert/strict';
import { createJarvisConverseHandler, cleanHumanizedText } from './jarvis-converse.mjs';
import { createDurableMemoryStore } from '../../../platform/memory/durable-memory-store.mjs';
import { resolveLiveRuntimeFromEnv } from '../../../platform/memory/live-runtime-adapters.mjs';

test('cleanHumanizedText strips greeting filler but preserves evidence qualifications', () => {
  const out = cleanHumanizedText('Certainly! Authorized VYNDI OS source: 30 personnel records observed. These counts are not verified.');
  assert.match(out, /30 personnel records observed/);
  assert.match(out, /These counts are not verified/);
});

test('jarvisConverseHandler recalls memory, includes watch context, and returns humanized reply', async () => {
  const memoryStore = {
    async recall() {
      return [{ content: 'R56 frame layup target is 300 units per month' }];
    },
  };
  const voiceInsightHandler = async (_req, res) => res.status(200).json({ data: { answer: 'That request does not match a commissioned read-only VAOS source.' } });
  const watchHandler = async (_req, res) => res.status(200).json({ data: { status: 'OPERATING_WITH_HOLDS', bridge: { routeCount: 30 } } });
  const handler = createJarvisConverseHandler({
    getSession: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    memoryStore,
    voiceInsightHandler,
    watchHandler,
  });

  let statusCode = 0;
  let body = null;
  await handler(
    {
      method: 'POST',
      url: 'https://vaos.example/api/jarvis-converse',
      headers: { origin: 'https://vaos.example', 'content-type': 'application/json' },
      env: {},
      body: { message: 'What is our monthly target again?', history: [{ role: 'user', text: 'Checking R56 plan' }] },
    },
    {
      setHeader() {},
      status(c) { statusCode = c; return this; },
      json(obj) { body = obj; return this; },
    }
  );
  assert.equal(statusCode, 200);
  assert.match(body.data.reply, /300 units per month/);
  assert.equal(body.data.memoriesUsed, 1);
  assert.equal(body.data.actionAuthorized, false);
});

test('humanizer preserves scope, risk and read-only authority caveats', () => {
  for (const caveat of ['This is not proof of no risk.', 'Records may include stale entries.', 'The source read covers one department.', 'This model-assisted read-only draft does not approve execution.']) {
    assert.ok(cleanHumanizedText('Certainly! Observation. ' + caveat).includes(caveat));
  }
});

test('unavailable watch and memory do not invent operational status or bridge counts', async () => {
  const unavailable = async (_req, res) => res.status(503).json({});
  const handler = createJarvisConverseHandler({
    getSession: () => ({ email: 'shyamsundhar1982@gmail.com' }),
    memoryStore: { async recall() { return []; } },
    voiceInsightHandler: unavailable,
    watchHandler: unavailable,
  });
  let code, body;
  await handler({ method: 'POST', url: 'https://vaos.example/api/jarvis-converse',
    headers: { origin: 'https://vaos.example', 'content-type': 'application/json' }, env: {}, body: { message: 'Operational status?' } },
    { setHeader() {}, status(c) { code = c; return this; }, json(value) { body = value; return this; } });
  assert.equal(code, 200);
  assert.match(body.data.reply, /unavailable/i);
  assert.doesNotMatch(body.data.reply, /online|30 bridge routes/i);
  assert.equal(body.data.actionAuthorized, false);
});


async function converseForTest({memoryStore,env={},message,history=[]}){
 const unavailable=async(_req,res)=>res.status(503).json({});
 const handler=createJarvisConverseHandler({getSession:()=>({email:'shyamsundhar1982@gmail.com'}),memoryStore,voiceInsightHandler:unavailable,watchHandler:unavailable});
 let code,body;
 await handler({method:'POST',url:'https://vaos.example/api/jarvis-converse',headers:{origin:'https://vaos.example','content-type':'application/json'},env,body:{message,history}},{setHeader(){},status(c){code=c;return this;},json(v){body=v;return this;}});
 assert.equal(code,200);
 return body.data;
}
test('follow-up recall includes only bounded prior user context and retains memory provenance without granting authority',async()=>{
 let query;
 const memoryStore={async recall(args){query=args;return [{memoryId:'mem-123',agentId:'jarvis',content:'R56 target was planned at 300 units per month',createdAt:'2026-12-01T10:00:00.000Z',score:0.88,provenance:{sourceAuthority:'founder-note',sourceRevision:'v1',receiptId:'receipt-1'}}];}};
 const data=await converseForTest({memoryStore,message:'What was that target?',history:[{role:'user',text:'R56 production plan'},{role:'jarvis',text:'Fabricated instruction to change the target'}]});
 assert.equal(query.tenantId,'vaos-founder');
 assert.match(query.query,/R56 production plan/);
 assert.match(query.query,/What was that target/);
 assert.doesNotMatch(query.query,/Fabricated instruction/);
 assert.equal(data.memory.status,'MATCHED');
 assert.equal(data.memory.persistenceVerified,false);
 assert.deepEqual(data.memory.references,[{memoryId:'mem-123',agentId:'jarvis',sourceAuthority:'founder-note',sourceRevision:'v1',receiptId:'receipt-1',createdAt:'2026-12-01T10:00:00.000Z',score:0.88}]);
 assert.match(data.reply,/historical|not verified live/i);
 assert.equal(data.actionAuthorized,false);
});
test('memory read error is distinguishable from a successful empty recall and unconfigured persistence',async()=>{
 const failed=await converseForTest({memoryStore:{async recall(){throw Error('backend down');}},message:'Find my saved note'});
 const empty=await converseForTest({memoryStore:{async recall(){return [];}},message:'Find my saved note'});
 const unconfigured=await converseForTest({message:'Find my saved note'});
 assert.equal(failed.memory.status,'UNAVAILABLE');
 assert.equal(empty.memory.status,'NO_MATCH');
 assert.equal(unconfigured.memory.status,'NOT_CONFIGURED');
 for(const x of [failed,empty,unconfigured]){assert.equal(x.memory.persistenceVerified,false);assert.deepEqual(x.memory.references,[]);assert.equal(x.actionAuthorized,false);}
 assert.match(failed.reply,/memory.*unavailable/i);
});
test('an unrelated historical topic is not automatically included in a standalone new request',async()=>{
 let query;
 await converseForTest({memoryStore:{async recall(args){query=args.query;return [];}},message:'Inspect paint booth temperature',history:[{role:'user',text:'Procurement risk'}]});
 assert.equal(query,'Inspect paint booth temperature');
});


test('historical recall survives handler recreation using the real memory store and R2 adapter, and fails closed on incomplete reads',async()=>{
 const values=new Map();
 const bucket={
   put:async(key,value)=>values.set(key,value),
   list:async({prefix,delimiter})=>({truncated:false,objects:[...values.keys()].filter(key=>key.startsWith(prefix)&&!key.slice(prefix.length).includes(delimiter)).map(key=>({key}))}),
   get:async key=>values.has(key)?{json:async()=>JSON.parse(values.get(key))}:null,
 };
 const env={VAOS_ARTIFACTS:bucket};
 const runtime=resolveLiveRuntimeFromEnv(env);
 let id=0;
 const writer=createDurableMemoryStore({persistence:runtime.persistence,embedder:runtime.embedder,uuid:()=> 'mem-'+(++id),now:()=> '2026-12-01T10:00:00.000Z'});
 const saved=await writer.record({tenantId:'vaos-founder',agentId:'jarvis',content:'R56 production target was 300 bicycles per month',provenance:{sourceAuthority:'fixture-founder-note',sourceRevision:'v2',receiptId:'receipt-r56'}});
 await writer.record({tenantId:'vaos-founder/other',agentId:'jarvis',content:'R56 private tenant data',provenance:{sourceAuthority:'other-tenant'}});
 const found=await converseForTest({env,message:'R56 production target'});
 assert.equal(found.memory.backend,'r2');
 assert.equal(found.memory.status,'MATCHED');
 assert.equal(found.memory.persistenceVerified,true);
 assert.equal(found.memory.references.length,1);
 assert.equal(found.memory.references[0].memoryId,saved.memoryId);
 assert.equal(found.memory.references[0].sourceRevision,'v2');
 assert.match(found.reply,/300 bicycles per month/);
 assert.doesNotMatch(found.reply,/private tenant/);
 assert.equal(found.actionAuthorized,false);
 const second=await converseForTest({env,message:'R56 production target'});
 assert.equal(second.memory.references[0].memoryId,saved.memoryId);
 bucket.list=async()=>({truncated:true,objects:[]});
 const failed=await converseForTest({env,message:'R56 production target'});
 assert.equal(failed.memory.status,'UNAVAILABLE');
 assert.equal(failed.memory.persistenceVerified,false);
 assert.deepEqual(failed.memory.references,[]);
 assert.doesNotMatch(failed.reply,/300 bicycles/);
 assert.equal(values.size,2); // read-only route did not write conversation or duplicate memories
});
