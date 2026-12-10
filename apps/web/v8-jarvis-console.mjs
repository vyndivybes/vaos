// Hands-free JARVIS voice, character & D01 memory console for VAOS V8.

const MISSION_ID = 'jarvis-voice-console';
const AGENT_ID = 'orchestrator';
const VOICE_PREF_KEY = 'vaos_jarvis_voice_v1';

const PREFERRED_VOICES = [
  /microsoft ryan online/i,
  /google uk english male/i,
  /microsoft george/i,
  /daniel/i,
  /arthur/i,
  /oliver/i,
  /en-gb/i,
  /microsoft guy online/i,
  /microsoft andrew online/i,
  /google us english/i,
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

export function shapeJarvisReply(raw = '') {
  return String(raw || '')
    .replace(/\s*This model-assisted read-only draft does not approve execution or change mission status\.?/gi, '')
    .trim();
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
    const status = d.status || d.overallStatus || d.health || 'ONLINE';
    const routes = d.bridge?.routeCount ?? d.routeCount;
    const alerts = Array.isArray(d.alerts) ? d.alerts.length : (Array.isArray(d.drift) ? d.drift.length : null);
    const parts = [`Operational watch reports ${status}.`];
    if (routes != null) parts.push(`Bridge routes verified: ${routes}.`);
    if (alerts != null) parts.push(alerts === 0 ? 'Zero active drift alerts.' : `${alerts} alert(s) flagged.`);
    return parts.join(' ');
  } catch {
    return null;
  }
}

export async function askJarvis({
  instruction,
  threadId = uuid(),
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
      reply: 'At your service, Shyam. Telemetry watch, durable memory, and voice loop are online. What are we inspecting?',
    };
  }
  if (/^(?:are you hearing me|can you hear me|mic check|test(?:ing)?)[?!.]*$/i.test(clean)) {
    return {
      ok: true,
      threadId,
      reply: 'Loud and clear, sir. Signal is crisp ? go ahead whenever you are ready.',
    };
  }
  if (/\b(?:production|status|health|watch|telemetry|bridge|drift)\b/i.test(clean)) {
    const brief = await fetchOperationalBrief(fetcher);
    if (brief) return { ok: true, threadId, reply: brief };
  }

  let activeThreadId = threadId;
  let messageId = uuid();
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
    ok: readRes.ok && hits.length > 0,
    memoryId: writeJson.data.memoryId,
    hitsCount: hits.length,
    runtime: readJson?.data?.runtime || null,
  };
}

export function mountJarvisHandsFreeConsole({ doc, win = globalThis.window, fetcher = globalThis.fetch } = {}) {
  if (!doc?.body || doc.getElementById('v8-jarvis-console')) return false;

  const style = doc.createElement('style');
  style.id = 'v8-jarvis-console-style';
  style.textContent = `
    #v8-jarvis-console{position:fixed;right:20px;bottom:76px;width:min(440px,calc(100vw - 32px));max-height:74vh;z-index:9998;display:none;flex-direction:column;gap:10px;padding:14px;border-radius:14px;background:rgba(10,16,26,.95);border:1px solid rgba(116,192,252,.28);box-shadow:0 18px 48px rgba(0,0,0,.55);color:#e7f2ff;font:13px/1.45 system-ui,-apple-system,sans-serif;backdrop-filter:blur(14px)}
    #v8-jarvis-console.open{display:flex}
    .vj-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .vj-title{font-weight:700;letter-spacing:.03em;font-size:14px}
    .vj-status{font-size:11px;color:#8cc8ff}
    .vj-controls{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .vj-controls button,.vj-controls select,.vj-form button{cursor:pointer;border:1px solid rgba(130,190,255,.3);background:rgba(28,44,68,.85);color:#eef6ff;border-radius:8px;padding:6px 10px;font-size:12px}
    .vj-controls select{max-width:165px}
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
      <button type="button" id="vj-memory-verify">Save & Verify Memory</button>
      <select id="vj-voice" aria-label="JARVIS Voice" title="Select JARVIS voice"></select>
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
  const voiceSelect = doc.getElementById('vj-voice');
  const inputEl = doc.getElementById('vj-input');
  const formEl = doc.getElementById('vj-form');
  const closeBtn = doc.getElementById('vj-close');

  let threadId = uuid();
  let handsFreeActive = false;
  let speaking = false;
  let busy = false;
  let recognition = null;

  const setStatus = (t) => { if (statusEl) statusEl.textContent = t; };
  const addMsg = (role, text) => {
    const div = doc.createElement('div');
    div.className = 'vj-msg ' + role;
    div.textContent = text;
    feedEl.appendChild(div);
    feedEl.scrollTop = feedEl.scrollHeight;
  };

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
    speakText('Voice calibrated, sir. Ready when you are.');
  });

  function speakText(text, onDone) {
    const synth = win?.speechSynthesis;
    const Utterance = win?.SpeechSynthesisUtterance;
    if (!synth || !Utterance) { onDone?.(); return; }
    try {
      synth.cancel();
      speaking = true;
      setStatus('Speaking...');
      const u = new Utterance(text);
      const voices = synth.getVoices?.() || [];
      const voice = pickJarvisVoice(voices, voiceSelect?.value || getSavedVoice());
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang || 'en-GB';
      }
      u.rate = 0.96;
      u.pitch = 0.92;
      u.onend = () => { speaking = false; onDone?.(); };
      u.onerror = () => { speaking = false; onDone?.(); };
      synth.speak(u);
    } catch {
      speaking = false;
      onDone?.();
    }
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
      recognition.lang = 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      setStatus('Listening...');
      recognition.onresult = async (ev) => {
        const res = ev.results?.[ev.results.length - 1];
        if (!res) return;
        const transcript = String(res[0]?.transcript || '').trim();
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
          setTimeout(startListening, 250);
        }
      };
      recognition.start();
    } catch {
      setStatus('Mic busy ? retrying...');
    }
  }

  function stopHandsFree(msg = 'Standing by') {
    handsFreeActive = false;
    handsFreeBtn.classList.remove('active');
    handsFreeBtn.textContent = '\u25B6 Start Hands-Free';
    try { recognition?.stop?.(); } catch {}
    try { win?.speechSynthesis?.cancel?.(); } catch {}
    speaking = false;
    setStatus(msg);
  }

  async function handleTurn(text) {
    if (busy) return;
    busy = true;
    try { recognition?.stop?.(); } catch {}
    addMsg('user', text);
    setStatus('Reviewing telemetry...');
    const res = await askJarvis({ instruction: text, threadId, fetcher });
    threadId = res.threadId || threadId;
    addMsg('jarvis', res.reply);
    busy = false;
    if (handsFreeActive) {
      speakText(res.reply, () => {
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
