import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionToken,SESSION_COOKIE} from '../lib/auth.mjs';
import {createFounderChatHandler} from './founder-chat.mjs';
import {DEFAULT_API_HANDLERS} from '../cloudflare-worker.mjs';
import {FOUNDER_AI_MODEL} from '../lib/founder-ai-draft.mjs';
import {syntheticAiGovernance} from '../../../platform/testing/ai-governance-fixture.mjs';
const messageId='e71daead-e709-4298-9f9d-04bf2cbf3236';
const body={operation:'GENERATE_READONLY_DRAFT',agentId:'project',messageId,missionId:'MISSION-0001'};
const original={messageId,recipientAgentId:'project',kind:'REPORT_REQUEST',status:'RECORDED_NOT_ROUTED',instruction:'Provide a status summary for MISSION-0001'};
const snapshot={mission:{id:'MISSION-0001',status:'ACTIVE'},workPackages:[],handoffs:[]};
const goodReply={messageId,agentId:'project',missionId:'MISSION-0001',status:'AI_DRAFT_UNVERIFIED',
 model:FOUNDER_AI_MODEL,content:'A bounded, unverified draft summary based on the mission snapshot.',
 evidenceRefs:[]};
function req(opts={}){const email=opts.email===undefined?'shyamsundhar1982@gmail.com':opts.email;
return {method:opts.method||'POST',url:'https://vaos.example/api/founder-chat',
 headers:{cookie:email?SESSION_COOKIE+'='+createSessionToken(email):'',
 origin:opts.origin===undefined?'https://vaos.example':opts.origin,
 'content-type':opts.contentType||'application/json'},body:opts.body??body,
 env:{...syntheticAiGovernance(),
 AI:{run:async()=>({response:'A successful draft based only on safe evidence.'})},
 VAOS_FOUNDER_INBOX_CONTROL:opts.inbox===false?'off':'record-only-v1',
 VAOS_FOUNDER_AGENT_REPORT_CONTROL:opts.report===false?'off':'preview-only-v1',
 VAOS_FOUNDER_CHAT_CONTROL:opts.chat===false?'off':'qualified-readonly-v1'}};}
function response(){const o={status:200,headers:{},body:null};const res={
 setHeader(k,v){o.headers[k]=v;return res},status(n){o.status=n;return res},
 json(x){o.body=x;return res}};return {o,res};}
function fixture({messages=[original],stored=null,write=true,model=true,claim='CLAIMED'}={}){
 const calls=[];
 const handler=createFounderChatHandler({
 getInbox:()=>({async list(x){calls.push(['inbox',x]);return {messages}}}),
 getReplies:()=>({async get(x){calls.push(['get',x]);return {reply:stored}},
 async claim(x){calls.push(['claim',x]);return {outcome:claim}},
 async append(x){calls.push(['append',x]);return write?{outcome:'RECORDED',reply:goodReply}:{outcome:'RATE_LIMITED'}}}),
 getMission:()=>({async snapshot(x){calls.push(['mission',x]);return snapshot}}),
 runAi:async()=>{calls.push(['model']);if(!model)throw Error('model failed');
 return {content:'A successful draft based only on safe evidence.',status:'AI_DRAFT_UNVERIFIED',
 model:FOUNDER_AI_MODEL,actionAuthorized:false};}
 });return {calls,handler};
}
test('Stage 4 endpoint wired to Cloudflare without business execution',()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/founder-chat'],'function');
});
test('founder gate, disabled state, same-origin and POST requirements fail closed',async()=>{
 const f=fixture();
 for(const [opts,status] of [[{email:null},401],[{email:'kaaviyam1519@gmail.com'},403],
  [{chat:false},409],[{inbox:false},409],[{report:false},409],
  [{origin:'https://malicious.example'},403],[{origin:null},403],
  [{method:'GET'},405],[{contentType:'text/plain'},415]]){
  const out=response();await f.handler(req(opts),out.res);assert.equal(out.o.status,status);
 }
 assert.equal(f.calls.length,0);
});
test('untrusted input cannot grant authority or send arbitrary agents',async()=>{
 const f=fixture();
 for(const candidate of [{...body,agentId:'finance'},{...body,operation:'DISPATCH'},
  {...body,actorEmail:'anything'},{...body,messageId:'not-uuid'},
  {...body,missionId:'../../secrets'}]){
  const out=response();await f.handler(req({body:candidate}),out.res);assert.equal(out.o.status,422);
 }
 assert.equal(f.calls.length,0);
});
test('unrecorded requests or different message kinds never invoke a model',async()=>{
 for(const messages of [[],[{...original,kind:'INSTRUCTION'}],
 [{...original,recipientAgentId:'finance'}],[{...original,status:'DRAFT_NOT_SENT'}]]){
  const f=fixture({messages}),out=response();
  await f.handler(req(),out.res);assert.equal(out.o.status,409);
  assert.equal(f.calls.filter(x=>x[0]==='model').length,0);
 }
});
test('existing persisted reply is read back without another model call',async()=>{
 const f=fixture({stored:goodReply}),out=response();await f.handler(req(),out.res);
 assert.equal(out.o.status,200);assert.equal(out.o.body.data.outcome,'REPLAY');
 assert.equal(out.o.body.data.modelInvoked,false);
 assert.equal(f.calls.filter(x=>x[0]==='model').length,0);
});
test('existing draft for another mission must not leak across mission ID',async()=>{
 const f=fixture({stored:{...goodReply,missionId:'MISSION-0002'}}),out=response();
 await f.handler(req(),out.res);assert.equal(out.o.status,409);
 assert.equal(f.calls.filter(x=>x[0]==='model').length,0);
});
test('new draft requires evidence lookup, bounded model and durable append',async()=>{
 const f=fixture(),out=response();await f.handler(req(),out.res);
 assert.equal(out.o.status,201);
 assert.equal(out.o.body.data.reply.status,'AI_DRAFT_UNVERIFIED');
 assert.equal(out.o.body.data.actionAuthorized,false);
 assert.deepEqual(f.calls.map(x=>x[0]),['inbox','get','mission','claim','model','append']);
 assert.match(f.calls.find(x=>x[0]==='append')[1].sourceHash,/^[a-f0-9]{64}$/);
 assert.equal(f.calls.find(x=>x[0]==='append')[1].model,FOUNDER_AI_MODEL);
 assert.equal(f.calls.find(x=>x[0]==='append')[1].provider,'cloudflare-workers-ai');
});
test('provider and persistence failure fail closed without model pass claims',async()=>{
 for(const opts of [{model:false},{write:false}]){
  const f=fixture(opts),out=response();await f.handler(req(),out.res);
  assert.equal(out.o.status,503);assert.doesNotMatch(JSON.stringify(out.o.body),/A successful draft/);
 }
});

