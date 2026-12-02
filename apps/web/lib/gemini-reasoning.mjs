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
