// Hands-free JARVIS voice, character & D01 memory console for VAOS V8.

const MISSION_ID = 'jarvis-voice-console';
const AGENT_ID = 'orchestrator';
const VOICE_PREF_KEY = 'vaos_jarvis_voice_v1';
const MIC_LANG_KEY = 'vaos_jarvis_mic_lang_v1';

const PREFERRED_VOICES = [
  /microsoft ryan online.*natural/i,
  /microsoft guy online.*natural/i,
  /microsoft andrew online.*natural/i,
  /microsoft libby online.*natural/i,
  /google uk english male/i,
  /online.*natural/i,
  /google/i,
  /daniel|arthur|oliver/i,
  /en-gb/i,
];

function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) =>
    (Number(c) ^ (Math.floor(Math.random() * 16) >> (Number(c) / 4))).toString(16)
  );
}

export function pickJarvisVoice(voices = [], savedName = '') {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  if (savedName) {
    const exact = voices.find((v) => v?.name === savedName || v?.voiceURI === savedName);
    if (exact) return exact;
  }
  for (const re of PREFERRED_VOICES) {
    const match = voices.find((v) => re.test(String(v?.name || '') + ' ' + String(v?.lang || '')));
    if (match) return match;
  }
  return voices.find((v) => /^en/i.test(String(v?.lang || ''))) || voices[0];
}

export function normalizeRecognizedTranscript(alternatives = []) {
  const list = (Array.isArray(alternatives) ? alternatives : [alternatives])
    .map((x) => String(x || '').trim())
    .filter(Boolean);
  if (!list.length) return '';

  for (const t of list) {
    if (/^(?:jarvis\s+)?stop(?:\s+listening)?$/i.test(t)) return t;
    if (/\b(?:prod(?:uction|uct)?|protection|operational|system|factory|watch)\s*(?:status|state|health|report|check)\b/i.test(t)) {
      return 'production status';
    }
    if (/\b(?:hi|hey|hello)\s*jarvis\b/i.test(t)) return 'Hi Jarvis';
    if (/\b(?:hear(?:ing)?\s*me|mic\s*check)\b/i.test(t)) return 'Are you hearing me';
  }
  return list[0];
}

export function shapeJarvisReply(raw = '') {
  return String(raw || '')
    .replace(/^(?:Certainly|Sure|Of course|Absolutely|Great question)[,!.]\s+/i, '')
    .trim();
}

export function toSpeakableText(text = '') {
  return String(text || '')
    .trim() || String(text || '').trim();
}

