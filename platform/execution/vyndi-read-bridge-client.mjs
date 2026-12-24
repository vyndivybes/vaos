import {checkVyndiSourceReceipt} from './vyndi-source-receipt.mjs';
import { getVyndiBridgeRoute } from '../../packages/contracts/vyndi-write-bridge.mjs';

export const VYNDI_BRIDGE_KEY_ID = 'vyndi-primary-p256-v1';
export const VYNDI_BRIDGE_PROTOCOL_VERSION = 'vaos-vyndi-bridge.v2';
export const VYNDI_BRIDGE_SERVICE_IDENTITY = 'vaos';
export const VYNDI_BRIDGE_AUDIENCE = 'vyndi-os';
export const VYNDI_BRIDGE_METHOD = 'POST';
export const VYNDI_BRIDGE_PATH = '/api/vaos/bridge';
export const VYNDI_BRIDGE_READ_PURPOSE = 'read-observe';

function terminalError(code, message = code) {
  const error = new Error(message);
  error.code = code;
  error.retryable = false;
  return error;
}

function bytesToHex(buffer) {
  return Array.from(new Uint8Array(buffer), (value) => value.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(value) {
  return bytesToHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

export function readCommitSha(value) {
  return typeof value === 'string' && /^[a-f0-9]{40}$/.test(value) ? value : null;
}

export async function describeVyndiReadEvidence(read) {
  const timestamp = read.sourceReceiptChecked ? read.data.asOf : read.data.observedAt;
  const parsed = typeof timestamp === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(timestamp)
    ? Date.parse(timestamp) : NaN;
  const normalized = Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  const observedAt = normalized && normalized === timestamp.replace(
    /(?:\.(\d{1,3}))?Z$/, (_, fraction) => `.${(fraction ?? '').padEnd(3, '0')}Z`,
  ) ? normalized : null;
  return {
    observedAt,
    vyndiCommitSha: readCommitSha(read.vyndiCommitSha),
    evidenceSha256: await sha256Hex(JSON.stringify(read.data)),
    evidenceBasis: 'VAOS_SHA256_OF_VYNDI_READ_DATA_JSON',
  };
}

export function canonicalBridgeSignatureInput({ timestamp, nonce, bodySha256 }) {
  return `${timestamp}\n${nonce}\n${bodySha256}`;
}

export function createVyndiReadBridgeClient({
  signer,
  serviceBinding,
  now = () => Date.now(),
  nonce = () => crypto.randomUUID().replace(/-/g, ''),
} = {}) {
  if (!signer || typeof signer.signVyndiBridgeRequest !== 'function') {
    throw terminalError('VYNDI_BRIDGE_SIGNER_REQUIRED');
  }
  if (!serviceBinding || typeof serviceBinding.fetch !== 'function') {
    throw terminalError('VYNDI_SERVICE_BINDING_REQUIRED');
  }

  return Object.freeze({
    async execute(job) {
      const route = getVyndiBridgeRoute(job?.actionType);
      if (!route || route.effectClass !== 'read' || route.executionEnabled !== true) {
        throw terminalError('VYNDI_READ_ROUTE_NOT_COMMISSIONED');
      }

      const body = JSON.stringify({
        protocolVersion: VYNDI_BRIDGE_PROTOCOL_VERSION,
        serviceIdentity: VYNDI_BRIDGE_SERVICE_IDENTITY,
        audience: VYNDI_BRIDGE_AUDIENCE,
        method: VYNDI_BRIDGE_METHOD,
        path: VYNDI_BRIDGE_PATH,
        purpose: VYNDI_BRIDGE_READ_PURPOSE,
        actionType: job.actionType,
        employeeId: route.employeeId,
        intentId: job.intentId,
        executionJobId: job.id,
        approvalId: null,
        missionId: String(job.payload?.missionId || `ad-hoc:${job.intentId}`),
        input: {
          limit: Number.isInteger(job.payload?.limit) ? job.payload.limit : 50,
          ...(job.actionType === 'ORCHESTRATOR.OBSERVE_ENTERPRISE_BI'
            ? {
              employeeId: job.payload?.employeeId ?? 'all',
              ...(job.payload?.primaryOnly===true?{primaryOnly:true}:{}),
              ...(job.payload?.executiveOnly===true?{executiveOnly:true}:{}),
              ...(job.payload?.crm===true?{crm:true}:{}),
              from: job.payload?.from,
              to: job.payload?.to,
              offset: Number.isInteger(job.payload?.offset) ? job.payload.offset : 0,
              ...(job.payload?.sourceTable?{sourceTable:job.payload.sourceTable}:{}),
            } : {}),
          ...(job.actionType === 'PROJECT.OBSERVE_SCHEDULE'
            ? { projectId: job.payload?.projectId } : {}),
          ...(job.actionType === 'FINANCE.OBSERVE_STATEMENTS'
            ? { fromDate: job.payload?.fromDate, toDate: job.payload?.toDate } : {}),
        },
      });
      const timestamp = String(now());
      const requestNonce = nonce();
      const bodySha256 = await sha256Hex(body);
      const canonical = canonicalBridgeSignatureInput({
        timestamp,
        nonce: requestNonce,
        bodySha256,
      });

      const signed = await signer.signVyndiBridgeRequest({
        keyId: VYNDI_BRIDGE_KEY_ID,
        canonical,
      });
      if (!signed || signed.keyId !== VYNDI_BRIDGE_KEY_ID || typeof signed.signature !== 'string') {
        throw terminalError('VYNDI_BRIDGE_SIGNATURE_UNAVAILABLE');
      }

      const response = await serviceBinding.fetch(`https://vyndi.service${VYNDI_BRIDGE_PATH}`, {
        method: VYNDI_BRIDGE_METHOD,
        headers: {
          'content-type': 'application/json',
          'cache-control': 'no-store',
          'x-vaos-key-id': signed.keyId,
          'x-vaos-timestamp': timestamp,
          'x-vaos-nonce': requestNonce,
          'x-vaos-body-sha256': bodySha256,
          'x-vaos-signature': signed.signature,
        },
        body,
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        // Authoritative VYNDI source isolation gate: terminal, retrying cannot
        // repair multi-venture aggregation and must never dispatch business work.
        if(response.status===409 && payload?.error==='source_venture_scope_unverified'){
          const error=terminalError('VYNDI_BRIDGE_SOURCE_VENTURE_SCOPE_UNVERIFIED');
          error.upstreamHttpStatus=409;
          throw error;
        }
        // A specifically admitted WIP lineage denial needs independent source disposition, never replay.
        if(job.actionType==='PRODUCTION.OBSERVE_WIP' && response.status===409 && payload?.error==='source_wip_provenance_unverified'){
          const error=terminalError('VYNDI_BRIDGE_WIP_PROVENANCE_UNVERIFIED');
          error.upstreamHttpStatus=409;
          throw error;
        }
        // Do not persist or propagate untrusted upstream error strings. Numeric
        // HTTP status is sufficient to distinguish temporary DB/bootstrap
        // faults from authentication and source-authority denials.
        const error=terminalError('VYNDI_BRIDGE_READ_FAILED');
        error.retryable=response.status>=500 && response.status<=599;
        error.upstreamHttpStatus=response.status;
        throw error;
      }
      if (!payload || payload.ok !== true || payload.readOnly !== true) {
        throw terminalError('VYNDI_BRIDGE_RESPONSE_INVALID');
      }
      if (payload.actionType !== job.actionType || payload.sourceAuthority !== route.authority) {
        throw terminalError('VYNDI_BRIDGE_AUTHORITY_MISMATCH');
      }
      if (payload.effectClass !== undefined && payload.effectClass !== 'read') {
        throw terminalError('VYNDI_BRIDGE_RESPONSE_INVALID');
      }
      // The authenticated service binding carries the response, but a response
      // must still belong to this exact signed request before data is admitted.
      // Echo correlation is not an independent VYNDI response signature.
      if(payload.protocolVersion!==VYNDI_BRIDGE_PROTOCOL_VERSION||
         payload.nonce!==requestNonce||payload.bodySha256!==bodySha256||
         payload.effectClass!=='read'){
        throw terminalError('VYNDI_BRIDGE_RESPONSE_CORRELATION_INVALID');
      }
      const sourceReceiptChecked=await checkVyndiSourceReceipt(job.actionType,payload.data);

      return Object.freeze({
        readOnly:true,effectClass:'read',sourceReceiptChecked,
        sourceCompletenessVerified:false,actionAuthorized:false,productionWriteAuthorized:false,
        actionType: job.actionType,
        employeeId: route.employeeId,
        sourceAuthority: route.authority,
        nonce: requestNonce,
        requestTimestamp: timestamp,
        bodySha256,
        vyndiCommitSha: readCommitSha(payload.vyndiCommitSha),
        data: payload.data,
      });
    },
  });
}
