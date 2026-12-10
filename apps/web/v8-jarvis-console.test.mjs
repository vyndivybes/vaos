import test from 'node:test';
import assert from 'node:assert/strict';
import { askJarvis, verifyDurableMemoryRoundtrip, pickJarvisVoice, shapeJarvisReply, normalizeRecognizedTranscript, toSpeakableText } from './v8-jarvis-console.mjs';

test('askJarvis handles greeting in character and recovers from 409 thread conflict', async () => {
  const greet = await askJarvis({ instruction: 'Hi Jarvis' });
  assert.equal(greet.ok, true);
  assert.match(greet.reply, /Shyam|service/i);

  const calls = [];
  const fetcher = async (url, opts) => {
    calls.push({ url, body: opts?.body ? JSON.parse(opts.body) : null });
    if (url.startsWith('/api/voice-insight')) return new Response('', { status: 404 });
    if (url === '/api/founder-conversation' && calls.filter(c => c.url === '/api/founder-conversation').length === 1) {
      return new Response(JSON.stringify({ error: { code: 'PREVIOUS_REPLY_PENDING', message: 'reconcile' } }), { status: 409 });
    }
    if (url === '/api/founder-conversation') {
      return new Response(JSON.stringify({ data: { outcome: 'LINKED' } }), { status: 201 });
    }
    return new Response(JSON.stringify({
      data: { reply: { content: 'Mission X has recorded status READY. This model-assisted read-only draft does not approve execution or change mission status.', model: 'gemini-3.6-flash' } },
    }), { status: 200 });
  };

  const out = await askJarvis({ instruction: 'Inspect mission readiness', threadId: '11111111-1111-4111-8111-111111111111', fetcher });
  assert.equal(out.ok, true);
  assert.notEqual(out.threadId, '11111111-1111-4111-8111-111111111111');
  assert.equal(out.reply, 'Mission X has recorded status READY. This model-assisted read-only draft does not approve execution or change mission status.');
});

test('verifyDurableMemoryRoundtrip includes provenance.sourceAuthority and reads back', async () => {
  let seenPost = null;
  const fetcher = async (url, opts) => {
    if (opts?.method === 'POST') {
      seenPost = JSON.parse(opts.body);
      return new Response(JSON.stringify({ data: { stored: true, memoryId: 'mem-1' } }), { status: 201 });
    }
    return new Response(JSON.stringify({ data: { hits: [{ memoryId: 'mem-1' }], runtime: { supabasePersistenceEnabled: true, durablePersistenceActive: true } } }), { status: 200 });
  };
  const out = await verifyDurableMemoryRoundtrip({ fetcher, note: 'D01 check' });
  assert.equal(out.ok, true);
  assert.equal(seenPost.provenance.sourceAuthority, 'founder-v8-console');
  assert.equal(out.hitsCount, 1);
});

test('pickJarvisVoice prefers natural UK male voices and shapeJarvisReply preserves authority caveats', () => {
  const voices = [
    { name: 'Microsoft Zira', lang: 'en-US' },
    { name: 'Google UK English Male', lang: 'en-GB' },
  ];
  assert.equal(pickJarvisVoice(voices)?.name, 'Google UK English Male');
  assert.equal(shapeJarvisReply('Status green. This model-assisted read-only draft does not approve execution or change mission status.'), 'Status green. This model-assisted read-only draft does not approve execution or change mission status.');
});

test('normalizeRecognizedTranscript catches fuzzy production status alternatives', () => {
  assert.equal(normalizeRecognizedTranscript(['products and status', 'production status']), 'production status');
  assert.equal(normalizeRecognizedTranscript(['protection status']), 'production status');
  assert.equal(normalizeRecognizedTranscript(['hey jarvis']), 'Hi Jarvis');
});

test('toSpeakableText preserves synthetic evidence qualification in speech', () => {
  const full = 'Authorized VYNDI OS source: 30 personnel records observed. Records may include synthetic entries. These are bounded observations.';
  assert.match(toSpeakableText(full), /Records may include synthetic entries/);
  assert.match(toSpeakableText(full), /These are bounded observations/);
});

test('conversational route sends bounded recent context and denies unauthorized requests without fallback', async () => {
 const history=Array.from({length:12},(_,i)=>({role:'user',text:'turn '+i}));let calls=0;
 const answer=await askJarvis({instruction:'Explain the previous result',history,fetcher:async(url,opts)=>{calls++;assert.equal(url,'/api/jarvis-converse');assert.deepEqual(JSON.parse(opts.body).history,history.slice(-8));return Response.json({data:{reply:'Source unverified.',model:'grounded-fallback'}});}});
 assert.equal(answer.reply,'Source unverified.');assert.equal(calls,1);
 const denied=await askJarvis({instruction:'Explain previous result',fetcher:async()=>{calls++;return new Response('',{status:403});}});
 assert.equal(denied.ok,false);assert.equal(calls,2);
});
test('memory roundtrip rejects unrelated hits and non-durable storage',async()=>{
 for(const [id,durable] of [['unrelated',true],['mem-1',false]]){
  const out=await verifyDurableMemoryRoundtrip({note:'test',fetcher:async(_url,opts)=>opts?.method==='POST'?Response.json({data:{stored:true,memoryId:'mem-1'}},{status:201}):Response.json({data:{hits:[{memoryId:id}],runtime:{durablePersistenceActive:durable}}})});
  assert.equal(out.ok,false);
 }
});