async function fetchOperationalBrief(fetcher) {
  try {
    const res = await fetcher('/api/jarvis-operational-watch', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    const d = json?.data || json;
    if (!d || typeof d !== 'object') return null;
    const status = d.status || d.overallStatus || d.health || 'unavailable';
    const routes = d.bridge?.routeCount ?? d.routeCount;
    const alerts = Array.isArray(d.alerts) ? d.alerts.length : (Array.isArray(d.drift) ? d.drift.length : null);
    const parts = [`Operational watch reports ${status}.`];
    if (routes != null) parts.push(`Bridge routes recorded: ${routes}.`);
    if (alerts != null) parts.push(alerts === 0 ? 'Zero active drift alerts.' : `${alerts} alert(s) flagged.`);
    return parts.join(' ');
  } catch {
    return null;
  }
}

async function fetchVoiceInsight(question, fetcher) {
  try {
    const res = await fetcher('/api/voice-insight?q=' + encodeURIComponent(question.slice(0, 300)), {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json().catch(() => null);
    const ans = json?.data?.answer || json?.answer;
    return typeof ans === 'string' && ans.trim() ? ans.trim() : null;
  } catch {
    return null;
  }
}

export async function askJarvis({
  instruction,
  threadId = uuid(),
  history = [],
  fetcher = globalThis.fetch,
} = {}) {
  const clean = String(instruction || '').trim();
  if (clean.length < 2) {
    return { ok: false, threadId, reason: 'INSTRUCTION_TOO_SHORT', reply: 'At your service, sir. Say a bit more when you are ready.' };
  }

  if (/^(?:hi|hello|hey)(?:\s+jarvis)?[!.]*$/i.test(clean)) {
    return {
      ok: true,
      threadId,
      reply: 'At your service, Shyam. What are we inspecting?',
    };
  }
  if (/^(?:are you hearing me|can you hear me|mic check|test(?:ing)?)[?!.]*$/i.test(clean)) {
    return {
      ok: true,
      threadId,
      reply: 'Loud and clear, sir. Signal is crisp \u2014 go ahead whenever you are ready.',
    };
  }
  try {
    const response = await fetcher('/api/jarvis-converse', {
      method: 'POST', credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: clean.slice(0, 1000), history: Array.isArray(history) ? history.slice(-8) : [] }),
    });
    if (response.ok) {
      const json = await response.json().catch(() => null);
      if (typeof json?.data?.reply === 'string' && json.data.reply.trim()) {
        return { ok: true, threadId, reply: shapeJarvisReply(json.data.reply), model: json.data.model || null };
      }
    }
    if ([401, 403, 415, 422, 429].includes(response.status)) return { ok: false, threadId, reason: 'CONVERSATION_DENIED', reply: 'Conversation not admitted. No action was taken.' };
  } catch {}
  if (/\b(?:production|status|health|watch|telemetry|bridge|drift)\b/i.test(clean)) {
    const brief = await fetchOperationalBrief(fetcher);
    if (brief) return { ok: true, threadId, reply: brief };
  }

  if (clean.length >= 5) {
    const insight = await fetchVoiceInsight(clean, fetcher);
    if (insight && !/^That request does not match a commissioned read-only VAOS source/i.test(insight)) return { ok: true, threadId, reply: shapeJarvisReply(insight) };
  }

  let activeThreadId = threadId;
  let messageId = uuid();
  try {
  let convRes = await fetcher('/api/founder-conversation', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      threadId: activeThreadId,
      messageId,
      agentId: AGENT_ID,
      missionId: MISSION_ID,
      instruction: clean.slice(0, 900),
    }),
  });

  if (convRes.status === 409) {
    activeThreadId = uuid();
    messageId = uuid();
    convRes = await fetcher('/api/founder-conversation', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        threadId: activeThreadId,
        messageId,
        agentId: AGENT_ID,
        missionId: MISSION_ID,
        instruction: clean.slice(0, 900),
      }),
    });
  }

  if (!convRes.ok) {
    const err = await convRes.json().catch(() => null);
    return {
      ok: false,
      threadId: activeThreadId,
      reason: err?.error?.code || 'CONVERSATION_HOLD',
      reply: err?.error?.message || 'Conversation ledger paused (' + convRes.status + '), sir.',
    };
  }

  const chatRes = await fetcher('/api/founder-chat', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      operation: 'GENERATE_READONLY_DRAFT',
      agentId: AGENT_ID,
      messageId,
      missionId: MISSION_ID,
    }),
  });
  const chatData = await chatRes.json().catch(() => null);
  const rawContent = chatData?.data?.reply?.content || chatData?.reply?.content || chatData?.data?.content;
  if (!chatRes.ok || !rawContent) {
    const brief = await fetchOperationalBrief(fetcher);
    if (brief) {
      return { ok: true, threadId: activeThreadId, messageId, reply: `No active mission ledger for "${clean}", sir, though ${brief.charAt(0).toLowerCase() + brief.slice(1)}` };
    }
    return {
      ok: false,
      threadId: activeThreadId,
      reason: chatData?.error?.code || 'CHAT_HOLD',
      reply: chatData?.error?.message || 'Mission evidence is not commissioned for this prompt yet, sir.',
    };
  }
  return {
    ok: true,
    threadId: activeThreadId,
    messageId,
    reply: shapeJarvisReply(rawContent),
    model: chatData?.data?.reply?.model || null,
  };
  } catch {
    return {
      ok: false,
      threadId: activeThreadId,
      reason: 'NETWORK_UNAVAILABLE',
      reply: 'Network link interrupted, sir. Please try again.',
    };
  }
}

