import { validateOfflineGltfAsset } from './factory-twin-metric-cad.mjs';
import { GLTFLoader } from './vendor/GLTFLoader.js';

export const TRIM_ASSET_URL = new URL('./assets/vaos-cnc-trim-representative.glb', import.meta.url);
export const TRIM_ASSET_LABEL = 'TRIM-01 · Representative CNC trim centre';

export async function parseTrimAsset(bytes) {
  if (!validateOfflineGltfAsset(bytes).selfContainedVerified) throw new Error('Invalid TRIM-01 geometry');
  const asset = await new GLTFLoader().parseAsync(bytes, '');
  if (!asset.scene.children.length) throw new Error('Empty TRIM-01 scene');
  return asset;
}

export async function loadTrimAsset() {
  const response = await fetch(TRIM_ASSET_URL, { signal: AbortSignal.timeout(2500) });
  if (!response.ok) throw new Error('TRIM-01 geometry unavailable');
  return parseTrimAsset(await response.arrayBuffer());
}

export function trimClipTime(motion, clip, duration, frameElapsed = 0) {
  if (!motion || !Number.isFinite(duration) || duration <= 0) return 0;
  if (clip === 'SPINDLE_SPIN') return motion.phase === 'Machining' ? (motion.elapsed + frameElapsed) % duration : 0;
  if (clip !== 'TABLE_SLIDE' || motion.phase === 'Idle') return 0;
  // The table reaches the machining position halfway through the authored clip.
  if (motion.phase === 'Machining') return duration / 2;
  const progress = Math.min(1, motion.progress + frameElapsed / 6);
  return duration * (motion.phase === 'Unloading' ? (1 + progress) / 2 : progress / 2);
}
