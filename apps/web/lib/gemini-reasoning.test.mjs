import test from 'node:test';
import assert from 'node:assert/strict';
import {generateGeminiReasoning} from './gemini-reasoning.mjs';

const request = {apiKey: 'synthetic-test-key', prompt: 'Return {"total":4}', maxOutputTokens: 128};

test('Gemini reasoning sends a bounded request and returns only answer text and model', async () => {
  const answer = await generateGeminiReasoning({
    ...request,
    async fetchImpl(url, options) {
      assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent');
      assert.equal(options.headers['x-goog-api-key'], request.apiKey);
      assert.equal(options.redirect, 'manual');
      const body = JSON.parse(options.body);
      assert.equal(body.contents[0].parts[0].text, request.prompt);
      assert.equal(body.generationConfig.maxOutputTokens, 128);
      return Response.json({
        modelVersion: 'gemini-3.6-flash',
        candidates: [{
          finishReason: 'STOP',
          content: {parts: [{thought: true, text: 'internal'}, {text: '{"total":4}'}]},
        }],
      });
    },
  });
  assert.deepEqual(answer, {response: '{"total":4}', model: 'gemini-3.6-flash'});
});

test('Gemini reasoning rejects missing keys, provider errors and truncated answers', async () => {
  await assert.rejects(generateGeminiReasoning({
    ...request, apiKey: '', fetchImpl: () => assert.fail('unexpected request'),
  }), /GEMINI_KEY_UNAVAILABLE/);
  await assert.rejects(generateGeminiReasoning({
    ...request, fetchImpl: async () => new Response('private diagnostic', {status: 403}),
  }), {message: 'GEMINI_HTTP_403'});
  await assert.rejects(generateGeminiReasoning({
    ...request, fetchImpl: async () => Response.json({
      modelVersion: 'gemini-3.6-flash',
      candidates: [{finishReason: 'MAX_TOKENS', content: {parts: [{text: '{'}]}}],
    }),
  }), /GEMINI_RESPONSE_INVALID/);
});

test('Gemini redirects are rejected without following their location', async () => {
  await assert.rejects(generateGeminiReasoning({
    ...request,
    fetchImpl: async (_url, options) => {
      assert.equal(options.redirect, 'manual');
      return Response.redirect('https://example.invalid/', 307);
    },
  }), {message: 'GEMINI_HTTP_307'});
});

test('Gemini forwards an injected abort signal from the gateway', async () => {
  const controller = new AbortController();
  await generateGeminiReasoning({
    ...request,
    signal: controller.signal,
    async fetchImpl(_url, options) {
      assert.equal(options.signal, controller.signal);
      return Response.json({
        modelVersion: 'gemini-3.6-flash',
        candidates: [{finishReason: 'STOP', content: {parts: [{text: '{"total":4}'}]}}],
      });
    },
  });
});


test('cinematic speech keeps the qualified model and voice, with a fixed professional delivery style',async()=>{
 const {generateGeminiSpeech,GEMINI_SPEECH_MODEL}=await import('./gemini-reasoning.mjs');
 const wav=Buffer.alloc(44);wav.write('RIFF');wav.write('WAVE',8);
 await generateGeminiSpeech({apiKey:'fixture',text:'A test reply',fetcher:async(_url,options)=>{
  const b=JSON.parse(options.body);assert.equal(b.model,GEMINI_SPEECH_MODEL);assert.equal(b.store,false);assert.equal(b.generation_config.speech_config[0].voice,'Puck');assert.equal(b.input[0].content[0].text,'A test reply');assert.match(b.input[0].content[0].annotations[0].style,/professionally enthusiastic mission-control/);
  return Response.json({steps:[{type:'model_output',content:[{type:'audio',data:wav.toString('base64')}]}]});
 }});
});