export async function verifyDurableMemoryRoundtrip({
  fetcher = globalThis.fetch,
  note = 'Founder V8 live memory check ' + new Date().toISOString(),
} = {}) {
  const writeRes = await fetcher('/api/durable-memory', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      agentId: 'jarvis',
      tier: 'episodic',
      modality: 'text',
      summary: 'V8 Founder Live Memory Verification',
      content: note,
      tags: ['v8', 'd01-verify'],
      provenance: {
        sourceAuthority: 'founder-v8-console',
        sourceRevision: 'v1',
      },
    }),
  });
  const writeJson = await writeRes.json().catch(() => null);
  if (!writeRes.ok || !writeJson?.data?.stored) {
    return { ok: false, stage: 'write', status: writeRes.status, error: writeJson?.error || null };
  }
  const readRes = await fetcher('/api/durable-memory?q=' + encodeURIComponent(note) + '&topK=3', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });
  const readJson = await readRes.json().catch(() => null);
  const hits = readJson?.data?.hits || [];
  return {
    ok: readRes.ok && Array.isArray(hits) && typeof writeJson.data.memoryId === 'string' && hits.some(hit => hit?.memoryId === writeJson.data.memoryId) && readJson?.data?.runtime?.durablePersistenceActive === true,
    memoryId: writeJson.data.memoryId,
    hitsCount: hits.length,
    runtime: readJson?.data?.runtime || null,
  };
}


