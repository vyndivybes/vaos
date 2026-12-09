import {reserveSpeechCharacters} from '../../../integrations/workers-aura/text-to-speech.mjs';

import {createGovernedInference,GEMINI_PROVIDER,inspectGeminiAdmission} from './ai-model-gateway.mjs';
import {GEMINI_SPEECH_MODEL} from './gemini-reasoning.mjs';

export const VOICE_PROFILE = 'gemini-3.8-flash-lite-tts-puck';

export async function speechConfiguration(env) {
  const bucket = env?.VAOS_ARTIFACTS;
  const configured = !!env?.VAOS_GEMINI_FREE_TTS_API_KEY?.trim()
    && typeof bucket?.get === 'function' && typeof bucket?.put === 'function';
  const proof=configured?await inspectGeminiAdmission({env,speech:true}):null;
  return {ready:proof?.providerEvidenceReady===true, reason:proof?.reason??'GEMINI_SPEECH_NOT_CONFIGURED', provider:'google-gemini', profile:VOICE_PROFILE, dailyCharacterLimit:6000};
}

export async function createGeminiSpeech({env,text,signal,now=Date.now}={}) {
  const config=await speechConfiguration(env);
  if (!config.ready) throw new Error('VOICE_TTS_ADMISSION_REQUIRED');
  signal?.throwIfAborted();
  await reserveSpeechCharacters(env.VAOS_ARTIFACTS,text.length,now(),'voice/gemini/daily-budget-v1.json');
  const inference=createGovernedInference(env,{geminiSpeech:true});
  const audio=await inference.adapterFor(GEMINI_PROVIDER).run(GEMINI_SPEECH_MODEL,{text},{operation:'speech',signal});
  return new Uint8Array(await audio.arrayBuffer());
}
