/**
 * M3 & M4: VAOS Cognitive Bridge — Multimodal Ingestion, Bidirectional
 * 3D Factory Twin Spatial Sync, and Citation-Bound L2 Graduated Autonomy.
 *
 * Fail-closed: never authorizes external writes or physical OT actuation.
 */

export const COGNITIVE_BRIDGE_VERSION = 'vaos.cognitive-bridge.v1';

const ALLOWED_VIEWPORT_ACTIONS = new Set(['FOCUS_ZONE', 'HIGHLIGHT_ASSETS', 'COMPARE_SCENARIO']);

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

/**
 * M3: Unified Multimodal Capture -> Durable Memory + Semantic-Spatial Ontology.
 */
export async function ingestMultimodalCapture({
  tenantId,
  agentId = 'jarvis',
  modality = 'text',
  transcriptOrSummary,
  extractedAttributes = {},
  entityRefs = [],
  spatial = null,
  sourceAuthority,
  sourceRevision = 'v1',
  founderCorrection = false,
  memoryStore,
  semanticOntology,
} = {}) {
  if (!memoryStore || !semanticOntology) throw fail('COGNITIVE_BRIDGE_STORES_REQUIRED');
  if (typeof transcriptOrSummary !== 'string' || !transcriptOrSummary.trim()) {
    throw fail('MULTIMODAL_SUMMARY_REQUIRED');
  }

  const memoryRecord = await memoryStore.record({
    tenantId,
    agentId,
    tier: 'episodic',
    modality,
    content: transcriptOrSummary,
    summary: transcriptOrSummary.slice(0, 140),
    entityRefs: entityRefs.map((r) => `${r.type}::${r.id}`),
    spatial,
    provenance: { sourceAuthority, sourceRevision },
    founderCorrection,
  });

  const ontologyEvent = await semanticOntology.ingestMultimodalObservation({
    tenantId,
    modality,
    summary: transcriptOrSummary,
    attributes: { memoryId: memoryRecord.memoryId, ...extractedAttributes },
    entityRefs,
    spatial,
    sourceAuthority,
    sourceRevision,
  });

  return Object.freeze({
    schemaVersion: COGNITIVE_BRIDGE_VERSION,
    memoryId: memoryRecord.memoryId,
    eventId: ontologyEvent.eventId,
    linkedEdgeCount: ontologyEvent.linkedEdges.length,
    actionAuthorized: false,
  });
}

/**
 * M3: Bidirectional 3D Factory Twin <-> Ontology Sync & Read-Only Viewport Command.
 */
export async function syncTwinAssetToOntology({
  tenantId,
  assetId,
  label,
  zone,
  x,
  y,
  z = 0,
  attributes = {},
  sourceAuthority = 'factory-twin-v5',
  sourceRevision = 'v1',
  semanticOntology,
} = {}) {
  if (!semanticOntology) throw fail('COGNITIVE_BRIDGE_STORES_REQUIRED');
  return semanticOntology.upsertEntityWithSemantics({
    tenantId,
    type: 'factory_asset',
    id: assetId,
    label,
    attributes: { ...attributes, zone },
    spatial: { zone, x, y, z },
    sourceAuthority,
    sourceRevision,
  });
}

export function buildValidatedTwinViewportCommand({
  action,
  zone = null,
  assetIds = [],
  reason = '',
} = {}) {
  if (!ALLOWED_VIEWPORT_ACTIONS.has(action)) {
    throw fail('TWIN_VIEWPORT_ACTION_DENIED', String(action));
  }
  return Object.freeze({
    schemaVersion: 'vaos.twin-viewport-command.v1',
    action,
    zone: zone ? String(zone) : null,
    assetIds: Object.freeze([...new Set((Array.isArray(assetIds) ? assetIds : []).map(String))]),
    reason: String(reason || '').trim(),
    readOnly: true,
    physicalOtActuationAuthorized: false,
  });
}

/**
 * M4: Graduated L2 Autonomy Proposal & Citation-Bound Generative Approval Card.
 * Requires verified L2+ role qualification and explicit ontology/calculator citations.
 */
export function createGovernedL2Proposal({
  tenantId,
  role,
  title,
  summary,
  citations = [],
  academy,
  riskLevel = 'LOW',
} = {}) {
  if (!academy) throw fail('ACADEMY_REQUIRED');
  const qual = academy.getRoleQualification({ tenantId, role });
  const qualifiedForL2 =
    qual &&
    qual.promotionEligible === true &&
    qual.ledgerSummary?.reviewerIndependenceVerified === true &&
    qual.ledgerSummary?.productionAccuracyCertified === true &&
    (qual.recommendedAutonomyTier === 'L2_DRAFT_STAGE' ||
      qual.recommendedAutonomyTier === 'L3_INTERNAL_REVERSIBLE');

  const validCitations = Array.isArray(citations)
    ? citations.filter((c) => c && typeof c.sourceRef === 'string' && c.sourceRef.trim().length > 0)
    : [];

  if (!qualifiedForL2) {
    return Object.freeze({
      status: 'HOLD_ROLE_NOT_QUALIFIED_FOR_L2',
      role,
      autonomyTier: qual?.recommendedAutonomyTier || 'L1_READ_BRIEF',
      approvalRequired: true,
      executed: false,
      externalWriteAuthorized: false,
    });
  }

  if (validCitations.length === 0) {
    return Object.freeze({
      status: 'HOLD_UNGROUNDED_PROPOSAL',
      role,
      autonomyTier: qual.recommendedAutonomyTier,
      approvalRequired: true,
      executed: false,
      externalWriteAuthorized: false,
    });
  }

  return Object.freeze({
    schemaVersion: 'vaos.l2-approval-card.v1',
    status: 'STAGED_FOR_FOUNDER_APPROVAL',
    component: 'approval-card',
    tenantId,
    role,
    autonomyTier: qual.recommendedAutonomyTier,
    title: String(title || '').trim(),
    summary: String(summary || '').trim(),
    riskLevel,
    citations: Object.freeze(validCitations.map((c) => Object.freeze({ ...c }))),
    approvalRequired: true,
    executed: false,
    externalWriteAuthorized: false,
    physicalOtAuthorized: false,
  });
}
