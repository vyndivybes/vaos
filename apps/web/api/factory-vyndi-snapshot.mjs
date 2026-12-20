import { parseCookies, SESSION_COOKIE, verifySessionToken } from '../lib/auth.mjs';
import { apiError } from '../lib/api-contracts.mjs';
import { createSupabaseControlStore } from '../../../platform/persistence/supabase-store.mjs';
import { resolveDurableControlConfig } from '../lib/durable-control-provider.mjs';
import {
  createVyndiReadBridgeClient, describeVyndiReadEvidence, readCommitSha,
} from '../../../platform/execution/vyndi-read-bridge-client.mjs';

import {getVyndiBridgeRoute} from '../../../packages/contracts/vyndi-write-bridge.mjs';
const FOUNDER = 'shyamsundhar1982@gmail.com';
const storeOf = (env) => createSupabaseControlStore(resolveDurableControlConfig(env));

export const FACTORY_VYNDI_DOMAINS = Object.freeze([
  Object.freeze({ key: 'wip', actionType: 'PRODUCTION.OBSERVE_WIP', label: 'Production job cards & WIP' }),
  Object.freeze({ key: 'inventory', actionType: 'INVENTORY.OBSERVE_STOCK', label: 'Store 01 & prepreg inventory' }),
  Object.freeze({ key: 'shortages', actionType: 'PROCUREMENT.OBSERVE_SHORTAGE', label: 'Configured BOM shortages' }),
  Object.freeze({ key: 'engineering', actionType: 'ENGINEERING.OBSERVE_CONFIGURATION', label: 'Engineering baselines & ECOs' }),
  Object.freeze({ key: 'maintenance', actionType: 'MAINTENANCE.OBSERVE_ASSET', label: 'Equipment & maintenance work orders' }),
  Object.freeze({ key: 'vedm', actionType: 'KNOWLEDGE.OBSERVE_VEDM_GRAPH', label: 'VEDM engineering authority graph' }),
]);

/**
 * Wave 2 — Founder-scoped read-only VYNDI OS Factory Digital Thread aggregator.
 * Queries commissioned READ_READY routes over vaos-vyndi-bridge.v2 (P-256 signed).
 * Never fabricates missing domains and never claims physical PLC/sensor actuation.
 */