const CHECKPOINT_SCOPE='ENCRYPTED_FOUNDER_CONVERSATION_V1';
const CHECKPOINT_SOURCE='HISTORICAL_CONVERSATION_UNVERIFIED';
const CHECKPOINT_THREAD=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const checkpointVersionValid=v=>v===null||typeof v==='string'&&v.length>0&&v.length<=200;
const checkpointRowsValid=rows=>Array.isArray(rows)&&rows.length>=2&&rows.length<=8&&rows.length%2===0&&rows.every((r,i)=>r&&Object.keys(r).sort().join(',')==='role,text'&&r.role===(i%2?'jarvis':'user')&&typeof r.text==='string'&&r.text.trim()===r.text&&r.text.length>0&&r.text.length<=400);
const sameCheckpoint=(a,b)=>a.threadId===b.threadId&&a.version===b.version&&a.history.length===b.history.length&&a.history.every((t,i)=>t.role===b.history[i]?.role&&t.text===b.history[i]?.text);
function checkpointProjection(history){
 return history.slice(-8).map(({role,text})=>{
  const clean=String(text||'').trim();
  return {role,text:clean.length>400?(clean.slice(0,185)+' [excerpt] '+clean.slice(-200)).trim():clean};
 });
}
async function callCheckpoint(fetcher,payload){
 try{
  const response=await fetcher('/api/jarvis-project-memory',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
  if(!response.ok)return {ok:false,reason:response.status===409?'VERSION_CONFLICT':'CHECKPOINT_UNAVAILABLE',status:response.status};
  const d=(await response.json())?.data;
  if(!d||d.scope!==CHECKPOINT_SCOPE||d.sourceAuthority!==CHECKPOINT_SOURCE||d.actionAuthorized!==false||d.modelInvoked!==false||d.readOnly!==(payload.operation==='CONVERSATION_LOAD')||!checkpointVersionValid(d.version)||
    !(d.threadId===null?Array.isArray(d.history)&&d.history.length===0:typeof d.threadId==='string'&&CHECKPOINT_THREAD.test(d.threadId)&&d.version!==null&&checkpointRowsValid(d.history)))return {ok:false,reason:'INVALID_CHECKPOINT_RECEIPT'};
  return {ok:true,threadId:d.threadId,history:d.history,version:d.version};
 }catch{return {ok:false,reason:'CHECKPOINT_UNAVAILABLE'};}
}
export async function manageConversationCheckpoint({operation,threadId,history,version=null,confirm=false,fetcher=globalThis.fetch}={}){
 if(operation==='CONVERSATION_LOAD')return callCheckpoint(fetcher,{operation});
 if(confirm!==true||!['CONVERSATION_SAVE','CONVERSATION_CLEAR'].includes(operation)||!checkpointVersionValid(version))return {ok:false,reason:'CONFIRMATION_REQUIRED'};
 if(operation==='CONVERSATION_SAVE'&&(!CHECKPOINT_THREAD.test(threadId||'')||!checkpointRowsValid(history)))return {ok:false,reason:'INVALID_OR_EMPTY_CONTEXT'};
 const wanted={threadId:operation==='CONVERSATION_SAVE'?threadId:null,history:operation==='CONVERSATION_SAVE'?history:[]};
 const request=operation==='CONVERSATION_SAVE'?{operation,confirm:true,version,threadId,history}:{operation,confirm:true,version};
 const written=await callCheckpoint(fetcher,request);
 if(!written.ok)return written;
 if(!written.version||!sameCheckpoint(written,{...wanted,version:written.version}))return {ok:false,reason:'WRITE_UNVERIFIED'};
 const readback=await callCheckpoint(fetcher,{operation:'CONVERSATION_LOAD'});
 if(!readback.ok||!sameCheckpoint(written,readback))return {ok:false,reason:'READBACK_UNVERIFIED'};
 return readback;
}

const NEURAL_PROFILE='gemini-3.8-flash-lite-tts-puck';
export async function requestNeuralSpeech({text,accepted=false,language='en-GB',fetcher=globalThis.fetch,signal}={}){
 if(accepted!==true)return {ok:false,reason:'NEURAL_CONSENT_REQUIRED'};
 if(typeof text!=='string'||!text.trim()||text.length>600||!['en','en-US','en-IN','en-GB'].includes(language))return {ok:false,reason:'NEURAL_INPUT_OUTSIDE_BOUNDS'};
 try{
  signal?.throwIfAborted();
  const admission=await fetcher('/api/voice-speech',{method:'GET',credentials:'same-origin',cache:'no-store',signal});
  const data=admission.ok?(await admission.json())?.data:null;
  if(data?.ready!==true||data.provider!=='google-gemini'||data.profile!==NEURAL_PROFILE)return {ok:false,reason:'NEURAL_ADMISSION_UNAVAILABLE'};
  signal?.throwIfAborted();
  const response=await fetcher('/api/voice-speech',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify({speechProcessingAccepted:true,text,language}),signal});
  if(!response.ok||!/^audio\/wav(?:;|$)/i.test(response.headers.get('content-type')||'')||response.headers.get('x-vaos-voice-provider')!=='google-gemini'||response.headers.get('x-vaos-voice-profile')!==NEURAL_PROFILE)return {ok:false,reason:response.status===429?'NEURAL_QUOTA_LIMIT':'NEURAL_AUDIO_UNVERIFIED'};
  const blob=await response.blob();
  if(blob.size<44||blob.size>1048576)return {ok:false,reason:'NEURAL_AUDIO_UNVERIFIED'};
  return {ok:true,blob,profile:NEURAL_PROFILE};
 }catch{return {ok:false,reason:'NEURAL_UNAVAILABLE'};}
}

