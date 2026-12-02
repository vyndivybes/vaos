/**
 * B04: U01 Unified Multimodal Interaction Kernel & 6-Stage JARVIS Classifier.
 * Pure, dependency-free browser & Node module. Never auto-opens mic/camera on init,
 * enforces single capture ownership, cancels stale stream acquisitions cleanly, and
 * strictly separates Observation/Analysis/Recommendation/Preparation from Execution.
 */

export const JARVIS_EXECUTION_STAGES = Object.freeze([
  'OBSERVATION',
  'ANALYSIS',
  'RECOMMENDATION',
  'PREPARATION',
  'AUTHORIZED_EXECUTION',
  'VERIFIED_COMPLETION',
]);

export const COMPOSER_CAPTURE_STATES = Object.freeze([
  'idle',
  'requesting',
  'listening',
  'processing',
  'speaking',
  'error',
]);

const ALLOWED_ATTACHMENT_TYPES = new Map([
  ['image/png', 10 * 1024 * 1024],
  ['image/jpeg', 10 * 1024 * 1024],
  ['image/webp', 10 * 1024 * 1024],
  ['application/pdf', 10 * 1024 * 1024],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 10 * 1024 * 1024],
  ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 10 * 1024 * 1024],
  ['text/plain', 2 * 1024 * 1024],
  ['text/csv', 2 * 1024 * 1024],
  ['application/json', 2 * 1024 * 1024],
]);

const UNSAFE_NAME = /(?:\.(?:html?|svg|js|mjs|exe|bat|cmd|ps1|sh)|[\u0000-\u001f\u007f])/i;

/**
 * Deterministically classify a JARVIS/API response into one of the 6 governed stages.
 * Model text or prepared drafts can never self-promote to execution or verification.
 */
export function classifyJarvisStage(response = {}) {
  if (!response || typeof response !== 'object') {
    return { stage: 'OBSERVATION', label: 'Observation', actionAuthorized: false };
  }
  const authorized = response.actionAuthorized === true && response.productionWriteAuthorized !== false;
  if (authorized && response.executionConfirmed === true && response.verificationConfirmed === true) {
    return { stage: 'VERIFIED_COMPLETION', label: 'Verified completion', actionAuthorized: true };
  }
  if (authorized && response.executionConfirmed === true) {
    return { stage: 'AUTHORIZED_EXECUTION', label: 'Authorized execution', actionAuthorized: true };
  }
  if (
    response.prepared === true ||
    response.status === 'DRAFT_PREPARED' ||
    response.status === 'AI_DRAFT_UNVERIFIED' ||
    response.status === 'PREPARED'
  ) {
    return { stage: 'PREPARATION', label: 'Preparation (approval required)', actionAuthorized: false };
  }
  if (response.recommendation || response.advisorySummary || response.status === 'FOUNDER_REVIEW_REQUIRED') {
    return { stage: 'RECOMMENDATION', label: 'Recommendation', actionAuthorized: false };
  }
  if (response.reasoningMode || response.analysis || response.answer) {
    return { stage: 'ANALYSIS', label: 'Analysis (read-only)', actionAuthorized: false };
  }
  return { stage: 'OBSERVATION', label: 'Observation (read-only)', actionAuthorized: false };
}

export function validateAttachment(file) {
  if (!file || typeof file !== 'object') {
    return { ok: false, code: 'ATTACHMENT_MISSING', message: 'Select a valid file.' };
  }
  const name = typeof file.name === 'string' ? file.name.trim() : '';
  const type = typeof file.type === 'string' ? file.type.trim().toLowerCase() : '';
  const size = Number(file.size);
  if (!name || name.length > 180 || UNSAFE_NAME.test(name)) {
    return { ok: false, code: 'ATTACHMENT_NAME_BLOCKED', message: 'Unsupported or unsafe file name.' };
  }
  const maxSize = ALLOWED_ATTACHMENT_TYPES.get(type);
  if (!maxSize) {
    return { ok: false, code: 'ATTACHMENT_TYPE_UNSUPPORTED', message: 'Unsupported file type.' };
  }
  if (!Number.isFinite(size) || size < 1 || size > maxSize) {
    return { ok: false, code: 'ATTACHMENT_SIZE_EXCEEDED', message: 'File size exceeds governed limit (max 10 MB).' };
  }
  return {
    ok: true,
    attachment: Object.freeze({
      name,
      type,
      size,
      sourceAuthority: 'USER_UPLOADED_UNVERIFIED',
      actionAuthorized: false,
    }),
  };
}

function stopMediaStream(stream) {
  if (!stream) return;
  try {
    if (typeof stream.getTracks === 'function') {
      for (const track of stream.getTracks()) track?.stop?.();
    } else if (typeof stream.stop === 'function') {
      stream.stop();
    }
  } catch {
    // Best-effort cleanup of hardware media handle.
  }
}