test('billable inference is blocked by an existing claim and rate cap',async()=>{
 for(const outcome of ['ALREADY_CLAIMED','RATE_LIMITED']){
  const f=fixture({claim:outcome}),out=response();await f.handler(req(),out.res);
  assert.equal(out.o.status,outcome==='RATE_LIMITED'?429:409);
  assert.equal(f.calls.filter(x=>x[0]==='model').length,0);
  assert.deepEqual(f.calls.map(x=>x[0]),outcome==='ALREADY_CLAIMED' ? ['inbox','get','mission','claim','get'] : ['inbox','get','mission','claim']);
 }
});
test('founder report cannot be repointed at an unrelated mission',async()=>{
 const f=fixture({messages:[{...original,instruction:'Report status for ANOTHER-MISSION'}]});
 const out=response();await f.handler(req(),out.res);assert.equal(out.o.status,409);
 assert.equal(f.calls.length,1);
});

test('synthetic Gemini probe invokes only fixed test data and requires the correct answer', async () => {
 const calls=[];
 const handler=createFounderChatHandler({
  getInbox:()=>assert.fail('synthetic probe accessed founder data'),
  runGemini:async input=>{
   calls.push(input);
   return {model:'gemini-3.6-flash',response:JSON.stringify({acceptedJobs:calls.length===1?11:12})};
  },
 });
 const input=req({body:{operation:'QUALIFY_GEMINI_SYNTHETIC'}});
 input.env.GEMINI_API_KEY='synthetic-key';
 input.env.VAOS_FEATURE_FLAGS=JSON.stringify({VAOS_FOUNDER_REASONING_CONTROL:'gemini-founder-v1'});
 const accepted=response();
 await handler(input,accepted.res);
 assert.equal(accepted.o.status,200);
 assert.deepEqual(accepted.o.body.data,{provider:'google-gemini',model:'gemini-3.6-flash',
  status:'PASS',synthetic:true,actionAuthorized:false});
 assert.match(calls[0].prompt,/synthetic jobs/);
 const rejected=response();
 await handler(input,rejected.res);
 assert.equal(rejected.o.status,503);
 const overridden=response();
 await handler({...input,body:{...input.body,prompt:'send this'}},overridden.res);
 assert.equal(overridden.o.status,422);
 assert.equal(calls.length,2);
});