test('conversation checkpoint client requires consent and validates save plus independent readback',async()=>{
 const {manageConversationCheckpoint}=await import('./v8-jarvis-console.mjs');
 const threadId='11111111-1111-4111-8111-111111111111',history=[{role:'user',text:'What was the target?'},{role:'jarvis',text:'Historical target, not live evidence.'}];
 const base={scope:'ENCRYPTED_FOUNDER_CONVERSATION_V1',sourceAuthority:'HISTORICAL_CONVERSATION_UNVERIFIED',actionAuthorized:false,modelInvoked:false,threadId,history,version:'e1'};
 let calls=[];
 const fetcher=async(url,opts)=>{assert.equal(url,'/api/jarvis-project-memory');assert.equal(opts.credentials,'same-origin');const body=JSON.parse(opts.body);calls.push(body);return {ok:true,json:async()=>({data:{...base,readOnly:body.operation==='CONVERSATION_LOAD'}})};};
 const denied=await manageConversationCheckpoint({operation:'CONVERSATION_SAVE',threadId,history,fetcher});
 assert.equal(denied.ok,false);assert.equal(calls.length,0);
 const saved=await manageConversationCheckpoint({operation:'CONVERSATION_SAVE',threadId,history,confirm:true,fetcher});
 assert.equal(saved.ok,true);assert.deepEqual(calls,[{operation:'CONVERSATION_SAVE',confirm:true,version:null,threadId,history},{operation:'CONVERSATION_LOAD'}]);
 const mismatch=await manageConversationCheckpoint({operation:'CONVERSATION_SAVE',threadId,history,confirm:true,fetcher:async(_url,opts)=>{const op=JSON.parse(opts.body).operation;return {ok:true,json:async()=>({data:{...base,version:op==='CONVERSATION_LOAD'?'other':'e1',readOnly:op==='CONVERSATION_LOAD'}})};}});
 assert.equal(mismatch.ok,false);assert.equal(mismatch.reason,'READBACK_UNVERIFIED');
 const unsafe=await manageConversationCheckpoint({operation:'CONVERSATION_LOAD',fetcher:async()=>({ok:true,json:async()=>({data:{...base,readOnly:true,actionAuthorized:true}})})});
 assert.equal(unsafe.ok,false);
 const cleared=await manageConversationCheckpoint({operation:'CONVERSATION_CLEAR',version:'e1',confirm:true,fetcher:async(_url,opts)=>{const op=JSON.parse(opts.body).operation;return {ok:true,json:async()=>({data:{...base,threadId:null,history:[],version:'e2',readOnly:op==='CONVERSATION_LOAD'}})};}});
 assert.equal(cleared.ok,true);assert.deepEqual(cleared.history,[]);
});


test('neural voice requires explicit session consent, rechecks admission and never truncates authority caveats',async()=>{
 const {requestNeuralSpeech}=await import('./v8-jarvis-console.mjs');
 const calls=[];
 const fetcher=async(url,opts)=>{calls.push({url,opts});return opts.method==='GET'?Response.json({data:{ready:true,provider:'google-gemini',profile:'gemini-3.8-flash-lite-tts-puck'}}):new Response(new Uint8Array(44),{headers:{'content-type':'audio/wav','x-vaos-voice-provider':'google-gemini','x-vaos-voice-profile':'gemini-3.8-flash-lite-tts-puck'}});};
 const denied=await requestNeuralSpeech({text:'Historical note, not verified live.',accepted:false,fetcher});
 assert.equal(denied.ok,false);assert.equal(calls.length,0);
 const long=await requestNeuralSpeech({text:'a'.repeat(601)+' Not verified live.',accepted:true,fetcher});
 assert.equal(long.ok,false);assert.equal(calls.length,0);
 const out=await requestNeuralSpeech({text:'Historical note, not verified live.',accepted:true,language:'en-IN',fetcher});
 assert.equal(out.ok,true);assert.equal(calls.length,2);assert.equal(calls[0].opts.method,'GET');
 assert.equal(JSON.parse(calls[1].opts.body).text,'Historical note, not verified live.');
 const again=await requestNeuralSpeech({text:'New observation.',accepted:true,fetcher});
 assert.equal(again.ok,true);assert.equal(calls.filter(c=>c.opts.method==='GET').length,2);
 const unavailable=await requestNeuralSpeech({text:'New observation.',accepted:true,fetcher:async(_url,opts)=>{assert.equal(opts.method,'GET');return Response.json({data:{ready:false}});}});
 assert.equal(unavailable.ok,false);
 const wrong=await requestNeuralSpeech({text:'New observation.',accepted:true,fetcher:async(_url,opts)=>opts.method==='GET'?Response.json({data:{ready:true,provider:'google-gemini',profile:'gemini-3.8-flash-lite-tts-puck'}}):new Response('not audio',{headers:{'content-type':'text/html'}})});
 assert.equal(wrong.ok,false);
});
