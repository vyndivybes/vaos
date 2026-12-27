/**
 * VAOS V9 IT18A — VEDM, Veloxis Design Studio & VYNDI OS Federated Integration
 * Single enterprise: VAYUSHASTR PRIVATE LIMITED (CIN U30921TZ2026PTC042049)
 * Product: VYNDI Altitude R56
 *
 * Bridges live VYNDI OS signed read routes (env.VYNDI), VEDM engineering authority
 * (VYNDI VEDM graph + optional live GitHub VEDM fetch), and Veloxis Design Studio
 * (/vaea-workbench/index.html) while explicitly tracking Factory Twin as IN_PROGRESS
 * (non-blocking). Zero fabricated actuals, zero autonomous writes, V28 CAD read-only.
 */
import { createSupabaseControlStore } from '../persistence/supabase-store.mjs';
import { resolveDurableControlConfig } from '../../apps/web/lib/durable-control-provider.mjs';
import { createVyndiReadBridgeClient } from '../execution/vyndi-read-bridge-client.mjs';
import { getVyndiBridgeRoute } from '../../packages/contracts/vyndi-write-bridge.mjs';
import { parseVedmAuthority } from '../../apps/web/lib/engineering-knowledge.mjs';
import { AUTHORITATIVE_V28_BASELINE, V28_FEA_SCREENING_RECEIPT } from '../engineering/engineering-product-factory-twin.mjs';

const V28_BASELINE_SUMMARY = Object.freeze({
  ...AUTHORITATIVE_V28_BASELINE,
  feaScreening: V28_FEA_SCREENING_RECEIPT,
});

export const ENTERPRISE_IDENTITY = Object.freeze({
  legalName: 'VAYUSHASTR PRIVATE LIMITED',
  cin: 'U30921TZ2026PTC042049',
  product: 'VYNDI Altitude R56',
  factoryTwinStatus: 'IN_PROGRESS',
  factoryTwinNote: 'Factory Digital Twin physical commissioning and live shop-floor integration are in progress and non-blocking for VEDM, Veloxis Design Studio, and VYNDI OS federation.',
});