test('opted-in founder reasoning persists the Gemini model and replays without inference', async () => {
 let saved;
 let calls=0;
 const handler=createFounderChatHandler({
  getInbox:()=>({list:async()=>({messages:[original]})}),
  getMission:()=>({snapshot:async()=>snapshot}),
  getReplies:()=>({
   get:async()=>({reply:saved}),
   claim:async()=>({outcome:'CLAIMED'}),
   append:async draft=>{
    assert.equal(draft.provider,'google-gemini');
    assert.equal(draft.model,'gemini-3.6-flash-001');
    saved={...goodReply,...draft};
    return {outcome:'RECORDED',reply:saved};
   },
  }),
  runGemini:async ({apiKey,prompt})=>{
   calls++;
   assert.equal(apiKey,'synthetic-key');
   const facts=JSON.parse(prompt.split('FACTS_JSON:\n')[1].split('\nUNTRUSTED_FOUNDER_REQUEST:')[0]);
   return {model:'gemini-3.6-flash-001',response:JSON.stringify(facts)};
  },
 });
 const input=req();
 input.env.GEMINI_API_KEY='synthetic-key';
 input.env.VAOS_FEATURE_FLAGS=JSON.stringify({VAOS_FOUNDER_REASONING_CONTROL:'gemini-founder-v1'});
 const generated=response();
 await handler(input,generated.res);
 assert.equal(generated.o.status,201);
 assert.equal(generated.o.body.data.reply.model,'gemini-3.6-flash-001');
 assert.equal(generated.o.body.data.actionAuthorized,false);
 const replay=response();
 await handler(req(),replay.res);
 assert.equal(replay.o.status,200);
 assert.equal(replay.o.body.data.reply.provider,'google-gemini');
 assert.equal(replay.o.body.data.modelInvoked,false);
 assert.equal(calls,1);
});

test('FR03 founder-only admission diagnostic never invokes a model or accepts an arbitrary prompt',async()=>{
 const handler=createFounderChatHandler({runGemini:async()=>assert.fail('diagnostic dispatched'),getInbox:()=>assert.fail('diagnostic accessed inbox')});
 const missing=req({body:{operation:'CHECK_GEMINI_ADMISSION'}});
 delete missing.env.GEMINI_API_KEY;
 const result=response();await handler(missing,result.res);
 assert.equal(result.o.status,200);
 assert.equal(result.o.body.data.reason,'GEMINI_KEY_UNAVAILABLE');
 assert.equal(result.o.body.data.inferenceDispatched,false);
 assert.equal(result.o.body.data.actionAuthorized,false);
 for(const [opts,status] of [[{email:null},401],[{email:'other@example.com'},401],[{email:'kaaviyam1519@gmail.com'},403],[{origin:'https://other.example'},403]]){
  const out=response();await handler(req({...opts,body:{operation:'CHECK_GEMINI_ADMISSION'}}),out.res);assert.equal(out.o.status,status);
 }
 const extra=response();await handler(req({body:{operation:'CHECK_GEMINI_ADMISSION',prompt:'unexpected'}}),extra.res);assert.equal(extra.o.status,422);
});

test('FR03 rejected synthetic canary reports gateway admission instead of an invalid answer',async()=>{
 const handler=createFounderChatHandler({runGemini:async()=>assert.fail('denied call dispatched')});
 const input=req({body:{operation:'QUALIFY_GEMINI_SYNTHETIC'}});
 input.env.GEMINI_API_KEY='synthetic-key';
 input.env.VAOS_FEATURE_FLAGS=JSON.stringify({VAOS_FOUNDER_REASONING_CONTROL:'off'});
 const out=response();await handler(input,out.res);
 assert.equal(out.o.status,503);
 assert.equal(out.o.body.error.code,'PROVIDER_UNAUTHORIZED');
});


test('configured Gemini with no eligible hosted evidence returns a source preview before claiming',async()=>{
 const f=fixture(),input=req();
 input.env={...input.env,...syntheticAiGovernance({providerIds:[]}),VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_FOUNDER_REASONING_CONTROL:'gemini-founder-v1'})};
 delete input.env.GEMINI_API_KEY;
 const out=response();await f.handler(input,out.res);
 assert.equal(out.o.status,200);assert.equal(out.o.body.data.outcome,'EVIDENCE_ONLY');
 assert.equal(out.o.body.data.preview.status,'READ_ONLY_PREVIEW_NOT_AGENT_REPLY');
 assert.equal(out.o.body.data.modelInvoked,false);assert.equal(out.o.body.data.inferenceClaimed,false);
 assert.equal(out.o.body.data.actionAuthorized,false);assert.equal(out.o.body.data.reply,undefined);
 assert.deepEqual(f.calls.map(x=>x[0]),['inbox','get','mission']);
});
test('configured Gemini selects separately qualified Workers AI before a single claim',async()=>{
 const f=fixture(),input=req();
 input.env={...input.env,...syntheticAiGovernance({providerIds:['cloudflare-workers-ai']}),VAOS_FEATURE_FLAGS:JSON.stringify({VAOS_FOUNDER_REASONING_CONTROL:'gemini-founder-v1'})};
 delete input.env.GEMINI_API_KEY;
 const out=response();await f.handler(input,out.res);
 assert.equal(out.o.status,201);assert.equal(out.o.body.data.reasoningMode,'QUALIFIED_ALTERNATIVE');
 assert.equal(f.calls.find(x=>x[0]==='append')[1].provider,'cloudflare-workers-ai');
 assert.deepEqual(f.calls.map(x=>x[0]),['inbox','get','mission','claim','model','append']);
});
