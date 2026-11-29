/**
 * Wave 4 — WebCrypto ECDSA P-256 Verifiable Digital Product Passport (DPP) Engine.
 * Signs canonical SHA-256 passport digests and strictly separates SCENARIO_SIGNED_PREVIEW
 * from VERIFIED_RELEASE_PASSPORT (which requires all 7 VYNDI OS + QA release gates).
 */

const AUTHORITY = Object.freeze({
  productionWriteAuthorized: false,
});

const hold = (reason) => Object.freeze({
  status: 'HOLD',
  reason,
  ...AUTHORITY,
});

export const REQUIRED_RELEASE_EVIDENCE_KEYS = Object.freeze([
  'vyndiBomRevisionId',
  'torayLotCertificateRef',
  'cureControllerTraceHash',
  'ndtInspectionPassRef',
  'assemblyTorqueLogRef',
  'iso4210BatchReportRef',
  'qaReleaseApprovalId',
]);

function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + stableStringify(value[k])).join(',') + '}';
}

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  if (typeof hex !== 'string' || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export async function generatePassportSigningKeyPair() {
  return crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify'],
  );
}

/**
 * Builds and signs a canonical Digital Product Passport using ECDSA P-256 SHA-256.
 */
export async function issueSignedProductPassport({
  frameSerial,
  model,
  workOrder,
  prepregLot,
  cureSummary = null,
  sustainabilitySummary = null,
  releaseEvidence = {},
  privateKey,
  keyId = 'vaos-dpp-p256-v1',
  issuedAt = new Date().toISOString(),
} = {}) {
  if (
    typeof frameSerial !== 'string' || !/^[A-Z0-9][A-Z0-9_-]{2,39}$/.test(frameSerial) ||
    typeof model !== 'string' || !model.trim() || model.length > 80 ||
    typeof workOrder !== 'string' || !workOrder.trim() || workOrder.length > 80 ||
    typeof prepregLot !== 'string' || !prepregLot.trim() || prepregLot.length > 80 ||
    typeof issuedAt !== 'string' || !Number.isFinite(Date.parse(issuedAt)) ||
    !privateKey ||
    typeof keyId !== 'string' || !keyId.trim()
  ) {
    return hold('INVALID_PASSPORT_INPUT');
  }

  const evidenceObj = releaseEvidence && typeof releaseEvidence === 'object' && !Array.isArray(releaseEvidence)
    ? releaseEvidence
    : {};
  const missingGates = REQUIRED_RELEASE_EVIDENCE_KEYS.filter(
    (k) => typeof evidenceObj[k] !== 'string' || evidenceObj[k].trim().length < 4,
  );
  const allGatesVerified = missingGates.length === 0;

  const claims = Object.freeze({
    schema: 'VAOS_VERIFIABLE_DPP_V1',
    tier: allGatesVerified ? 'VERIFIED_RELEASE_PASSPORT' : 'SCENARIO_SIGNED_PREVIEW',
    issuedAt: new Date(issuedAt).toISOString(),
    identity: Object.freeze({
      frameSerial,
      bicycleSerial: allGatesVerified ? `VYNDI-${frameSerial}` : null,
      model: model.trim(),
      workOrder: workOrder.trim(),
    }),
    material: Object.freeze({
      prepregLot: prepregLot.trim(),
      torayCertificateRef: allGatesVerified ? evidenceObj.torayLotCertificateRef.trim() : null,
    }),
    process: Object.freeze({
      degreeOfCure: typeof cureSummary?.finalDegreeOfCure === 'number' ? cureSummary.finalDegreeOfCure : null,
      tgC: typeof cureSummary?.finalTgC === 'number' ? cureSummary.finalTgC : null,
      kwhPerBicycle: typeof sustainabilitySummary?.kwhPerGoodBicycle === 'number'
        ? Number(sustainabilitySummary.kwhPerGoodBicycle.toFixed(2))
        : null,
      gridEmissionsKgCo2e: typeof sustainabilitySummary?.gridEmissionsKgPerGoodBicycle === 'number'
        ? Number(sustainabilitySummary.gridEmissionsKgPerGoodBicycle.toFixed(2))
        : null,
    }),
    releaseEvidence: Object.freeze(
      Object.fromEntries(
        REQUIRED_RELEASE_EVIDENCE_KEYS.map((k) => [
          k,
          typeof evidenceObj[k] === 'string' && evidenceObj[k].trim().length >= 4 ? evidenceObj[k].trim() : null,
        ]),
      ),
    ),
    missingReleaseGates: Object.freeze(missingGates),
    complianceCertified: allGatesVerified,
    physicalFactoryVerified: allGatesVerified,
    productionWriteAuthorized: false,
  });

  const canonical = stableStringify(claims);
  const encoded = new TextEncoder().encode(canonical);
  const payloadSha256 = toHex(await crypto.subtle.digest('SHA-256', encoded));
  const signatureBytes = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    encoded,
  );

  return Object.freeze({
    status: allGatesVerified ? 'VERIFIED_DPP' : 'SCENARIO_SIGNED_PREVIEW',
    claims,
    proof: Object.freeze({
      algorithm: 'ECDSA-P256-SHA256',
      keyId: keyId.trim(),
      payloadSha256,
      signatureHex: toHex(signatureBytes),
    }),
  });
}

export async function verifySignedProductPassport(passport, publicKey) {
  if (!passport?.claims || !passport?.proof || !publicKey) {
    return Object.freeze({ valid: false, reason: 'MALFORMED_PASSPORT_OR_KEY' });
  }
  const sig = fromHex(passport.proof.signatureHex);
  if (!sig || passport.proof.algorithm !== 'ECDSA-P256-SHA256') {
    return Object.freeze({ valid: false, reason: 'INVALID_SIGNATURE_ENCODING' });
  }
  const canonical = stableStringify(passport.claims);
  const encoded = new TextEncoder().encode(canonical);
  const digestHex = toHex(await crypto.subtle.digest('SHA-256', encoded));
  if (digestHex !== passport.proof.payloadSha256) {
    return Object.freeze({ valid: false, reason: 'PAYLOAD_DIGEST_MISMATCH' });
  }
  try {
    const ok = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      publicKey,
      sig,
      encoded,
    );
    return Object.freeze({
      valid: ok,
      reason: ok ? null : 'CRYPTOGRAPHIC_SIGNATURE_INVALID',
      tier: ok ? passport.claims.tier : null,
      complianceCertified: ok ? Boolean(passport.claims.complianceCertified) : false,
    });
  } catch {
    return Object.freeze({ valid: false, reason: 'VERIFY_EXCEPTION' });
  }
}
