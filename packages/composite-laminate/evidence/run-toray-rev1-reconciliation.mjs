/**
 * Generates the verified Toray & Rev-1 ply reconciliation receipt:
 *   packages/composite-laminate/evidence/toray-rev1-reconciliation-receipt.json
 *
 * Reads the supplied datasets from apps/web/ (read-only) and reconciles them
 * against packages/composite-laminate/laminate.mjs.
 *
 * Run:
 *   node packages/composite-laminate/evidence/run-toray-rev1-reconciliation.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GOVERNANCE_STATUS,
  TORAY_TECHNICAL_DATASHEETS,
  REV1_PLY_MATERIALS,
  REV1_FRAME_AND_FORK_ZONES,
} from '../../../apps/web/factory-twin-laminate-test-data.mjs';
import { TIERS } from '../../../apps/web/engineering-thread-prepreg.mjs';
import { buildTorayRev1ReconciliationReceipt } from '../toray-rev1-reconciliation.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(here, '..');

function sha256Lf(filePath) {
  const normalized = readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  return createHash('sha256').update(normalized, 'utf8').digest('hex');
}

const engineSha256 = sha256Lf(resolve(pkgRoot, 'laminate.mjs'));
const moduleSha256 = sha256Lf(resolve(pkgRoot, 'toray-rev1-reconciliation.mjs'));

const receipt = buildTorayRev1ReconciliationReceipt({
  datasheets: TORAY_TECHNICAL_DATASHEETS,
  tiers: TIERS,
  plyMaterials: REV1_PLY_MATERIALS,
  zones: REV1_FRAME_AND_FORK_ZONES,
  governanceStatus: GOVERNANCE_STATUS,
  engineSha256,
  moduleSha256,
});

const outDir = resolve(pkgRoot, 'evidence');
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, 'toray-rev1-reconciliation-receipt.json');
writeFileSync(outPath, `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');

console.log(`allCltInvariantsPassed: ${receipt.summary.allCltInvariantsPassed}`);
console.log(`zones audited: ${receipt.summary.rev1ZonesAudited}`);
console.log(`open discrepancies (UNVERIFIED_COUPON_ALLOWABLES_HOLD): ${receipt.summary.openDiscrepancyCount}`);
console.log(`laminate.mjs sha256 (LF): ${engineSha256}`);
console.log(`receipt: ${outPath}`);

if (!receipt.summary.allCltInvariantsPassed) {
  process.exitCode = 1;
}
