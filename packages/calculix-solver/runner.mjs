import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function parseCouponStress(text, expectedNodeIds) {
  const coordinates = new Map();
  let readingCoordinates = false;
  let declaredNodeCount = 0;
  let readingStress = false;
  let completeStress = null;
  let stress = new Map();
  for (const line of text.split(/\r?\n/)) {
    const header = /^\s*2C\s+(\d+)/.exec(line);
    if (header) {
      declaredNodeCount = Number(header[1]);
      readingCoordinates = true;
    } else if (readingCoordinates && /^\s*-3\s*$/.test(line)) {
      readingCoordinates = false;
    } else if (readingCoordinates && line.startsWith(' -1')) {
      const id = Number(line.slice(3, 13));
      const xyz = readValues(line, 3);
      if (!Number.isSafeInteger(id) || coordinates.has(id) || !xyz.every(Number.isFinite)) return null;
      coordinates.set(id, xyz);
    } else if (/^\s*-4\s/.test(line)) {
      readingStress = /^\s*-4\s+STRESS\s/i.test(line);
      stress = new Map();
    } else if (readingStress && /^\s*-3\s*$/.test(line)) {
      completeStress = stress;
      readingStress = false;
    } else if (readingStress && line.startsWith(' -1')) {
      const id = Number(line.slice(3, 13));
      const values = readValues(line, 6);
      if (!Number.isSafeInteger(id) || stress.has(id) || !values.every(Number.isFinite)) return null;
      const [xx, yy, zz, xy, yz, zx] = values;
      stress.set(id, Math.hypot(xx - yy, yy - zz, zz - xx,
        Math.sqrt(6) * xy, Math.sqrt(6) * yz, Math.sqrt(6) * zx) / Math.SQRT2);
    }
  }
  if (readingCoordinates || readingStress || declaredNodeCount === 0 ||
      coordinates.size !== declaredNodeCount || completeStress?.size !== declaredNodeCount ||
      !expectedNodeIds.every(id => coordinates.has(id)) ||
      ![...coordinates.keys()].every(id => Number.isFinite(completeStress.get(id)))) return null;
  return [...coordinates].map(([id, xyz]) => [...xyz, completeStress.get(id)]);
}

function readValues(line, count) {
  return Array.from({ length: count }, (_, i) =>
    Number(line.slice(13 + i * 12, 25 + i * 12).trim().replace(/d/i, 'e') || NaN));
}

export async function runDeck(inpText, nodes, forceDryRun) {
  const configured = process.env.VAOS_CALCULIX_BIN;
  if (forceDryRun) return { status: 'DRY_RUN', reason: 'requested' };
  if (configured && !isAbsolute(configured)) throw new Error('VAOS_CALCULIX_BIN must be absolute');
  const directory = await mkdtemp(join(tmpdir(), 'vaos-ccx-'));
  try {
    await writeFile(join(directory, 'coupon.inp'), inpText);
    const { stdout } = await exec(configured || 'ccx', ['-i', 'coupon'], {
      cwd: directory, timeout: 120000, maxBuffer: 1024 * 1024, windowsHide: true
    });
    const output = join(directory, 'coupon.frd');
    if (/\*ERROR|not converged/i.test(stdout) || (await stat(output)).size > 16 * 1024 * 1024) {
      return { status: 'FAILED', reason: 'invalid solver output' };
    }
    const frd = await readFile(output);
    const stress = parseCouponStress(frd.toString('ascii'), nodes.map(node => node.id));
    return stress
      ? { status: 'SOLVED', frdSha256: sha256(frd), stress, frd }
      : { status: 'FAILED', reason: 'missing complete nodal stress output' };
  } catch (error) {
    if (!configured && error.code === 'ENOENT' && error.syscall?.startsWith('spawn ')) {
      return { status: 'DRY_RUN', reason: 'ccx unavailable' };
    }
    return { status: 'FAILED', reason: String(error.code ?? 'solver execution failed') };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