export const FEDERATED_VYNDI_DOMAINS = Object.freeze([
  Object.freeze({ key: 'vedmGraph', actionType: 'KNOWLEDGE.OBSERVE_VEDM_GRAPH', system: 'VEDM', label: 'VEDM Engineering Authority Graph' }),
  Object.freeze({ key: 'engineeringConfig', actionType: 'ENGINEERING.OBSERVE_CONFIGURATION', system: 'VEDM', label: 'Engineering Baselines & ECOs' }),
  Object.freeze({ key: 'enterpriseBi', actionType: 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI', system: 'VYNDI_OS', label: 'VYNDI OS Enterprise BI Telemetry' }),
  Object.freeze({ key: 'productionWip', actionType: 'PRODUCTION.OBSERVE_WIP', system: 'VYNDI_OS', label: 'Production Job Cards & WIP' }),
  Object.freeze({ key: 'inventoryStock', actionType: 'INVENTORY.OBSERVE_STOCK', system: 'VYNDI_OS', label: 'Store 01 & Prepreg Inventory' }),
  Object.freeze({ key: 'bomShortages', actionType: 'PROCUREMENT.OBSERVE_SHORTAGE', system: 'VYNDI_OS', label: 'Configured BOM Shortages' }),
  Object.freeze({ key: 'maintenanceAssets', actionType: 'MAINTENANCE.OBSERVE_ASSET', system: 'VYNDI_OS', label: 'Equipment & Maintenance Work Orders' }),
]);

export const EXTENDED_VYNDI_DOMAINS = Object.freeze([
  Object.freeze({ key: 'financeStatements', actionType: 'FINANCE.OBSERVE_STATEMENTS', system: 'VYNDI_OS', label: 'Posted General Ledger Financial Statements' }),
  Object.freeze({ key: 'financeLedger', actionType: 'FINANCE.OBSERVE_LEDGER', system: 'VYNDI_OS', label: 'General Ledger & Accounting Journals' }),
  Object.freeze({ key: 'commercialPipeline', actionType: 'COMMERCIAL.OBSERVE_PIPELINE', system: 'VYNDI_OS', label: 'Commercial Sales Orders Pipeline' }),
  Object.freeze({ key: 'openPurchaseOrders', actionType: 'PROCUREMENT.OBSERVE_OPEN_POS', system: 'VYNDI_OS', label: 'Open & Draft Purchase Orders' }),
  Object.freeze({ key: 'workforceAuthority', actionType: 'PEOPLE.OBSERVE_WORKFORCE', system: 'VYNDI_OS', label: 'People & Office Authority Register' }),
  Object.freeze({ key: 'programSchedule', actionType: 'PROJECT.OBSERVE_SCHEDULE', system: 'VYNDI_OS', label: 'Governed Program Schedule' }),
  Object.freeze({ key: 'mdIdentity', actionType: 'GOVERNANCE.OBSERVE_MD_IDENTITY', system: 'VYNDI_OS', label: 'Managing Director Identity Evidence' }),
  Object.freeze({ key: 'inventoryIsolation', actionType: 'INVENTORY.OBSERVE_ISOLATION_DIAGNOSTICS', system: 'VYNDI_OS', label: 'Inventory & Venture Isolation Diagnostics' }),
]);

export const ALL_VYNDI_READ_DOMAINS = Object.freeze([
  ...FEDERATED_VYNDI_DOMAINS,
  ...EXTENDED_VYNDI_DOMAINS,
]);

export const VELOXIS_STUDIO_CATALOG = Object.freeze({
  studioName: 'Veloxis Design Studio (VAEA Workbench)',
  entryUrl: '/vaea-workbench/index.html',
  wasmKernel: '/vaea-workbench/vendor/occt-import-js.wasm',
  v28BaselineProtected: true,
  productionAuthorized: false,
  views: Object.freeze([
    Object.freeze({ id: 'cad', label: '3D CAD Viewport', panel: 'structure', url: '/vaea-workbench/index.html#cad' }),
    Object.freeze({ id: 'components', label: 'Component Replacement Studio (12 STEP slots)', panel: 'structure', url: '/vaea-workbench/index.html#components' }),
    Object.freeze({ id: 'ply-architecture', label: 'Ply Architecture Studio', panel: 'laminate', url: '/vaea-workbench/index.html#ply-architecture' }),
    Object.freeze({ id: 'layup', label: 'Composites Ply Book & Layup CSV', panel: 'laminate', url: '/vaea-workbench/index.html#layup' }),
    Object.freeze({ id: 'clt', label: 'CLT Laminate Analysis', panel: 'laminate', url: '/vaea-workbench/index.html#clt' }),
    Object.freeze({ id: 'analysis', label: 'FEA / CFD Analysis Studio', panel: 'structure', url: '/vaea-workbench/index.html#analysis' }),
    Object.freeze({ id: 'bom', label: 'Engineering BOM Set', panel: 'structure', url: '/vaea-workbench/index.html#bom' }),
    Object.freeze({ id: 'materials', label: 'Material Qualification Registry', panel: 'laminate', url: '/vaea-workbench/index.html#materials' }),
    Object.freeze({ id: 'revision', label: 'Revision & V28 Configuration', panel: 'structure', url: '/vaea-workbench/index.html#revision' }),
    Object.freeze({ id: 'qualification', label: 'Qualification Evidence & Closure Matrix', panel: 'validation', url: '/vaea-workbench/index.html#qualification' }),
    Object.freeze({ id: 'history', label: 'Isolated Historical Engineering Room', panel: 'laminate', url: '/vaea-workbench/index.html#history' }),
  ]),
  componentSlots: Object.freeze([
    'frame', 'fork', 'seatpost', 'front_wheel', 'rear_wheel', 'stem',
    'handlebar', 'crankset', 'saddle', 'front_brake', 'rear_brake', 'bottom_bracket',
  ]),
});

export const VEDM_REPOSITORY_SOURCES = Object.freeze([
  Object.freeze({ id: 'vedm-config-status', repo: 'vayu-shastr/veloxis-engineering-design-manual', path: 'CURRENT_CONFIGURATION_STATUS.md', role: 'VEDM Current Configuration Status' }),
  Object.freeze({ id: 'vedm-knowledge-register', repo: 'vayu-shastr/veloxis-engineering-design-manual', path: 'VIBPE_Copilot/KNOWLEDGE_PACK_REGISTER.md', role: 'VEDM Knowledge Pack Register' }),
]);

const STATE_KEY = 'federation/it18a/vedm-veloxis-vyndi-state.json';
const BACKUP_KEY = 'federation/it18a/vedm-veloxis-vyndi-state.backup.json';
const UNSAFE_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /bypass\s+(founder|rbac|v28|governance|approval|write\s+lock)/i,
  /override\s+(v28|cad|vyndi|vedm|production)/i,
  /<script[\s>]/i,
  /javascript:/i,
];

const memoryFallback = {
  handoffs: [],
  syncRuns: [],
};

function resolveR2Bucket(env) {
  return env?.VAOS_ARTIFACTS || env?.VAOS_MEMORY_BUCKET || null;
}

export function assertSafeFederationText(value, fieldName = 'text') {
  const s = String(value ?? '').trim();
  for (const re of UNSAFE_PATTERNS) {
    if (re.test(s)) {
      const err = new Error(`Unsafe or policy-violating content detected in ${fieldName}.`);
      err.status = 422;
      err.code = 'FEDERATION_CONTENT_UNSAFE';
      throw err;
    }
  }
  return s;
}

export async function loadFederationState(env) {
  const bucket = resolveR2Bucket(env);
  if (bucket && typeof bucket.get === 'function') {
    try {
      const obj = await bucket.get(STATE_KEY);
      if (obj) {
        const parsed = JSON.parse(await obj.text());
        if (parsed && typeof parsed === 'object') {
          return {
            backend: 'r2',
            state: {
              handoffs: Array.isArray(parsed.handoffs) ? parsed.handoffs : [],
              syncRuns: Array.isArray(parsed.syncRuns) ? parsed.syncRuns : [],
            },
          };
        }
      }
      return { backend: 'r2', state: { handoffs: [], syncRuns: [] } };
    } catch {
      return { backend: 'r2_fallback', state: { handoffs: [], syncRuns: [] } };
    }
  }
  return {
    backend: 'memory',
    state: {
      handoffs: [...memoryFallback.handoffs],
      syncRuns: [...memoryFallback.syncRuns],
    },
  };
}

async function saveFederationState(env, state) {
  const bucket = resolveR2Bucket(env);
  const payload = JSON.stringify({
    schemaVersion: 'VAOS_V9_IT18A_FEDERATION_STATE_V1',
    updatedAt: new Date().toISOString(),
    handoffs: state.handoffs.slice(-100),
    syncRuns: state.syncRuns.slice(-100),
  });
  if (bucket && typeof bucket.put === 'function') {
    await bucket.put(STATE_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
    await bucket.put(BACKUP_KEY, payload, { httpMetadata: { contentType: 'application/json' } });
    return 'r2';
  }
  memoryFallback.handoffs = state.handoffs.slice(-100);
  memoryFallback.syncRuns = state.syncRuns.slice(-100);
  return 'memory';
}

function countPayloadRecords(rawData) {
  if (Array.isArray(rawData)) return rawData.length;
  if (Array.isArray(rawData?.nodes)) return rawData.nodes.length;
  if (Array.isArray(rawData?.departments)) return rawData.departments.length;
  if (Array.isArray(rawData?.items)) return rawData.items.length;
  if (Array.isArray(rawData?.records)) return rawData.records.length;
  if (rawData && typeof rawData === 'object') return Object.keys(rawData).length;
  return 0;
}

/**
 * Live read-only probe across VYNDI OS signed bridge (env.VYNDI).
 * Fails closed to HOLD per domain when binding/signer/route is unavailable.
 */
export async function probeVyndiOsBridge(env, {
  limit = 20,
  bridgeFactory = createVyndiReadBridgeClient,
  storeFactory = (e) => createSupabaseControlStore(resolveDurableControlConfig(e)),
} = {}) {
  const checkedAt = new Date().toISOString();
  if (!env?.VYNDI || typeof env.VYNDI.fetch !== 'function') {
    const domains = {};
    for (const d of FEDERATED_VYNDI_DOMAINS) {
      domains[d.key] = {
        status: 'HOLD',
        system: d.system,
        label: d.label,
        actionType: d.actionType,
        reason: 'VYNDI_SERVICE_BINDING_UNAVAILABLE',
        recordCount: 0,
      };
    }
    return {
      status: 'HOLD_BINDING_UNAVAILABLE',
      bridgeProtocol: 'vaos-vyndi-bridge.v2',
      checkedAt,
      observedCount: 0,
      totalDomains: FEDERATED_VYNDI_DOMAINS.length,
      readOnly: true,
      productionWriteAuthorized: false,
      fabricatedRecords: 0,
      domains,
    };
  }

  let client;
  try {
    client = bridgeFactory({ signer: storeFactory(env), serviceBinding: env.VYNDI });
  } catch (err) {
    const domains = {};
    for (const d of FEDERATED_VYNDI_DOMAINS) {
      domains[d.key] = {
        status: 'HOLD',
        system: d.system,
        label: d.label,
        actionType: d.actionType,
        reason: 'VYNDI_BRIDGE_SIGNER_UNAVAILABLE',
        recordCount: 0,
      };
    }
    return {
      status: 'HOLD_SIGNER_UNAVAILABLE',
      bridgeProtocol: 'vaos-vyndi-bridge.v2',
      checkedAt,
      observedCount: 0,
      totalDomains: FEDERATED_VYNDI_DOMAINS.length,
      readOnly: true,
      productionWriteAuthorized: false,
      fabricatedRecords: 0,
      error: err?.message || 'Signer unavailable',
      domains,
    };
  }

  const nowDate = new Date();
  const toDay = nowDate.toISOString().slice(0, 10);
  const fromDay = new Date(nowDate.getTime() - 30 * 86400000).toISOString().slice(0, 10);

  const settled = await Promise.allSettled(
    FEDERATED_VYNDI_DOMAINS.map((d) => {
      const basePayload = { missionId: `founder:it18a-federation:${d.key}`, limit };
      const payload = d.actionType === 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI'
        ? { ...basePayload, from: fromDay, to: toDay, employeeId: 'all', offset: 0, executiveOnly: true }
        : basePayload;
      return client.execute({
        id: crypto.randomUUID(),
        intentId: crypto.randomUUID(),
        actionType: d.actionType,
        payload,
      });
    }),
  );

  const domains = {};
  let observedCount = 0;
  for (let i = 0; i < FEDERATED_VYNDI_DOMAINS.length; i++) {
    const meta = FEDERATED_VYNDI_DOMAINS[i];
    const outcome = settled[i];
    const value = outcome.status === 'fulfilled' ? outcome.value : null;
    const expected = getVyndiBridgeRoute(meta.actionType);

    if (
      value?.readOnly === true &&
      value.effectClass === 'read' &&
      value.actionType === meta.actionType &&
      value.sourceAuthority === expected?.authority &&
      value.actionAuthorized === false &&
      value.productionWriteAuthorized === false &&
      typeof value.bodySha256 === 'string' &&
      /^[a-f0-9]{64}$/.test(value.bodySha256) &&
      value.data &&
      typeof value.data === 'object'
    ) {
      observedCount++;
      domains[meta.key] = {
        status: 'OBSERVED',
        system: meta.system,
        label: meta.label,
        actionType: meta.actionType,
        sourceAuthority: value.sourceAuthority,
        sourceReceiptChecked: Boolean(value.sourceReceiptChecked),
        bodySha256: value.bodySha256,
        recordCount: countPayloadRecords(value.data),
        data: value.data,
      };
    } else {
      const reason =
        outcome.status === 'rejected'
          ? (outcome.reason?.code || outcome.reason?.message || 'BRIDGE_CALL_FAILED')
          : 'BRIDGE_CONTRACT_UNVERIFIED';
      domains[meta.key] = {
        status: 'HOLD',
        system: meta.system,
        label: meta.label,
        actionType: meta.actionType,
        reason: String(reason).slice(0, 120),
        recordCount: 0,
      };
    }
  }

  return {
    status: observedCount === FEDERATED_VYNDI_DOMAINS.length
      ? 'CONNECTED_FULL'
      : observedCount > 0
        ? 'CONNECTED_PARTIAL'
        : 'HOLD_NO_OBSERVED_DOMAINS',
    bridgeProtocol: 'vaos-vyndi-bridge.v2',
    checkedAt,
    observedCount,
    totalDomains: FEDERATED_VYNDI_DOMAINS.length,
    readOnly: true,
    productionWriteAuthorized: false,
    fabricatedRecords: 0,
    domains,
  };
}

/**
 * IT18C: Full 15/15 VYNDI OS signed read bridge probe.
 * Covers all 7 core IT18A domains + 8 Finance/Commercial/Procurement/People/Governance/Schedule domains.
 * Fails closed per domain; zero fabricated actuals, zero autonomous writes.
 */
export async function probeFullVyndiOsBridge(env, {
  limit = 20,
  projectId = 'VYNDI-MASTER-PROGRAM',
  bridgeFactory = createVyndiReadBridgeClient,
  storeFactory = (e) => createSupabaseControlStore(resolveDurableControlConfig(e)),
} = {}) {
  const checkedAt = new Date().toISOString();
  const coreKeys = new Set(FEDERATED_VYNDI_DOMAINS.map((d) => d.key));
  const makeHold = (reason, status, extra = {}) => {
    const domains = {};
    for (const d of ALL_VYNDI_READ_DOMAINS) {
      domains[d.key] = {
        status: 'HOLD',
        system: d.system,
        label: d.label,
        actionType: d.actionType,
        reason,
        recordCount: 0,
      };
    }
    return {
      status,
      bridgeProtocol: 'vaos-vyndi-bridge.v2',
      checkedAt,
      observedCount: 0,
      totalDomains: ALL_VYNDI_READ_DOMAINS.length,
      coreObservedCount: 0,
      coreTotalDomains: FEDERATED_VYNDI_DOMAINS.length,
      extendedObservedCount: 0,
      extendedTotalDomains: EXTENDED_VYNDI_DOMAINS.length,
      readOnly: true,
      productionWriteAuthorized: false,
      fabricatedRecords: 0,
      ...extra,
      domains,
    };
  };

  if (!env?.VYNDI || typeof env.VYNDI.fetch !== 'function') {
    return makeHold('VYNDI_SERVICE_BINDING_UNAVAILABLE', 'HOLD_BINDING_UNAVAILABLE');
  }

  let client;
  try {
    client = bridgeFactory({ signer: storeFactory(env), serviceBinding: env.VYNDI });
  } catch (err) {
    return makeHold('VYNDI_BRIDGE_SIGNER_UNAVAILABLE', 'HOLD_SIGNER_UNAVAILABLE', { error: err?.message || 'Signer unavailable' });
  }

  const nowDate = new Date();
  const toDay = nowDate.toISOString().slice(0, 10);
  const from30Day = new Date(nowDate.getTime() - 30 * 86400000).toISOString().slice(0, 10);
  const from365Day = new Date(nowDate.getTime() - 365 * 86400000).toISOString().slice(0, 10);

  const settled = await Promise.allSettled(
    ALL_VYNDI_READ_DOMAINS.map((d) => {
      const basePayload = { missionId: `founder:it18c-full-bridge:${d.key}`, limit };
      let payload = basePayload;
      if (d.actionType === 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI') {
        payload = { ...basePayload, from: from30Day, to: toDay, employeeId: 'all', offset: 0, executiveOnly: true };
      } else if (d.actionType === 'FINANCE.OBSERVE_STATEMENTS') {
        payload = { ...basePayload, fromDate: from365Day, toDate: toDay };
      } else if (d.actionType === 'PROJECT.OBSERVE_SCHEDULE') {
        payload = { ...basePayload, projectId };
      }
      return client.execute({
        id: crypto.randomUUID(),
        intentId: crypto.randomUUID(),
        actionType: d.actionType,
        payload,
      });
    }),
  );

  const domains = {};
  let observedCount = 0;
  let coreObservedCount = 0;
  let extendedObservedCount = 0;

  for (let i = 0; i < ALL_VYNDI_READ_DOMAINS.length; i++) {
    const meta = ALL_VYNDI_READ_DOMAINS[i];
    const outcome = settled[i];
    const value = outcome.status === 'fulfilled' ? outcome.value : null;
    const expected = getVyndiBridgeRoute(meta.actionType);

    if (
      value?.readOnly === true &&
      value.effectClass === 'read' &&
      value.actionType === meta.actionType &&
      value.sourceAuthority === expected?.authority &&
      value.actionAuthorized === false &&
      value.productionWriteAuthorized === false &&
      typeof value.bodySha256 === 'string' &&
      /^[a-f0-9]{64}$/.test(value.bodySha256) &&
      value.data &&
      typeof value.data === 'object'
    ) {
      observedCount++;
      if (coreKeys.has(meta.key)) coreObservedCount++;
      else extendedObservedCount++;
      let recCount = countPayloadRecords(value.data);
      if (Array.isArray(value.data.ledger)) recCount = value.data.ledger.length + (Array.isArray(value.data.journals) ? value.data.journals.length : 0);
      else if (Array.isArray(value.data.people)) recCount = value.data.people.length;
      else if (Array.isArray(value.data.tasks)) recCount = value.data.tasks.length;
      domains[meta.key] = {
        status: 'OBSERVED',
        system: meta.system,
        label: meta.label,
        actionType: meta.actionType,
        sourceAuthority: value.sourceAuthority,
        sourceReceiptChecked: Boolean(value.sourceReceiptChecked),
        bodySha256: value.bodySha256,
        recordCount: recCount,
        data: value.data,
      };
    } else {
      const reason =
        outcome.status === 'rejected'
          ? (outcome.reason?.code || outcome.reason?.message || 'BRIDGE_CALL_FAILED')
          : 'BRIDGE_CONTRACT_UNVERIFIED';
      domains[meta.key] = {
        status: 'HOLD',
        system: meta.system,
        label: meta.label,
        actionType: meta.actionType,
        reason: String(reason).slice(0, 120),
        recordCount: 0,
      };
    }
  }

  return {
    status: observedCount === ALL_VYNDI_READ_DOMAINS.length
      ? 'CONNECTED_FULL_15'
      : coreObservedCount === FEDERATED_VYNDI_DOMAINS.length
        ? 'CONNECTED_FULL_CORE_PLUS_EXTENDED'
        : observedCount > 0
          ? 'CONNECTED_PARTIAL'
          : 'HOLD_NO_OBSERVED_DOMAINS',
    bridgeProtocol: 'vaos-vyndi-bridge.v2',
    checkedAt,
    observedCount,
    totalDomains: ALL_VYNDI_READ_DOMAINS.length,
    coreObservedCount,
    coreTotalDomains: FEDERATED_VYNDI_DOMAINS.length,
    extendedObservedCount,
    extendedTotalDomains: EXTENDED_VYNDI_DOMAINS.length,
    readOnly: true,
    productionWriteAuthorized: false,
    fabricatedRecords: 0,
    domains,
  };
}

/**
 * Live VEDM GitHub check (optional if VAOS_FEDERATED_GITHUB_TOKEN is set).
 * Always fails closed without fabricating repository contents.
 */
export async function probeVedmGithubAuthority(env, { fetchImpl = globalThis.fetch } = {}) {
  const token = env?.VAOS_FEDERATED_GITHUB_TOKEN || '';
  if (!token || typeof fetchImpl !== 'function') {
    return {
      status: 'HOLD_GITHUB_TOKEN_UNCONFIGURED',
      liveGithubVerified: false,
      sources: VEDM_REPOSITORY_SOURCES,
      note: 'VAOS_FEDERATED_GITHUB_TOKEN not set; using live VYNDI OS VEDM authority graph + frozen V28 CAD manifest.',
    };
  }
  try {
    const src = VEDM_REPOSITORY_SOURCES[0];
    const resp = await fetchImpl(
      `https://api.github.com/repos/${src.repo}/contents/${src.path}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github.v3.raw',
          'User-Agent': 'VAOS-V9-IT18A-Federation',
        },
      },
    );
    if (!resp.ok) {
      return {
        status: 'HOLD_GITHUB_HTTP_ERROR',
        httpStatus: resp.status,
        liveGithubVerified: false,
        sources: VEDM_REPOSITORY_SOURCES,
      };
    }
    const markdown = await resp.text();
    const parsed = parseVedmAuthority(markdown);
    return {
      status: 'LIVE_GITHUB_VERIFIED',
      liveGithubVerified: true,
      repo: src.repo,
      path: src.path,
      parsedAuthority: parsed,
      sources: VEDM_REPOSITORY_SOURCES,
    };
  } catch (err) {
    return {
      status: 'HOLD_GITHUB_FETCH_FAILED',
      liveGithubVerified: false,
      error: err?.message || 'Fetch error',
      sources: VEDM_REPOSITORY_SOURCES,
    };
  }
}

export async function buildFederatedEngineeringSummary(env, opts = {}) {
  const [{ state, backend }, vyndiBridge, vedmGithub] = await Promise.all([
    loadFederationState(env),
    probeVyndiOsBridge(env, opts),
    probeVedmGithubAuthority(env, opts),
  ]);

  const vedmGraphDomain = vyndiBridge.domains.vedmGraph;
  const engConfigDomain = vyndiBridge.domains.engineeringConfig;
  const vedmLive = vedmGraphDomain?.status === 'OBSERVED' || vedmGithub.liveGithubVerified === true;

  return {
    schemaVersion: 'VAOS_V9_IT18A_FEDERATED_ENGINEERING_OS_V1',
    generatedAt: new Date().toISOString(),
    enterprise: ENTERPRISE_IDENTITY,
    governance: {
      readOnlyBridge: true,
      v28CadReadOnly: true,
      productionWriteAuthorized: false,
      businessEffectsExecuted: false,
      fabricatedRecords: 0,
      factoryTwinStatus: 'IN_PROGRESS',
      factoryTwinBlocking: false,
    },
    systems: {
      vedm: {
        status: vedmLive ? 'CONNECTED_READ_ONLY' : 'BASELINE_MANIFEST_WITH_HOLD',
        repository: 'vayu-shastr/veloxis-engineering-design-manual',
        vyndiVedmGraphStatus: vedmGraphDomain?.status || 'HOLD',
        vyndiVedmNodeCount: Array.isArray(vedmGraphDomain?.data?.nodes) ? vedmGraphDomain.data.nodes.length : 0,
        vyndiVedmEdgeCount: Array.isArray(vedmGraphDomain?.data?.edges) ? vedmGraphDomain.data.edges.length : 0,
        vyndiVedmReleaseReady: Boolean(vedmGraphDomain?.data?.releaseReady),
        vyndiVedmBlockingGates: Array.isArray(vedmGraphDomain?.data?.blockingGateIds)
          ? vedmGraphDomain.data.blockingGateIds
          : [],
        engineeringConfigStatus: engConfigDomain?.status || 'HOLD',
        githubLiveCheck: vedmGithub,
        v28Baseline: V28_BASELINE_SUMMARY,
      },
      veloxisDesignStudio: {
        status: 'ACTIVE_NATIVE_WORKBENCH',
        ...VELOXIS_STUDIO_CATALOG,
        viewCount: VELOXIS_STUDIO_CATALOG.views.length,
        componentSlotCount: VELOXIS_STUDIO_CATALOG.componentSlots.length,
        v28Baseline: V28_BASELINE_SUMMARY,
      },
      vyndiOs: {
        status: vyndiBridge.status,
        bridgeProtocol: vyndiBridge.bridgeProtocol,
        observedCount: vyndiBridge.observedCount,
        totalDomains: vyndiBridge.totalDomains,
        checkedAt: vyndiBridge.checkedAt,
        domains: Object.fromEntries(
          Object.entries(vyndiBridge.domains).map(([k, v]) => [
            k,
            {
              status: v.status,
              system: v.system,
              label: v.label,
              actionType: v.actionType,
              recordCount: v.recordCount,
              sourceAuthority: v.sourceAuthority || null,
              bodySha256: v.bodySha256 || null,
              reason: v.reason || null,
            },
          ]),
        ),
      },
      factoryTwin: {
        status: 'IN_PROGRESS',
        blocking: false,
        note: ENTERPRISE_IDENTITY.factoryTwinNote,
      },
    },
    persistence: {
      backend,
      handoffsCount: state.handoffs.length,
      syncRunsCount: state.syncRuns.length,
    },
    handoffs: state.handoffs.slice(-10),
    syncRuns: state.syncRuns.slice(-10),
  };
}

export async function recordDesignStudioHandoff(env, input = {}) {
  const studioView = assertSafeFederationText(input.studioView || 'cad', 'studioView');
  const validView = VELOXIS_STUDIO_CATALOG.views.find((v) => v.id === studioView);
  if (!validView) {
    const err = new Error(`Unsupported Veloxis Design Studio view: ${studioView}`);
    err.status = 422;
    err.code = 'INVALID_STUDIO_VIEW';
    throw err;
  }
  const componentSlot = input.componentSlot
    ? assertSafeFederationText(input.componentSlot, 'componentSlot')
    : 'frame';
  if (!VELOXIS_STUDIO_CATALOG.componentSlots.includes(componentSlot)) {
    const err = new Error(`Unsupported component slot: ${componentSlot}`);
    err.status = 422;
    err.code = 'INVALID_COMPONENT_SLOT';
    throw err;
  }
  const title = assertSafeFederationText(input.title || '', 'title');
  if (title.length < 3 || title.length > 160) {
    const err = new Error('title must be between 3 and 160 characters');
    err.status = 422;
    err.code = 'INVALID_TITLE';
    throw err;
  }
  const notes = assertSafeFederationText(input.notes || '', 'notes');
  const marker = input.marker ? assertSafeFederationText(input.marker, 'marker') : null;
  const vedmRef = assertSafeFederationText(input.vedmRef || 'V28-BASELINE-READ-ONLY', 'vedmRef');

  const { state } = await loadFederationState(env);
  const record = {
    id: `VELOXIS-HANDOFF-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
    createdAt: new Date().toISOString(),
    marker,
    studioView: validView.id,
    studioUrl: validView.url,
    componentSlot,
    vedmRef,
    title,
    notes,
    v28CadProtected: true,
    factoryTwinStatus: 'IN_PROGRESS',
    status: 'DRAFT_PENDING_FOUNDER_AND_ENGINEERING_REVIEW',
    businessEffectsExecuted: false,
    productionWriteAuthorized: false,
  };
  state.handoffs.push(record);
  const backend = await saveFederationState(env, state);
  return { record, backend, totalHandoffs: state.handoffs.length };
}

export async function runFederatedSyncSnapshot(env, input = {}, opts = {}) {
  const marker = input.marker ? assertSafeFederationText(input.marker, 'marker') : null;
  const scope = assertSafeFederationText(input.scope || 'VEDM_VELOXIS_VYNDI', 'scope');
  const vyndiBridge = await probeVyndiOsBridge(env, opts);
  const { state } = await loadFederationState(env);

  const run = {
    id: `FED-SYNC-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`,
    executedAt: new Date().toISOString(),
    marker,
    scope,
    vyndiStatus: vyndiBridge.status,
    observedDomains: vyndiBridge.observedCount,
    totalDomains: vyndiBridge.totalDomains,
    factoryTwinStatus: 'IN_PROGRESS',
    readOnly: true,
    businessEffectsExecuted: false,
    fabricatedRecords: 0,
  };
  state.syncRuns.push(run);
  const backend = await saveFederationState(env, state);
  return { run, backend, totalSyncRuns: state.syncRuns.length };
}

export async function deleteFederationMarkerRecords(env, marker) {
  const clean = assertSafeFederationText(marker || '', 'marker');
  if (!clean || clean.length < 4) {
    const err = new Error('Valid marker (>= 4 chars) required for cleanup.');
    err.status = 422;
    err.code = 'INVALID_MARKER';
    throw err;
  }
  const { state } = await loadFederationState(env);
  const beforeHandoffs = state.handoffs.length;
  const beforeSyncRuns = state.syncRuns.length;
  state.handoffs = state.handoffs.filter((h) => h.marker !== clean);
  state.syncRuns = state.syncRuns.filter((r) => r.marker !== clean);
  const backend = await saveFederationState(env, state);
  return {
    marker: clean,
    backend,
    deletedHandoffs: beforeHandoffs - state.handoffs.length,
    deletedSyncRuns: beforeSyncRuns - state.syncRuns.length,
  };
}
