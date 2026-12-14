/** Independent second signed source read for the narrow Production WIP capability.
 * This is an independent source readback, not a separate human approval.
 */
const fail = (code) => { const error=new Error(code); error.code=code; error.retryable=false; throw error; };
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
async function digestText(value) {
  const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
export async function verifyProductionWipReadback({ bridge, job, observed } = {}) {
  const validNonce = nonce => typeof nonce==='string' && /^[A-Za-z0-9_-]{16,160}$/.test(nonce);
  const validSignedRequest = read => validNonce(read?.nonce)
    && typeof read?.requestTimestamp==='string' && /^\d{13}$/.test(read.requestTimestamp)
    && typeof read?.bodySha256==='string' && /^[a-f0-9]{64}$/.test(read.bodySha256);
  if(job?.actionType!=='PRODUCTION.OBSERVE_WIP'||observed?.actionType!==job.actionType||!Array.isArray(observed?.data?.records)
     ||observed.sourceAuthority!=='getProductionJobCards') fail('PRODUCTION_READBACK_SOURCE_INVALID');
  if(!validSignedRequest(observed)) fail('PRODUCTION_READBACK_SIGNED_REQUEST_INVALID');
  if(typeof bridge?.execute!=='function') fail('PRODUCTION_READBACK_BRIDGE_MISSING');
  const independent = await bridge.execute({...job}); // client generates a fresh signed nonce
  if(!validSignedRequest(independent)) fail('PRODUCTION_READBACK_SIGNED_REQUEST_INVALID');
  if(independent.nonce===observed.nonce||independent.bodySha256!==observed.bodySha256||independent?.actionType!==job.actionType
      ||independent?.sourceAuthority!==observed.sourceAuthority
      ||!Array.isArray(independent?.data?.records)) fail('PRODUCTION_READBACK_INDEPENDENCE_INVALID');
  const sourceContentSha256 = await digest(observed.data);
  const independentContentSha256 = await digest(independent.data);
  if(sourceContentSha256!==independentContentSha256) fail('PRODUCTION_READBACK_CONTENT_MISMATCH');
  const signedReadEvidence=Object.freeze({
    schemaVersion:'VAOS_L5_SIGNED_READ_PAIR_V1',
    firstRead:Object.freeze({timestamp:observed.requestTimestamp,
      nonceSha256:await digestText(observed.nonce),bodySha256:observed.bodySha256}),
    secondRead:Object.freeze({timestamp:independent.requestTimestamp,
      nonceSha256:await digestText(independent.nonce),bodySha256:independent.bodySha256}),
    sourceContentSha256,
  });
  return Object.freeze({ sourceContentSha256, observedRows:observed.data.records.length,
    signedReadEvidence,method:'TWO_SIGNED_SOURCE_READS',verified:true });
}
