import test from 'node:test';
import assert from 'node:assert/strict';
import {generateGeminiSpeech} from '../lib/gemini-reasoning.mjs';
import {createGeminiSpeech} from '../lib/gemini-spoken-reply.mjs';
import {createVoiceSpeechHandler} from './voice-speech.mjs';
import {invokeCloudflareHandler} from '../lib/cloudflare-adapter.mjs';
import {DEFAULT_API_HANDLERS} from '../cloudflare-worker.mjs';
const request=()=>({method:'POST',url:'https://vaos.example/api/voice-speech',headers:{origin:'https://vaos.example','content-type':'application/json'},body:{speechProcessingAccepted:true,text:'Fixture',language:'en-US'},env:{VAOS_VOICE_CONTROL:'founder-readonly-browser-v1'}});
test('Gemini voice endpoint requires authenticated founder, qualified voice, same origin and bounded JSON',async()=>{
 assert.equal(typeof DEFAULT_API_HANDLERS['/api/voice-speech'],'function');let calls=0;
 for(const {session,change,status} of [{session:null,status:401},{session:{email:'other'},status:403},{change:r=>r.env={},status:403},{change:r=>r.headers.origin='https://evil.example',status:403},{change:r=>delete r.body.speechProcessingAccepted,status:403},{change:r=>r.body.voiceId='attacker-voice',status:422},{change:r=>r.body.text='x'.repeat(601),status:422}]){
  const r=request();change?.(r);const h=createVoiceSpeechHandler({getSession:()=>session===undefined?{email:'shyamsundhar1982@gmail.com'}:session,synthesize:async()=>{calls++;}});assert.equal((await h(r)).status,status);
 }assert.equal(calls,0);
});
test('authenticated proxy preserves audio bytes and Gemini voice provenance, while status contains no key',async()=>{
 const bytes=new Uint8Array([82,73,70,70,0,0,0,0,87,65,86,69,...Array(60).fill(0)]);
 const handler=createVoiceSpeechHandler({getSession:()=>({email:'shyamsundhar1982@gmail.com'}),synthesize:async()=>bytes});
 const response=await invokeCloudflareHandler(handler,new Request('https://vaos.example/api/voice-speech',{method:'POST',headers:{Origin:'https://vaos.example','Content-Type':'application/json'},body:JSON.stringify(request().body)}),request().env);
 assert.equal(response.status,200);assert.equal(response.headers.get('X-VAOS-Voice-Provider'),'google-gemini');assert.equal(response.headers.get('X-VAOS-Voice-Profile'),'gemini-3.8-flash-lite-tts-puck');assert.equal(response.headers.get('Content-Type'),'audio/wav');assert.deepEqual(new Uint8Array(await response.arrayBuffer()),bytes);
 const r=request();r.method='GET';r.env.VAOS_GEMINI_FREE_TTS_API_KEY='fixture-secret';
 const status=await handler(r),text=await status.text();
 assert.ok(!text.includes('fixture-secret'));assert.equal(JSON.parse(text).data.ready,false);
});

test('Gemini transport returns unretained WAV speech and detects provider limits',async()=>{
 const bytes=Buffer.alloc(48);
 bytes.write('RIFF');
 bytes.write('WAVE',8);
 const fetcher=async(url,options)=>{
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/interactions');
  const input=JSON.parse(options.body);
  assert.equal(input.store,false);
  assert.equal(input.input[0].content[0].text,'Fixture');
  assert.equal(input.generation_config.speech_config[0].voice,'Puck');
  return Response.json({steps:[{type:'model_output',content:[{type:'audio',data:bytes.toString('base64')}]}]});
 };
 assert.deepEqual(await generateGeminiSpeech({apiKey:'fixture',text:'Fixture',fetcher}),bytes);
 await assert.rejects(generateGeminiSpeech({apiKey:'fixture',text:'Fixture',fetcher:async()=>new Response(null,{status:429})}),/VOICE_TTS_PROVIDER_LIMIT/);
});

test('hosted Gemini speech refuses inference without a signed admission record',async()=>{
 const env={VAOS_VOICE_CONTROL:'founder-readonly-browser-v1',VAOS_GEMINI_FREE_TTS_API_KEY:'fixture',
  VAOS_ARTIFACTS:{get:async()=>null,put:async()=>({etag:'reserved'})}};
 await assert.rejects(createGeminiSpeech({env,text:'Fixture'}),/VOICE_TTS_ADMISSION_REQUIRED/);
});
