export const GEMINI_PROVIDER = 'google-gemini';
const MODEL = 'gemini-3.6-flash';

export function isGeminiModel(model) {
  return typeof model === 'string' && /^gemini-3\.6-flash(?:-[a-z0-9.-]{1,48})?$/.test(model);
}
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

export async function generateGeminiReasoning({
  apiKey,
  prompt,
  maxOutputTokens,
  fetchImpl = fetch,
  signal,
}) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('GEMINI_KEY_UNAVAILABLE');
  }

  let response;
  try {
    response = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{role: 'user', parts: [{text: prompt}]}],
        generationConfig: {
          temperature: 0,
          maxOutputTokens,
          responseMimeType: 'application/json',
          thinkingConfig: {thinkingLevel: 'minimal'},
        },
      }),
      redirect: 'manual',
      signal: signal || AbortSignal.timeout(12_000),
    });
  } catch {
    throw new Error('GEMINI_REQUEST_UNAVAILABLE');
  }
  if (!response.ok) {
    throw new Error(`GEMINI_HTTP_${response.status}`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('GEMINI_RESPONSE_INVALID');
  }

  const candidate = result?.candidates?.[0];
  if (!Array.isArray(candidate?.content?.parts) || candidate.content.parts.some(part => !part || typeof part !== 'object' || Object.keys(part).some(key => !['text','thought','thoughtSignature'].includes(key)))) {
    throw new Error('GEMINI_RESPONSE_INVALID');
  }
  const answer = candidate?.content?.parts
    ?.filter(part => !part.thought && typeof part.text === 'string')
    .map(part => part.text)
    .join('');
  if (candidate?.finishReason !== 'STOP' || !answer?.trim() || !isGeminiModel(result.modelVersion)) {
    throw new Error('GEMINI_RESPONSE_INVALID');
  }

  return {
      ...(() => {
        const usageMetadata = Object.fromEntries(
        [
          'promptTokenCount',
          'candidatesTokenCount',
          'totalTokenCount'
        ].map(key => [
          key,
          result?.usageMetadata?.[key]
        ]).filter(([, value]) =>
          Number.isSafeInteger(value) && value >= 0
        )
        );

        return Object.keys(usageMetadata).length > 0
          ? { usageMetadata }
          : {};
      })(),
response: answer, model: result.modelVersion};
}

export const GEMINI_SPEECH_MODEL = 'gemini-3.8-flash-lite-tts';
const MAX_AUDIO = 1_048_576;

const unavailable = () => new Error('VOICE_TTS_UNAVAILABLE');

export async function generateGeminiSpeech({apiKey,text,signal,fetcher=fetch}) {
  signal?.throwIfAborted();
  if (typeof apiKey !== 'string' || !apiKey.trim()) throw unavailable();
  const timeout = AbortSignal.timeout(30_000);
  const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method:'POST',
    redirect:'manual',
    signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
    headers:{'Content-Type':'application/json','x-goog-api-key':apiKey},
    body:JSON.stringify({
      model:GEMINI_SPEECH_MODEL,
      store:false,
      input:[{type:'user_input',content:[{type:'text',text,annotations:[
        {type:'speech_metadata',style:"Speak in a warm, confident, professionally enthusiastic mission-control style. Use crisp articulation, natural pauses and measured pacing; emphasize useful conclusions without exaggeration."}
      ]}]}],
      response_format:{type:'audio'},
      generation_config:{speech_config:[{voice:'Puck'}]},
    }),
  });
  if (response.status===429 || response.status===402) {
    throw Object.assign(new Error('VOICE_TTS_PROVIDER_LIMIT'),{status:429});
  }
  if (!response.ok) throw unavailable();
  let result;
  try { result = await response.json(); } catch { throw unavailable(); }
  const audio = result.steps?.filter(step=>step.type==='model_output')
    .flatMap(step=>step.content??[]).findLast(part=>part.type==='audio');
  if (typeof audio?.data !== 'string' || audio.data.length > Math.ceil(MAX_AUDIO/3)*4) throw unavailable();
  const bytes = Buffer.from(audio.data,'base64');
  if (bytes.length < 44 || bytes.length > MAX_AUDIO || bytes.toString('ascii',0,4)!=='RIFF'
    || bytes.toString('ascii',8,12)!=='WAVE') throw unavailable();
  return bytes;
}
