import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';

const FOUNDER = 'shyamsundhar1982@gmail.com';
const V28_MASTER_STEP_SHA256 = '56a5e12b2ce8736dd6c38bf877d1f7ea37a0395718433cd46a31cc4a26eab151';

const BASELINE_GOVERNANCE = Object.freeze({
  posture: 'READ_ONLY_PREPARE_ONLY',
  productionAuthorized: false,
  productionWriteAuthorized: false,
  iso4210Certified: false,
  activeHoldsCount: 8,
  demonstratedPhysicalUnits: 0,
  spendCommittedInr: 0,
  v28MasterStepSha256: V28_MASTER_STEP_SHA256,
  telemetryMode: 'SIMULATED_DRY_RUN',
});

const FTIP_V29_CLOSURE_SUMMARY = Object.freeze({
  manifestId: 'AG-DELIVERY-MANIFEST-V29',
  manifestSha256: '99c2ebd13f471de40324b2300b200cb05137fa51528c97ad3f57cab45297a055',
  supersedesV28Sha256: 'e71fb99a4ab20f7bf59e0de3bbce4ad40d80437afee623a2bdc6fc560c16ff5f',
  checksPassed: '12/12',
  zundNesting: { plies: 136, utilizationPct: 81.84, cfrpGrossKg231Gsm: 1.7234, cfrpGrossKg192Gsm: 1.5411 },
  rack6UpFit: { status: 'DIGITAL_PASS', radialClearanceMm: 187.0, axialClearanceMm: 800.0 },
  bondOvenCandidate: { bay: 'production', xM: 1.5, zM: 2.6, minSepM: 2.53 },
  matchedPool3B: { cure165Accepted: 278, cure210Accepted: 137, cure240Accepted: 135 },
  baselineDiffsClassified: 333,
  liveTreeMutated: false,
  founderOverrideScope: 'INTERNAL_RD_DIGITAL_GATES_ONLY',
});

function parseSafeHttpsOrigin(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:') return null;
    const h = u.hostname.toLowerCase();
    if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h.endsWith('.local')) return null;
    return u.origin;
  } catch {
    return null;
  }
}

/**
 * IT17 Founder-scoped, fail-closed, strictly READ_ONLY_PREPARE_ONLY bridge
 * between VAOS V9 Application Centre and the 8092 Factory & Product Twin.
 * Never exposes raw localhost, never performs writes/actuation, and never lifts holds.
 */
export function createFactoryTwinBridgeHandler({ fetcher = fetch } = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET required'));
  }

  const session = verifySessionToken(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
  if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
  if (session.email !== FOUNDER) {
    return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));
  }

  const twinOrigin = parseSafeHttpsOrigin(req.env?.FACTORY_TWIN_ORIGIN);
  if (!twinOrigin) {
    // Same-origin Founder-authenticated read-only v24 static bundle served via ASSETS at /factory-twin-v24/index.html
    return res.status(200).json({
      status: 'ok',
      twinConnected: true,
      bridgeVersion: 'VAOS-V9-BRIDGE-1.0',
      connectionMode: 'SAME_ORIGIN_STATIC_READONLY',
      launchUrl: '/factory-twin-v24/index.html',
      governance: BASELINE_GOVERNANCE,
      plantAssets: { departments: 17, canonical_machines: 41, hero_and_lod350_classes: 21 },
      ftipV29Closure: FTIP_V29_CLOSURE_SUMMARY,
    });
  }

  try {
    const manifestUrl = new URL('/api/vaos-bridge-manifest', twinOrigin);
    const signals = [AbortSignal.timeout(6000)];
    if (req.signal) signals.unshift(req.signal);
    const resp = await fetcher(manifestUrl, {
      method: 'GET',
      redirect: 'error',
      signal: AbortSignal.any(signals),
      headers: { Accept: 'application/json' },
    });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const manifest = await resp.json();

    const gov = manifest?.governance || {};
    const bounds = manifest?.locked_design_boundaries || {};
    const validContract =
      manifest?.status === 'ok' &&
      manifest?.vaos_repo_posture === 'READ_ONLY_PREPARE_ONLY' &&
      gov.productionAuthorized === false &&
      gov.iso4210Certified === false &&
      Number(gov.active_holds_count) === 8 &&
      bounds.v28_master_step_sha256 === V28_MASTER_STEP_SHA256;

    if (!validContract) {
      return res.status(503).json({
        ...apiError(
          'FACTORY_TWIN_CONTRACT_MISMATCH',
          'Upstream twin manifest failed READ_ONLY_PREPARE_ONLY / 8-hold / V28 SHA-256 verification; failing closed.',
        ),
        twinConnected: false,
        launchUrl: null,
        governance: BASELINE_GOVERNANCE,
      });
    }

    return res.status(200).json({
      status: 'ok',
      twinConnected: true,
      bridgeVersion: manifest.bridge_version || 'VAOS-V9-BRIDGE-1.0',
      launchUrl: `${twinOrigin}/index.html`,
      governance: {
        ...BASELINE_GOVERNANCE,
        telemetryMode: gov.telemetry_default_mode || 'SIMULATED_DRY_RUN',
      },
      plantAssets: manifest.plant_assets || null,
      ftipV29Closure: FTIP_V29_CLOSURE_SUMMARY,
    });
  } catch {
    return res.status(503).json({
      ...apiError(
        'FACTORY_TWIN_UNREACHABLE',
        'Configured HTTPS FACTORY_TWIN_ORIGIN could not be verified; failing closed in READ_ONLY_PREPARE_ONLY.',
      ),
      twinConnected: false,
      launchUrl: null,
      governance: BASELINE_GOVERNANCE,
    });
  }
  };
}

export default createFactoryTwinBridgeHandler();