export function createFactoryVyndiSnapshotHandler({
  getStore = storeOf,
  sessionVerifier = verifySessionToken,
  bridgeFactory = createVyndiReadBridgeClient,
  now = () => new Date().toISOString(),
} = {}) {
  return async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return res.status(405).json(apiError('METHOD_NOT_ALLOWED', 'GET required'));
    }

    const session = sessionVerifier(parseCookies(req.headers?.cookie || '')[SESSION_COOKIE]);
    if (!session) return res.status(401).json(apiError('UNAUTHENTICATED', 'Sign in required'));
    if (session.email !== FOUNDER) return res.status(403).json(apiError('FOUNDER_ONLY', 'Founder identity required'));

    const params = new URL(req.url).searchParams;
    if ([...params.keys()].some((k) => k !== 'limit' || params.getAll(k).length !== 1)) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'Only optional single limit parameter is permitted'));
    }
    const rawLimit = params.get('limit') ?? '25';
    if (!/^\d+$/.test(rawLimit)) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'limit must be an integer between 1 and 50'));
    }
    const limit = Number(rawLimit);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
      return res.status(422).json(apiError('VALIDATION_ERROR', 'limit must be between 1 and 50'));
    }

    if (!req.env?.VYNDI || typeof req.env.VYNDI.fetch !== 'function') {
      return res.status(503).json(apiError(
        'VYNDI_FACTORY_BRIDGE_HOLD',
        'Signed VYNDI OS service binding is unavailable; Factory Twin stays on explicit HOLD/SCENARIO.',
      ));
    }

    let client;
    try {
      client = bridgeFactory({ signer: getStore(req.env), serviceBinding: req.env.VYNDI });
    } catch {
      return res.status(503).json(apiError(
        'VYNDI_FACTORY_SIGNER_HOLD',
        'Bridge signer configuration unavailable; no unverified factory data returned.',
      ));
    }

    const settled = await Promise.allSettled(
      FACTORY_VYNDI_DOMAINS.map((d) =>
        client.execute({
          id: crypto.randomUUID(),
          intentId: crypto.randomUUID(),
          actionType: d.actionType,
          payload: { missionId: `founder:factory-twin:${d.key}`, limit },
        })),
    );

    const domains = {};
    let observedCount = 0;
    for (let i = 0; i < FACTORY_VYNDI_DOMAINS.length; i++) {
      const meta = FACTORY_VYNDI_DOMAINS[i];
      const outcome = settled[i];
      const value=outcome.status==='fulfilled'?outcome.value:null;
      const expected=getVyndiBridgeRoute(meta.actionType);
      if(value?.readOnly===true&&value.effectClass==='read'&&value.actionType===meta.actionType&&
         value.sourceAuthority===expected?.authority&&value.actionAuthorized===false&&
         value.productionWriteAuthorized===false&&value.sourceCompletenessVerified===false&&
         typeof value.bodySha256==='string'&&/^[a-f0-9]{64}$/.test(value.bodySha256)&&
         value.data&&typeof value.data==='object') {
        observedCount++;
        const rawData = outcome.value.data;
        const recordCount = Array.isArray(rawData)
          ? rawData.length
          : Array.isArray(rawData?.items)
            ? rawData.items.length
            : Array.isArray(rawData?.records)
              ? rawData.records.length
              : rawData && typeof rawData === 'object'
                ? Object.keys(rawData).length
                : 0;
        domains[meta.key] = {
          status: 'OBSERVED',
          label: meta.label,
          actionType: meta.actionType,
          sourceAuthority: outcome.value.sourceAuthority,
          sourceReceiptChecked: Boolean(outcome.value.sourceReceiptChecked),
          bodySha256: outcome.value.bodySha256,
          ...await describeVyndiReadEvidence(value),
          recordCount,
          data: rawData,
        };
      } else {
        domains[meta.key] = {
          status: 'HOLD',
          label: meta.label,
          actionType: meta.actionType,
          reason: outcome.status === 'rejected' && typeof outcome.reason?.code === 'string'
            ? outcome.reason.code
            : 'UPSTREAM_DOMAIN_HOLD',
          recordCount: null,
          observedAt: null,
          vyndiCommitSha: null,
          evidenceSha256: null,
          evidenceBasis: null,
          data: null,
        };
      }
    }

    const domainReads = Object.values(domains);
    const revisions = new Set(domainReads.map(domain => domain.vyndiCommitSha));
    return res.status(200).json({
      data: {
        schemaVersion: 'VAOS_FACTORY_VYNDI_SNAPSHOT_V1',
        checkedAt: now(),
        observedAt: domainReads.every(domain => domain.observedAt)
          ? domainReads.map(domain => domain.observedAt).sort()[0] : null,
        vaosCommitSha: readCommitSha(req.env.VAOS_AI_VERSION_METADATA?.tag),
        vyndiCommitSha: revisions.size === 1 ? domainReads[0].vyndiCommitSha : null,
        authority: 'VYNDI_OS_SIGNED_READ_BRIDGE',
        readOnly: true,
        physicalPlcTelemetryVerified: false,
        productionWriteAuthorized: false,
        observedDomains: observedCount,
        totalDomains: FACTORY_VYNDI_DOMAINS.length,
        overallStatus: observedCount === FACTORY_VYNDI_DOMAINS.length
          ? 'OBSERVED'
          : observedCount > 0
            ? 'PARTIAL_OBSERVED'
            : 'HOLD',
        domains,
      },
    });
  };
}

export default createFactoryVyndiSnapshotHandler();