export function mountJarvisHandsFreeConsole({ doc, win = globalThis.window, fetcher = globalThis.fetch } = {}) {
  if (!doc?.body || doc.getElementById('v8-jarvis-console')) return false;

  const style = doc.createElement('style');
  style.id = 'v8-jarvis-console-style';
  style.textContent = `
    #v8-jarvis-console{position:fixed;right:20px;bottom:76px;width:min(460px,calc(100vw - 32px));max-height:74vh;z-index:9998;display:none;flex-direction:column;gap:10px;padding:14px;border-radius:14px;background:rgba(10,16,26,.95);border:1px solid rgba(116,192,252,.28);box-shadow:0 18px 48px rgba(0,0,0,.55);color:#e7f2ff;font:13px/1.45 system-ui,-apple-system,sans-serif;backdrop-filter:blur(14px)}
    #v8-jarvis-console.open{display:flex}
    .vj-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .vj-title{font-weight:700;letter-spacing:.03em;font-size:14px}
    .vj-status{font-size:11px;color:#8cc8ff}
    .vj-controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .vj-controls button,.vj-controls select,.vj-form button{cursor:pointer;border:1px solid rgba(130,190,255,.3);background:rgba(28,44,68,.85);color:#eef6ff;border-radius:8px;padding:6px 10px;font-size:12px}
    .vj-controls select{max-width:155px}
    .vj-controls button.active{background:#1273de;border-color:#5bb0ff;color:#fff}
    .vj-feed{flex:1 1 auto;min-height:140px;max-height:280px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:8px;border-radius:10px;background:rgba(5,9,15,.7);border:1px solid rgba(255,255,255,.08)}
    .vj-msg{padding:7px 10px;border-radius:8px;max-width:92%;white-space:pre-wrap}
    .vj-msg.user{align-self:flex-end;background:rgba(18,115,222,.32);border:1px solid rgba(91,176,255,.35)}
    .vj-msg.jarvis{align-self:flex-start;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}
    .vj-form{display:flex;gap:6px}
    .vj-form input{flex:1 1 auto;min-width:0;padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(5,9,15,.85);color:#fff;font-size:12px}
  `;
  doc.head?.appendChild?.(style);

  const panel = doc.createElement('section');
  panel.id = 'v8-jarvis-console';
  panel.setAttribute('aria-label', 'JARVIS Hands-Free Console');
  panel.innerHTML = `
    <div class="vj-head">
      <div><div class="vj-title">JARVIS \u00B7 Chief of Staff</div><div class="vj-status" id="vj-status">Standing by</div></div>
      <button type="button" id="vj-close" aria-label="Close JARVIS">\u2715</button>
    </div>
    <div class="vj-controls">
      <button type="button" id="vj-handsfree">\u25B6 Start Hands-Free</button>
      <button type="button" id="vj-neural-consent" aria-pressed="false">Enable neural voice</button>
      <button type="button" id="vj-memory-verify">Test memory</button>
      <button type="button" id="vj-context-save">Save context</button>
      <button type="button" id="vj-context-restore">Restore context</button>
      <button type="button" id="vj-context-clear">Clear saved context</button>
      <select id="vj-mic-lang" aria-label="Mic Language" title="Speech recognition accent">
        <option value="en-US">Mic: en-US</option>
        <option value="en-GB">Mic: en-GB</option>
        <option value="en-IN">Mic: en-IN</option>
      </select>
      <select id="vj-voice" aria-label="JARVIS Voice" title="Fallback browser voice"></select>
    </div>
    <div class="vj-feed" id="vj-feed"></div>
    <form class="vj-form" id="vj-form">
      <input id="vj-input" type="text" placeholder="Speak hands-free or type a directive..." maxlength="900" />
      <button type="submit">Send</button>
    </form>
  `;
  doc.body.appendChild(panel);

  const statusEl = doc.getElementById('vj-status');
  const feedEl = doc.getElementById('vj-feed');
  const handsFreeBtn = doc.getElementById('vj-handsfree');
  const memBtn = doc.getElementById('vj-memory-verify');
  const micLangSelect = doc.getElementById('vj-mic-lang');
  const voiceSelect = doc.getElementById('vj-voice');
  const inputEl = doc.getElementById('vj-input');
  const formEl = doc.getElementById('vj-form');
  const closeBtn = doc.getElementById('vj-close');

  let threadId = uuid();
  const chatHistory = [];
  let contextVersion=null;
  let handsFreeActive = false;
  let speaking = false;
  let busy = false;
  let recognition = null;
  let activeAudio = null;
  let neuralConsent=false;
  let speechAbort=null;
  let activeAudioUrl=null;
  let speechGeneration=0;

  const setStatus = (t) => { if (statusEl) statusEl.textContent = t; };
  const addMsg = (role, text) => {
    const div = doc.createElement('div');
    div.className = 'vj-msg ' + role;
    div.textContent = text;
    feedEl.appendChild(div);
    feedEl.scrollTop = feedEl.scrollHeight;
  };

  try {
    const savedLang = win?.localStorage?.getItem?.(MIC_LANG_KEY);
    if (savedLang && micLangSelect) micLangSelect.value = savedLang;
  } catch {}
  micLangSelect?.addEventListener('change', () => {
    try { win?.localStorage?.setItem?.(MIC_LANG_KEY, micLangSelect.value); } catch {}
  });

  function getSavedVoice() {
    try { return win?.localStorage?.getItem?.(VOICE_PREF_KEY) || ''; } catch { return ''; }
  }

  function populateVoices() {
    const synth = win?.speechSynthesis;
    if (!synth?.getVoices || !voiceSelect) return;
    const voices = synth.getVoices() || [];
    if (!voices.length) return;
    const chosen = pickJarvisVoice(voices, getSavedVoice());
    voiceSelect.innerHTML = '';
    for (const v of voices) {
      const opt = doc.createElement('option');
      opt.value = v.name;
      opt.textContent = `${v.name} (${v.lang})`;
      if (chosen && v.name === chosen.name) opt.selected = true;
      voiceSelect.appendChild(opt);
    }
  }

  if (win?.speechSynthesis) {
    populateVoices();
    win.speechSynthesis.onvoiceschanged = populateVoices;
  }
  voiceSelect?.addEventListener('change', () => {
    try { win?.localStorage?.setItem?.(VOICE_PREF_KEY, voiceSelect.value); } catch {}
    setStatus('Browser voice preference saved; neural playback uses Gemini only');
  });

  const neuralBtn=doc.getElementById('vj-neural-consent');
  function cancelSpeech(){
    speechGeneration++;
    speechAbort?.abort();speechAbort=null;
    try{activeAudio?.pause?.();}catch{}
    activeAudio=null;
    if(activeAudioUrl){win?.URL?.revokeObjectURL?.(activeAudioUrl);activeAudioUrl=null;}
    speaking=false;
  }
  neuralBtn?.addEventListener('click',()=>{
    if(neuralConsent){
      neuralConsent=false;cancelSpeech();
      neuralBtn.textContent='Enable neural voice';neuralBtn.setAttribute('aria-pressed','false');
      setStatus('Neural voice disabled; text only');
      if(handsFreeActive)startListening();
      return;
    }
    if(typeof win?.confirm!=='function'||!win.confirm('Enable Gemini neural speech for this browser session? Spoken response text is sent to the configured Google Gemini provider, subject to verified free-tier admission. You may disable it at any time.'))return;
    neuralConsent=true;neuralBtn.textContent='Disable neural voice';neuralBtn.setAttribute('aria-pressed','true');
    setStatus('Neural voice permitted; provider checked per request');
  });

  async function speakText(text,onDone){
    cancelSpeech();
    const generation=speechGeneration;
    const finish=(message)=>{
      if(generation!==speechGeneration)return;
      if(activeAudioUrl){win?.URL?.revokeObjectURL?.(activeAudioUrl);activeAudioUrl=null;}
      activeAudio=null;speechAbort=null;speaking=false;
      if(message)setStatus(message);
      setTimeout(()=>{if(generation===speechGeneration)onDone?.();},450);
    };
    if(!neuralConsent){finish('Text only: enable neural voice to hear responses');return;}
    if(!win?.Audio||!win?.URL?.createObjectURL){finish('Neural playback unavailable; full response displayed');return;}
    speaking=true;speechAbort=new AbortController();
    setStatus('Checking neural voice admission...');
    const result=await requestNeuralSpeech({text,accepted:neuralConsent,language:micLangSelect?.value||'en-GB',fetcher,signal:speechAbort.signal});
    if(generation!==speechGeneration)return;
    if(!result.ok){finish(result.reason==='NEURAL_INPUT_OUTSIDE_BOUNDS'?'Full response displayed; too long for safe neural playback':'Neural voice unavailable; full response displayed');return;}
    try{
      activeAudioUrl=win.URL.createObjectURL(result.blob);
      const audio=new win.Audio(activeAudioUrl);activeAudio=audio;
      audio.onended=()=>finish();
      audio.onerror=()=>finish('Neural playback failed; full response displayed');
      await audio.play();
      if(generation===speechGeneration)setStatus('Speaking (Gemini Neural)');
    }catch{finish('Neural playback failed; full response displayed');}
  }

  function startListening() {
    if (!handsFreeActive || speaking || busy) return;
    const SR = win?.SpeechRecognition || win?.webkitSpeechRecognition;
    if (!SR) {
      setStatus('Speech recognition unavailable in this browser.');
      handsFreeActive = false;
      handsFreeBtn.classList.remove('active');
      handsFreeBtn.textContent = '\u25B6 Start Hands-Free';
      return;
    }
    try {
      recognition = new SR();
      recognition.lang = micLangSelect?.value || 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 5;
      setStatus('Listening (' + recognition.lang + ')...');
      recognition.onresult = async (ev) => {
        const res = ev.results?.[ev.results.length - 1];
        if (!res) return;
        const alts = [];
        for (let i = 0; i < res.length; i++) alts.push(res[i]?.transcript || '');
        const transcript = normalizeRecognizedTranscript(alts);
        if (transcript) setStatus(res.isFinal ? 'Heard: ' + transcript : 'Hearing: ' + transcript);
        if (res.isFinal && transcript) {
          if (/^(?:jarvis\s+)?stop(?:\s+listening)?$/i.test(transcript)) {
            stopHandsFree('Standing by.');
            return;
          }
          await handleTurn(transcript);
        }
      };
      recognition.onerror = (ev) => {
        if (!handsFreeActive) return;
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          stopHandsFree('Microphone permission denied.');
        } else {
          setStatus('Listening...');
        }
      };
      recognition.onend = () => {
        if (handsFreeActive && !speaking && !busy) {
          setTimeout(startListening, 300);
        }
      };
      recognition.start();
    } catch {
      setStatus('Mic busy \u2014 retrying...');
    }
  }

  function stopHandsFree(msg = 'Standing by') {
    handsFreeActive = false;
    handsFreeBtn.classList.remove('active');
    handsFreeBtn.textContent = '\u25B6 Start Hands-Free';
    try { recognition?.stop?.(); } catch {}
    cancelSpeech();
    try { win?.speechSynthesis?.cancel?.(); } catch {}
    setStatus(msg);
  }

  async function handleTurn(text) {
    if (busy) return;
    busy = true;
    let res;
    try {
      try { recognition?.stop?.(); } catch {}
      addMsg('user', text);
      setStatus('Reviewing telemetry...');
      res = await askJarvis({ instruction: text, threadId, history: chatHistory, fetcher });
      if (res.threadId && res.threadId !== threadId) chatHistory.length = 0;
      threadId = res.threadId || threadId;
      if (res.ok) {
        chatHistory.push({ role: 'user', text }, { role: 'jarvis', text: res.reply });
        if (chatHistory.length > 16) chatHistory.splice(0, chatHistory.length - 16);
      }
      addMsg('jarvis', res.reply);
    } finally {
      busy = false;
    }
    if (handsFreeActive) {
      speakText(toSpeakableText(res.reply), () => {
        if (handsFreeActive) startListening();
      });
    } else {
      setStatus(res.ok ? 'Standing by' : 'Hold: ' + (res.reason || 'unavailable'));
    }
  }

  handsFreeBtn.addEventListener('click', () => {
    if (handsFreeActive) {
      stopHandsFree('Stopped.');
    } else {
      handsFreeActive = true;
      handsFreeBtn.classList.add('active');
      handsFreeBtn.textContent = '\u23F9 Stop Hands-Free';
      const greeting = 'Hands-free channel open, sir. Go ahead.';
      addMsg('jarvis', greeting);
      speakText(greeting, () => {
        if (handsFreeActive) startListening();
      });
    }
  });

  memBtn.addEventListener('click', async () => {
    memBtn.disabled = true;
    setStatus('Verifying durable memory (D01)...');
    const out = await verifyDurableMemoryRoundtrip({ fetcher });
    memBtn.disabled = false;
    if (out.ok) {
      const msg = `Durable memory verified, sir. Entry ${out.memoryId} stored and recalled (${out.hitsCount} hit, Supabase: ${out.runtime?.supabasePersistenceEnabled}).`;
      addMsg('jarvis', msg);
      setStatus('Memory D01 verified');
    } else {
      addMsg('jarvis', `Memory check stalled at ${out.stage || 'read'}: ${JSON.stringify(out)}`);
      setStatus('Memory check failed');
    }
  });

  const checkpointButtons=['vj-context-save','vj-context-restore','vj-context-clear'].map(id=>doc.getElementById(id));
  function allowCheckpoint(message){
    return !busy&&typeof win?.confirm==='function'&&win.confirm(message)===true;
  }
  async function withCheckpoint(action){
    if(busy)return;
    busy=true;stopHandsFree('Managing encrypted context...');
    checkpointButtons.forEach(b=>{if(b)b.disabled=true;});
    try{await action();}catch{setStatus('Checkpoint unavailable');}
    finally{busy=false;checkpointButtons.forEach(b=>{if(b)b.disabled=false;});}
  }
  checkpointButtons[0]?.addEventListener('click',()=>{
    if(!allowCheckpoint('Save the last four completed conversation turns (up to 400 characters per message, longer messages excerpted) in encrypted founder storage? Do not save credentials or confidential secrets. Existing saved context may be replaced.'))return;
    const snapshot=checkpointProjection(chatHistory);
    void withCheckpoint(async()=>{
      const r=await manageConversationCheckpoint({operation:'CONVERSATION_SAVE',threadId,history:snapshot,version:contextVersion,confirm:true,fetcher});
      if(r.ok){contextVersion=r.version;setStatus('Encrypted context saved and read back');}
      else setStatus('Save not verified: '+r.reason+(r.reason==='VERSION_CONFLICT'?' (restore saved context first)':''));
    });
  });
  checkpointButtons[1]?.addEventListener('click',()=>{
    if(!allowCheckpoint('Restore saved historical context? This replaces the current in-memory conversation if a checkpoint exists. Restored material is not verified live evidence.'))return;
    void withCheckpoint(async()=>{
      const r=await manageConversationCheckpoint({operation:'CONVERSATION_LOAD',fetcher});
      if(!r.ok){setStatus('Restore unavailable: '+r.reason);return;}
      contextVersion=r.version;
      if(!r.history.length){setStatus('No saved context within recall window');return;}
      threadId=r.threadId;chatHistory.splice(0,chatHistory.length,...r.history);
      feedEl.replaceChildren();
      addMsg('jarvis','Restored historical context. It is not verified live evidence.');
      r.history.forEach(t=>addMsg(t.role,t.text));
      setStatus('Historical context restored');
    });
  });
  checkpointButtons[2]?.addEventListener('click',()=>{
    if(!allowCheckpoint('Clear the saved encrypted conversation checkpoint? Your current on-screen conversation will remain.'))return;
    void withCheckpoint(async()=>{
      const current=await manageConversationCheckpoint({operation:'CONVERSATION_LOAD',fetcher});
      if(!current.ok){setStatus('Clear unavailable: '+current.reason);return;}
      const r=await manageConversationCheckpoint({operation:'CONVERSATION_CLEAR',version:current.version,confirm:true,fetcher});
      if(r.ok){contextVersion=r.version;setStatus('Saved context cleared and read back');}
      else setStatus('Clear not verified: '+r.reason);
    });
  });

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = inputEl.value.trim();
    if (!val) return;
    inputEl.value = '';
    await handleTurn(val);
  });

  closeBtn.addEventListener('click', () => {
    stopHandsFree('Standing by');
    panel.classList.remove('open');
  });

  const openPanel = () => panel.classList.toggle('open');
  const bar = doc.querySelector('.topcontrols');
  if (bar && !doc.getElementById('v8-jarvis-voice-btn')) {
    const btn = doc.createElement('button');
    btn.id = 'v8-jarvis-voice-btn';
    btn.type = 'button';
    btn.textContent = 'JARVIS Voice';
    btn.title = 'Open hands-free JARVIS console';
    btn.addEventListener('click', openPanel);
    bar.appendChild(btn);
  }
  doc.addEventListener('click', (e) => {
    const btn = e.target?.closest?.('#jarvis');
    if (btn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      panel.classList.add('open');
    }
  }, true);

  return true;
}