export function createUnifiedComposerState({
  capabilities = {},
  consent = {},
} = {}) {
  const supported = Object.freeze({
    text: capabilities.text !== false,
    attach: capabilities.attach === true,
    camera: capabilities.camera === true,
    microphone: capabilities.microphone === true,
    voiceOutput: capabilities.voiceOutput === true,
  });

  let captureState = 'idle';
  let activeOwner = null; // 'mic' | 'camera' | null
  let activeStream = null;
  let generation = 0;
  let micConsented = consent.microphone === true;
  let cameraConsented = consent.camera === true;
  let lastError = null;
  let quotaHold = false;
  let stageInfo = classifyJarvisStage({});
  const listeners = new Set();

  function snapshot() {
    return Object.freeze({
      captureState,
      activeOwner,
      supportedCapabilities: supported,
      textAvailable: supported.text,
      micConsented,
      cameraConsented,
      lastError,
      quotaHold,
      stage: stageInfo.stage,
      stageLabel: stageInfo.label,
      actionAuthorized: stageInfo.actionAuthorized,
      sparkDependency: false,
      localAiRequired: false,
    });
  }

  function emit() {
    const snap = snapshot();
    for (const fn of listeners) {
      try { fn(snap); } catch {}
    }
    return snap;
  }

  function grantConsent(kind) {
    if (kind === 'mic') micConsented = true;
    else if (kind === 'camera') cameraConsented = true;
    else throw new Error('CONSENT_KIND_INVALID');
    return emit();
  }

  function stopCapture(reason = null) {
    generation += 1;
    stopMediaStream(activeStream);
    activeStream = null;
    activeOwner = null;
    captureState = reason ? 'error' : 'idle';
    lastError = reason;
    return emit();
  }

  async function requestCapture(kind, acquireFn, { consented } = {}) {
    if (kind !== 'mic' && kind !== 'camera') throw new Error('CAPTURE_KIND_INVALID');
    if (kind === 'mic' && !supported.microphone) {
      lastError = 'CAPABILITY_UNSUPPORTED:microphone';
      captureState = 'error';
      return { ok: false, reason: lastError, state: emit() };
    }
    if (kind === 'camera' && !supported.camera) {
      lastError = 'CAPABILITY_UNSUPPORTED:camera';
      captureState = 'error';
      return { ok: false, reason: lastError, state: emit() };
    }
    if (consented === true) grantConsent(kind);
    const hasConsent = kind === 'mic' ? micConsented : cameraConsented;
    if (!hasConsent) {
      lastError = 'EXPLICIT_CONSENT_REQUIRED';
      captureState = 'error';
      return { ok: false, reason: lastError, state: emit() };
    }
    if (activeOwner !== null || captureState === 'requesting') {
      lastError = 'CAPTURE_OWNER_BUSY';
      return { ok: false, reason: lastError, state: emit() };
    }
    if (typeof acquireFn !== 'function') {
      lastError = 'ACQUIRE_FN_REQUIRED';
      captureState = 'error';
      return { ok: false, reason: lastError, state: emit() };
    }

    const token = ++generation;
    activeOwner = kind;
    captureState = 'requesting';
    lastError = null;
    emit();

    try {
      const stream = await acquireFn();
      if (token !== generation) {
        stopMediaStream(stream);
        return { ok: false, reason: 'STALE_CAPTURE_CANCELLED', state: snapshot() };
      }
      if (!stream) {
        activeOwner = null;
        captureState = 'error';
        lastError = 'CAPTURE_UNAVAILABLE';
        return { ok: false, reason: lastError, state: emit() };
      }
      activeStream = stream;
      captureState = 'listening';
      return { ok: true, stream, state: emit() };
    } catch (err) {
      if (token !== generation) {
        return { ok: false, reason: 'STALE_CAPTURE_CANCELLED', state: snapshot() };
      }
      activeOwner = null;
      activeStream = null;
      captureState = 'error';
      lastError = err?.name === 'NotAllowedError' ? 'PERMISSION_DENIED' : (err?.message || 'CAPTURE_FAILED');
      return { ok: false, reason: lastError, state: emit() };
    }
  }

  function setStageFromResponse(response) {
    stageInfo = classifyJarvisStage(response);
    return emit();
  }

  function handleModelError(code) {
    const normalized = String(code || 'MODEL_UNAVAILABLE');
    if (/QUOTA|BUDGET_EXHAUSTED|RATE_LIMIT/i.test(normalized)) {
      quotaHold = true;
      lastError = 'AI_QUOTA_EXHAUSTED_NO_PAID_FALLBACK';
    } else {
      lastError = normalized;
    }
    captureState = 'error';
    return emit();
  }

  function signOut() {
    micConsented = false;
    cameraConsented = false;
    quotaHold = false;
    stageInfo = classifyJarvisStage({});
    return stopCapture(null);
  }

  return Object.freeze({
    snapshot,
    subscribe(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    },
    grantConsent,
    requestCapture,
    stopCapture,
    setStageFromResponse,
    handleModelError,
    signOut,
  });
}

export function mountUnifiedComposerBanner(host, state) {
  if (!host || !state) return () => {};
  const bar = document.createElement('div');
  bar.className = 'vaos-u01-stage-bar';
  bar.setAttribute('role', 'status');
  bar.setAttribute('aria-live', 'polite');
  const stageBadge = document.createElement('span');
  stageBadge.className = 'vaos-u01-stage-badge';
  const captureBadge = document.createElement('span');
  captureBadge.className = 'vaos-u01-capture-badge';
  bar.append(stageBadge, captureBadge);
  host.prepend(bar);

  const render = snap => {
    stageBadge.textContent = snap.stage + ' · ' + snap.stageLabel;
    captureBadge.textContent = snap.activeOwner ? (snap.activeOwner + ': ' + snap.captureState) : snap.captureState;
  };
  render(state.snapshot());
  const unsub = state.subscribe(render);
  return () => {
    unsub();
    bar.remove();
  };
}
