import {reserveSpeechCharacters} from '../../../integrations/workers-aura/text-to-speech.mjs';

export const VOICE_PROFILE = 'gemini-3.8-flash-lite-tts-puck';
const MODEL = 'gemini-3.8-flash-lite-tts';
const MAX_AUDIO = 2_000_000;

export function speechConfiguration(env) {
  const bucket = env?.VAOS_ARTIFACTS;
  const ready = !!env?.VAOS_GEMINI_FREE_TTS_API_KEY?.trim()
    && typeof bucket?.get === 'function' && typeof bucket?.put === 'function';
  return {ready, provider:'google-gemini', profile:VOICE_PROFILE, dailyCharacterLimit:6000};
}

const unavailable = () => new Error('VOICE_TTS_UNAVAILABLE');

export async function createGeminiSpeech({env, text, signal, fetcher=fetch, now=Date.now}) {
  if (!speechConfiguration(env).ready) throw new Error('VOICE_TTS_NOT_CONFIGURED');
  signal?.throwIfAborted();
  await reserveSpeechCharacters(env.VAOS_ARTIFACTS,text.length,now(),'voice/gemini/daily-budget-v1.json');
  const timeout = AbortSignal.timeout(30_000);
  const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method:'POST',
    signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
    headers:{'Content-Type':'application/json','x-goog-api-key':env.VAOS_GEMINI_FREE_TTS_API_KEY},
    body:JSON.stringify({
      model:MODEL,
      store:false,
      input:[{type:'user_input',content:[{type:'text',text,annotations:[
        {type:'speech_metadata',style:'Speak clearly and calmly, with measured pacing.'}
      ]}]}],
      response_format:{type:'audio'},
      generation_config:{speech_config:[{voice:'Puck'}]},
    }),
  });
  if (response.status===429 || response.status===402) {
    throw Object.assign(new Error('VOICE_TTS_PROVIDER_LIMIT'),{status:429});
  }
  if (!response.ok) throw unavailable();
  const result = await response.json();
  const audio = result.steps?.filter(step=>step.type==='model_output')
    .flatMap(step=>step.content??[]).findLast(part=>part.type==='audio');
  if (typeof audio?.data !== 'string' || audio.data.length > Math.ceil(MAX_AUDIO/3)*4) throw unavailable();
  const bytes = Buffer.from(audio.data,'base64');
  if (bytes.length < 44 || bytes.length > MAX_AUDIO || bytes.toString('ascii',0,4)!=='RIFF'
    || bytes.toString('ascii',8,12)!=='WAVE') throw unavailable();
  return bytes;
}
