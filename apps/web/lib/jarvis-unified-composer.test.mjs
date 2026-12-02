import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JARVIS_EXECUTION_STAGES,
  classifyJarvisStage,
  createUnifiedComposerState,
  validateAttachment,
} from './jarvis-unified-composer.mjs';

test('U01 composer initializes idle without mic or camera activation and exposes only supported controls', () => {
  const composer = createUnifiedComposerState({
    capabilities: { text: true, attach: true, camera: false, microphone: true, voiceOutput: false },
  });
  const snap = composer.snapshot();
  assert.equal(snap.captureState, 'idle');
  assert.equal(snap.activeOwner, null);
  assert.equal(snap.supportedCapabilities.camera, false);
  assert.equal(snap.supportedCapabilities.microphone, true);
  assert.equal(snap.sparkDependency, false);
  assert.equal(snap.localAiRequired, false);
});

test('U01 enforces explicit consent, permission denial handling, and keeps text available', async () => {
  const composer = createUnifiedComposerState({
    capabilities: { text: true, microphone: true, camera: true },
  });
  const noConsent = await composer.requestCapture('mic', async () => ({ getTracks: () => [] }));
  assert.equal(noConsent.ok, false);
  assert.equal(noConsent.reason, 'EXPLICIT_CONSENT_REQUIRED');

  const denied = await composer.requestCapture('mic', async () => {
    const err = new Error('Denied');
    err.name = 'NotAllowedError';
    throw err;
  }, { consented: true });
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'PERMISSION_DENIED');
  assert.equal(composer.snapshot().captureState, 'error');
  assert.equal(composer.snapshot().textAvailable, true);
});

test('U01 cancels stale async capture acquisitions and stops late-resolving hardware tracks', async () => {
  const composer = createUnifiedComposerState({ capabilities: { microphone: true, camera: true } });
  let stopped = false;
  let resolveStream;
  const pending = composer.requestCapture('camera', () => new Promise(res => { resolveStream = res; }), { consented: true });
  assert.equal(composer.snapshot().captureState, 'requesting');
  composer.signOut();
  assert.equal(composer.snapshot().captureState, 'idle');
  resolveStream({ getTracks: () => [{ stop: () => { stopped = true; } }] });
  const outcome = await pending;
  assert.equal(outcome.ok, false);
  assert.equal(outcome.reason, 'STALE_CAPTURE_CANCELLED');
  assert.equal(stopped, true);
});

test('U01 enforces single capture owner and fail-closed zero-cost quota exhaustion', async () => {
  const composer = createUnifiedComposerState({ capabilities: { microphone: true, camera: true } });
  let micStopped = false;
  const first = await composer.requestCapture('mic', async () => ({
    getTracks: () => [{ stop: () => { micStopped = true; } }],
  }), { consented: true });
  assert.equal(first.ok, true);

  const second = await composer.requestCapture('camera', async () => ({ getTracks: () => [] }), { consented: true });
  assert.equal(second.ok, false);
  assert.equal(second.reason, 'CAPTURE_OWNER_BUSY');

  composer.handleModelError('AI_QUOTA_EXHAUSTED');
  assert.equal(composer.snapshot().quotaHold, true);
  assert.match(composer.snapshot().lastError, /NO_PAID_FALLBACK/);

  composer.stopCapture();
  assert.equal(micStopped, true);
  assert.equal(composer.snapshot().activeOwner, null);
});

test('6-stage classifier never elevates unverified model prose or drafts to execution', () => {
  assert.equal(JARVIS_EXECUTION_STAGES.length, 6);
  assert.equal(classifyJarvisStage({ answer: 'Stock is 12 frames' }).stage, 'ANALYSIS');
  assert.equal(classifyJarvisStage({ status: 'DRAFT_PREPARED', actionAuthorized: false }).stage, 'PREPARATION');
  assert.equal(classifyJarvisStage({ executionConfirmed: true, actionAuthorized: false }).stage, 'OBSERVATION');
  assert.equal(classifyJarvisStage({ executionConfirmed: true, actionAuthorized: true }).stage, 'AUTHORIZED_EXECUTION');
  assert.equal(classifyJarvisStage({ executionConfirmed: true, verificationConfirmed: true, actionAuthorized: true }).stage, 'VERIFIED_COMPLETION');
});

test('attachment validator blocks unsafe files and oversized payloads', () => {
  assert.equal(validateAttachment({ name: 'bom.pdf', type: 'application/pdf', size: 1024 }).ok, true);
  assert.equal(validateAttachment({ name: 'evil.html', type: 'text/html', size: 100 }).ok, false);
  assert.equal(validateAttachment({ name: 'huge.png', type: 'image/png', size: 25 * 1024 * 1024 }).ok, false);
});
