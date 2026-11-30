/**
 * Wave 2 — Client-side projection for signed VYNDI OS Factory Digital Thread snapshots
 * and serial/lot/batch queries (/api/factory-vyndi-snapshot & /api/factory-digital-thread).
 * Strictly separates VYNDI OS MES/ERP records from physical machine telemetry and scenario practice.
 */

const DOMAIN_ACTIONS=Object.freeze({
 wip:'PRODUCTION.OBSERVE_WIP',inventory:'INVENTORY.OBSERVE_STOCK',
 shortages:'PROCUREMENT.OBSERVE_SHORTAGE',engineering:'ENGINEERING.OBSERVE_CONFIGURATION',
 maintenance:'MAINTENANCE.OBSERVE_ASSET',vedm:'KNOWLEDGE.OBSERVE_VEDM_GRAPH'
});
const BASE_AUTHORITY = Object.freeze({
  physicalPlcTelemetryVerified: false,
  productionWriteAuthorized: false,
  actuationEnabled: false,
});

export function summarizeVyndiFactorySnapshot(payload) {
  const data = payload?.data ?? payload;
  if (
    !data ||
    data.schemaVersion !== 'VAOS_FACTORY_VYNDI_SNAPSHOT_V1' ||
    data.readOnly !== true ||
    !data.domains ||
    typeof data.domains !== 'object' || Array.isArray(data.domains) ||
    data.physicalPlcTelemetryVerified !== false || data.productionWriteAuthorized !== false ||
    data.authority !== 'VYNDI_OS_SIGNED_READ_BRIDGE' ||
    Object.keys(data.domains).length !== Object.keys(DOMAIN_ACTIONS).length ||
    Object.entries(DOMAIN_ACTIONS).some(([key,action])=>!Object.hasOwn(data.domains,key)||
      data.domains[key]?.actionType!==action||!['OBSERVED','HOLD'].includes(data.domains[key]?.status)||
      (data.domains[key].status==='OBSERVED'&&(!Number.isSafeInteger(data.domains[key].recordCount)||data.domains[key].recordCount<0)))
  ) {
    return Object.freeze({
      status: 'HOLD',
      observedDomains: 0,
      totalDomains: 6,
      checkedAt: null,
      domains: Object.freeze([]),
      ...BASE_AUTHORITY,
      summary: 'HOLD · Signed VYNDI OS factory digital thread snapshot unavailable.',
    });
  }

  const list = Object.entries(data.domains).map(([key, item]) => Object.freeze({
    key,
    label: String(item?.label ?? key),
    status: item?.status === 'OBSERVED' ? 'OBSERVED' : 'HOLD',
    recordCount: typeof item?.recordCount === 'number' ? item.recordCount : null,
    actionType: String(item?.actionType ?? ''),
    reason: item?.status === 'OBSERVED' ? null : String(item?.reason ?? 'HOLD'),
  }));

  const observed = list.filter((d) => d.status === 'OBSERVED').length;
  const status = observed === list.length && list.length > 0
    ? 'OBSERVED'
    : observed > 0
      ? 'PARTIAL_OBSERVED'
      : 'HOLD';

  return Object.freeze({
    status,
    observedDomains: observed,
    totalDomains: list.length,
    checkedAt: typeof data.checkedAt === 'string' ? data.checkedAt : null,
    domains: Object.freeze(list),
    ...BASE_AUTHORITY,
    summary: `${status} · VYNDI OS MES/PLM bridge ${observed}/${list.length} domains observed (read-only; source completeness and PLC telemetry unverified).`,
  });
}

export async function fetchVyndiFactorySnapshot(fetcher = fetch) {
  try {
    const res = await fetcher('/api/factory-vyndi-snapshot?limit=25', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return summarizeVyndiFactorySnapshot(null);
    return summarizeVyndiFactorySnapshot(await res.json());
  } catch {
    return summarizeVyndiFactorySnapshot(null);
  }
}

export async function queryVerifiedFactoryThread({ kind = 'serial', id, mode = 'VERIFIED_LIVE', fetcher = fetch } = {}) {
  if (!['SCENARIO','VERIFIED_LIVE'].includes(mode) || !['serial', 'lot', 'batch'].includes(kind) || typeof id !== 'string' || !/^[A-Z0-9][A-Z0-9_-]{0,63}$/i.test(id.trim())) {
    return Object.freeze({ status: 'HOLD', reason: 'INVALID_QUERY_SELECTOR', frames: Object.freeze([]), ...BASE_AUTHORITY });
  }
  const cleanId = id.trim().toUpperCase();
  const cleanMode = mode === 'SCENARIO' ? 'SCENARIO' : 'VERIFIED_LIVE';
  try {
    const url = `/api/factory-digital-thread?${encodeURIComponent(kind)}=${encodeURIComponent(cleanId)}&mode=${encodeURIComponent(cleanMode)}`;
    const res = await fetcher(url, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return Object.freeze({ status: 'HOLD', reason: `HTTP_${res.status}`, frames: Object.freeze([]), ...BASE_AUTHORITY });
    }
    const body = await res.json();
    const data=body?.data;
    const valid=data?.schemaVersion===1&&data.sourceMode===cleanMode&&
      data.authority===(cleanMode==='SCENARIO'?'VAOS_SCENARIO':'VYNDI_OS')&&
      data.productionWriteAuthorized===false&&typeof data.truncated==='boolean'&&
      Array.isArray(data.frames)&&data.frames.length>0&&data.frames.length<=100&&
      data.frames.every(frame=>frame&&frame.sourceMode===cleanMode&&
        typeof frame.serial==='string'&&typeof frame.lotId==='string'&&typeof frame.stage==='string'&&
        (kind==='serial'?frame.serial===cleanId:kind==='lot'?frame.lotId===cleanId:frame.cureBatch===cleanId)&&
        (cleanMode==='SCENARIO'?frame.physicalFactoryVerified===false:
          frame.physicalFactoryVerified===true&&typeof frame.sourceReceipt==='string'&&frame.sourceReceipt.trim().length>0));
    if(!valid)return Object.freeze({status:'HOLD',reason:'THREAD_READBACK_INVALID',frames:Object.freeze([]),...BASE_AUTHORITY});
    const frames=data.frames;
    return Object.freeze({
      status: cleanMode === 'VERIFIED_LIVE' ? 'OBSERVED' : 'SCENARIO',
      authority: data.authority,
      truncated:data.truncated,sourceCompletenessVerified:false,actionAuthorized:false,
      frames: Object.freeze(frames),
      ...BASE_AUTHORITY,
    });
  } catch {
    return Object.freeze({ status: 'HOLD', reason: 'NETWORK_OR_PARSE_ERROR', frames: Object.freeze([]), ...BASE_AUTHORITY });
  }
}
