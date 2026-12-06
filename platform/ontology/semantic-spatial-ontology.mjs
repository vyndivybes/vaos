/**
 * Phase 1: Semantic & Spatial Ontology Layer.
 * Wraps createEnterpriseOntology() (B07) with hybrid semantic+lexical search,
 * 3D Factory Twin spatial indexing/proximity queries, and multimodal observation
 * ingestion with automatic provenance and contradiction preservation.
 */

import { createEnterpriseOntology } from './enterprise-ontology.mjs';
import { cosineSimilarity, defaultLocalEmbedder, tokenize } from '../memory/durable-memory-store.mjs';

export function createSemanticSpatialOntology({
  ontology = createEnterpriseOntology(),
  embedder = defaultLocalEmbedder,
  now = () => new Date().toISOString(),
  uuid = () => crypto.randomUUID(),
} = {}) {
  const embeddings = new Map(); // `${tenantId}::${type}::${id}` -> number[]
  const spatialIndex = new Map(); // `${tenantId}::${type}::${id}` -> { zone, x, y, z }

  function keyOf(tenantId, type, id) {
    return `${tenantId}::${type}::${id}`;
  }

  async function upsertEntityWithSemantics(params) {
    const result = ontology.upsertEntity(params);
    const { tenantId, type, id, label = '', attributes = {}, spatial = null } = params;
    const text = [type, id, label, JSON.stringify(attributes || {})].join(' ');
    const vec = await Promise.resolve(embedder(text));
    embeddings.set(keyOf(tenantId, type, id), vec);

    if (spatial && typeof spatial === 'object') {
      spatialIndex.set(keyOf(tenantId, type, id), Object.freeze({
        zone: spatial.zone ? String(spatial.zone) : null,
        x: Number.isFinite(Number(spatial.x)) ? Number(spatial.x) : null,
        y: Number.isFinite(Number(spatial.y)) ? Number(spatial.y) : null,
        z: Number.isFinite(Number(spatial.z)) ? Number(spatial.z) : null,
      }));
    }
    return result;
  }

  async function searchEntities({
    tenantId,
    query = '',
    type = null,
    zone = null,
    asOf = null,
    topK = 10,
    minScore = 0.05,
  } = {}) {
    const baseRes = ontology.query({ tenantId, type: type || undefined, asOf: asOf || undefined });
    const baseEntities = Array.isArray(baseRes) ? baseRes : (baseRes?.entities || []);
    const qTokens = tokenize(query);
    const qVec = qTokens.length > 0 ? await Promise.resolve(embedder(query)) : null;

    const scored = [];
    for (const entity of baseEntities) {
      const k = keyOf(tenantId, entity.type, entity.id);
      const sp = spatialIndex.get(k) || null;
      if (zone && sp?.zone !== zone) continue;

      let score = 1;
      if (qTokens.length > 0) {
        const text = [entity.type, entity.id, entity.label, JSON.stringify(entity.attributes || {})].join(' ');
        const docTokens = new Set(tokenize(text));
        const lex = qTokens.filter((t) => docTokens.has(t)).length / qTokens.length;
        const vec = embeddings.get(k);
        const sem = qVec && vec ? cosineSimilarity(qVec, vec) : 0;
        score = Math.round((0.55 * sem + 0.45 * lex) * 10000) / 10000;
      }

      if (qTokens.length === 0 || score >= minScore) {
        scored.push(Object.freeze({ entity, spatial: sp, score }));
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return Object.freeze(scored.slice(0, Math.max(1, Number(topK) || 10)));
  }

  function findNearbyEntities({ tenantId, x, y, z = 0, radius = 10, asOf = null } = {}) {
    const baseRes = ontology.query({ tenantId, asOf: asOf || undefined });
    const baseEntities = Array.isArray(baseRes) ? baseRes : (baseRes?.entities || []);
    const out = [];
    for (const entity of baseEntities) {
      const sp = spatialIndex.get(keyOf(tenantId, entity.type, entity.id));
      if (!sp || sp.x === null || sp.y === null) continue;
      const dx = sp.x - Number(x);
      const dy = sp.y - Number(y);
      const dz = (sp.z ?? 0) - Number(z);
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist <= Number(radius)) {
        out.push(Object.freeze({
          entity,
          spatial: sp,
          distance: Math.round(dist * 1000) / 1000,
        }));
      }
    }
    out.sort((a, b) => a.distance - b.distance);
    return Object.freeze(out);
  }

  async function ingestMultimodalObservation({
    tenantId,
    modality = 'text',
    summary,
    attributes = {},
    entityRefs = [],
    spatial = null,
    sourceAuthority,
    sourceRevision = 'v1',
  } = {}) {
    const eventId = `obs-${uuid()}`;
    const res = await upsertEntityWithSemantics({
      tenantId,
      type: 'operational_event',
      id: eventId,
      label: summary,
      attributes: {
        modality,
        summary,
        observedAt: now(),
        ...attributes,
      },
      spatial,
      sourceAuthority,
      sourceRevision,
    });

    const linkedEdges = [];
    for (const ref of Array.isArray(entityRefs) ? entityRefs : []) {
      if (!ref || !ref.type || !ref.id) continue;
      const edge = ontology.linkEntities({
        tenantId,
        fromKey: `operational_event::${eventId}`,
        toKey: `${ref.type}::${ref.id}`,
        relation: 'OBSERVED_ON',
        sourceAuthority,
      });
      linkedEdges.push(edge);
    }

    return Object.freeze({
      eventId,
      status: res.status,
      linkedEdges: Object.freeze(linkedEdges),
    });
  }

  return Object.freeze({
    ontology,
    upsertEntityWithSemantics,
    searchEntities,
    findNearbyEntities,
    ingestMultimodalObservation,
  });
}
