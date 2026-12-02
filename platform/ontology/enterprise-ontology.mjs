/**
 * B07: Unified 17-Entity Enterprise Ontology & Contradiction Detection Engine.
 * Enforces strict tenant isolation, full revision/provenance lineage, temporal
 * as-of querying, shortest-hop trace, departmental knowledge exchange, and
 * automated contradiction detection across conflicting authoritative sources.
 */

export const ONTOLOGY_SCHEMA_VERSION = 'vaos.enterprise-ontology.v1';

export const ENTERPRISE_ENTITY_TYPES = Object.freeze([
  'company',
  'department',
  'employee',
  'digital_employee',
  'product',
  'engineering_document',
  'factory_asset',
  'supplier',
  'customer',
  'order',
  'inventory',
  'production_activity',
  'quality_record',
  'risk',
  'decision',
  'workflow',
  'operational_event',
]);

const ENTITY_TYPE_SET = new Set(ENTERPRISE_ENTITY_TYPES);
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,160}$/;

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function requireTenant(tenantId) {
  if (typeof tenantId !== 'string' || !ID_RE.test(tenantId)) {
    throw fail('TENANT_ISOLATION_VIOLATION', 'tenantId');
  }
  return tenantId;
}

function isoDate(value, fallback = null) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw fail('ONTOLOGY_TIMESTAMP_INVALID', String(value));
  }
  return new Date(value).toISOString();
}

function isTemporallyValid(item, asOfIso) {
  if (!asOfIso) return true;
  if (item.validFrom && item.validFrom > asOfIso) return false;
  if (item.validTo && item.validTo <= asOfIso) return false;
  return true;
}

export function createEnterpriseOntology() {
  const tenants = new Map(); // tenantId -> { entities: Map<key, record>, edges: [], contradictions: [] }

  function bucket(tenantId) {
    requireTenant(tenantId);
    let store = tenants.get(tenantId);
    if (!store) {
      store = {
        entities: new Map(),
        edges: [],
        contradictions: [],
      };
      tenants.set(tenantId, store);
    }
    return store;
  }

  function compositeKey(type, id) {
    return `${type}::${id}`;
  }

  function detectAttributeConflicts(existing, incomingAttributes, incomingAuthority, incomingRevision) {
    const conflicts = [];
    for (const [k, v] of Object.entries(incomingAttributes || {})) {
      if (Object.hasOwn(existing.attributes, k)) {
        const prev = existing.attributes[k];
        if (JSON.stringify(prev) !== JSON.stringify(v) && existing.sourceAuthority !== incomingAuthority) {
          conflicts.push({
            field: k,
            existingValue: prev,
            existingAuthority: existing.sourceAuthority,
            existingRevision: existing.sourceRevision,
            incomingValue: v,
            incomingAuthority,
            incomingRevision,
          });
        }
      }
    }
    if (existing.sourceAuthority !== incomingAuthority && existing.sourceRevision !== incomingRevision && conflicts.length === 0) {
      conflicts.push({
        field: 'sourceRevision',
        existingValue: existing.sourceRevision,
        existingAuthority: existing.sourceAuthority,
        existingRevision: existing.sourceRevision,
        incomingValue: incomingRevision,
        incomingAuthority,
        incomingRevision,
      });
    }
    return conflicts;
  }

  function upsertEntity({
    tenantId,
    type,
    id,
    label,
    attributes = {},
    sourceAuthority,
    sourceRevision,
    observedAt,
    validFrom = null,
    validTo = null,
  } = {}) {
    const store = bucket(tenantId);
    if (!ENTITY_TYPE_SET.has(type)) throw fail('ONTOLOGY_ENTITY_TYPE_INVALID', String(type));
    if (typeof id !== 'string' || !ID_RE.test(id)) throw fail('ONTOLOGY_ID_INVALID', String(id));
    if (typeof label !== 'string' || !label.trim()) throw fail('ONTOLOGY_LABEL_REQUIRED');
    if (typeof sourceAuthority !== 'string' || !sourceAuthority.trim()) throw fail('ONTOLOGY_AUTHORITY_REQUIRED');
    if (typeof sourceRevision !== 'string' || !sourceRevision.trim()) throw fail('ONTOLOGY_REVISION_REQUIRED');

    const obsIso = isoDate(observedAt || new Date().toISOString());
    const fromIso = isoDate(validFrom, obsIso);
    const toIso = isoDate(validTo, null);
    if (toIso && fromIso >= toIso) throw fail('ONTOLOGY_INTERVAL_INVALID');

    const key = compositeKey(type, id);
    const existing = store.entities.get(key);
    const snapshot = Object.freeze({
      sourceAuthority: sourceAuthority.trim(),
      sourceRevision: sourceRevision.trim(),
      observedAt: obsIso,
      validFrom: fromIso,
      validTo: toIso,
      attributes: Object.freeze(structuredClone(attributes || {})),
    });

    if (existing) {
      const conflicts = detectAttributeConflicts(
        existing,
        snapshot.attributes,
        snapshot.sourceAuthority,
        snapshot.sourceRevision,
      );
      if (conflicts.length > 0) {
        const contradiction = Object.freeze({
          id: `CONTRA-${store.contradictions.length + 1}`,
          tenantId,
          entityKey: key,
          entityType: type,
          entityId: id,
          status: 'CONTRADICTION_HOLD',
          detectedAt: obsIso,
          conflicts: Object.freeze(conflicts),
        });
        store.contradictions.push(contradiction);
        existing.revisions.push(snapshot);
        existing.contradictionHold = true;
        return Object.freeze({
          status: 'CONTRADICTION_HOLD',
          entityKey: key,
          contradiction,
          actionAuthorized: false,
        });
      }
      existing.label = label.trim();
      existing.sourceAuthority = snapshot.sourceAuthority;
      existing.sourceRevision = snapshot.sourceRevision;
      existing.observedAt = snapshot.observedAt;
      existing.validFrom = snapshot.validFrom;
      existing.validTo = snapshot.validTo;
      existing.attributes = Object.freeze({ ...existing.attributes, ...snapshot.attributes });
      existing.revisions.push(snapshot);
      return Object.freeze({ status: 'UPDATED', entityKey: key, revisionCount: existing.revisions.length });
    }

    store.entities.set(key, {
      tenantId,
      type,
      id,
      key,
      label: label.trim(),
      sourceAuthority: snapshot.sourceAuthority,
      sourceRevision: snapshot.sourceRevision,
      observedAt: snapshot.observedAt,
      validFrom: snapshot.validFrom,
      validTo: snapshot.validTo,
      attributes: snapshot.attributes,
      contradictionHold: false,
      revisions: [snapshot],
    });
    return Object.freeze({ status: 'CREATED', entityKey: key, revisionCount: 1 });
  }

  function linkEntities({
    tenantId,
    fromKey,
    toKey,
    relation,
    sourceAuthority,
    validFrom = null,
    validTo = null,
  } = {}) {
    const store = bucket(tenantId);
    const fromEntity = store.entities.get(fromKey);
    const toEntity = store.entities.get(toKey);
    if (!fromEntity || !toEntity || fromEntity.tenantId !== tenantId || toEntity.tenantId !== tenantId) {
      throw fail('TENANT_ISOLATION_VIOLATION', 'cross_tenant_or_missing_endpoint');
    }
    if (typeof relation !== 'string' || !/^[A-Z][A-Z0-9_]{1,63}$/.test(relation)) {
      throw fail('ONTOLOGY_RELATION_INVALID', String(relation));
    }
    if (typeof sourceAuthority !== 'string' || !sourceAuthority.trim()) {
      throw fail('ONTOLOGY_AUTHORITY_REQUIRED');
    }
    const edge = Object.freeze({
      tenantId,
      fromKey,
      toKey,
      relation,
      sourceAuthority: sourceAuthority.trim(),
      validFrom: isoDate(validFrom, fromEntity.validFrom),
      validTo: isoDate(validTo, null),
    });
    store.edges.push(edge);
    return edge;
  }

  function query({ tenantId, type = null, search = '', asOf = null } = {}) {
    const store = bucket(tenantId);
    const asOfIso = isoDate(asOf, null);
    const tokens = String(search || '').toLowerCase().split(/\s+/).filter(Boolean);
    const entities = [];
    for (const e of store.entities.values()) {
      if (type && e.type !== type) continue;
      if (!isTemporallyValid(e, asOfIso)) continue;
      if (tokens.length) {
        const hay = `${e.id} ${e.label} ${e.type} ${JSON.stringify(e.attributes)}`.toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) continue;
      }
      entities.push(Object.freeze({
        key: e.key,
        type: e.type,
        id: e.id,
        label: e.label,
        sourceAuthority: e.sourceAuthority,
        sourceRevision: e.sourceRevision,
        observedAt: e.observedAt,
        contradictionHold: e.contradictionHold,
        revisionCount: e.revisions.length,
        attributes: e.attributes,
      }));
    }
    return Object.freeze({
      schemaVersion: ONTOLOGY_SCHEMA_VERSION,
      tenantId,
      count: entities.length,
      entities: Object.freeze(entities),
      actionAuthorized: false,
    });
  }

  function traceLineage({ tenantId, rootKey, maxDepth = 3, asOf = null } = {}) {
    const store = bucket(tenantId);
    const asOfIso = isoDate(asOf, null);
    const root = store.entities.get(rootKey);
    if (!root) return Object.freeze({ tenantId, rootKey, nodes: Object.freeze([]), edges: Object.freeze([]) });

    const visited = new Map([[rootKey, 0]]);
    const seenEdges = new Set();
    const queue = [rootKey];
    const traversedEdges = [];

    while (queue.length > 0) {
      const current = queue.shift();
      const depth = visited.get(current);
      if (depth >= maxDepth) continue;
      for (const edge of store.edges) {
        if (!isTemporallyValid(edge, asOfIso)) continue;
        if (edge.fromKey === current || edge.toKey === current) {
          if (!seenEdges.has(edge)) {
            seenEdges.add(edge);
            traversedEdges.push(edge);
          }
          const neighbor = edge.fromKey === current ? edge.toKey : edge.fromKey;
          if (!visited.has(neighbor)) {
            visited.set(neighbor, depth + 1);
            queue.push(neighbor);
          }
        }
      }
    }

    const nodes = [...visited.entries()].map(([key, hop]) => {
      const e = store.entities.get(key);
      return Object.freeze({ key, hop, type: e.type, label: e.label, contradictionHold: e.contradictionHold });
    });

    return Object.freeze({
      schemaVersion: ONTOLOGY_SCHEMA_VERSION,
      tenantId,
      rootKey,
      nodes: Object.freeze(nodes),
      edges: Object.freeze(traversedEdges),
      actionAuthorized: false,
    });
  }

  function detectContradictions({ tenantId } = {}) {
    const store = bucket(tenantId);
    return Object.freeze([...store.contradictions]);
  }

  function exportDepartmentalExchange({ tenantId, fromDepartment, toDepartment } = {}) {
    const store = bucket(tenantId);
    const items = [...store.entities.values()].filter((e) =>
      !fromDepartment || e.attributes?.department === fromDepartment || e.type === 'decision' || e.type === 'risk'
    );
    return Object.freeze({
      schemaVersion: 'vaos.departmental-knowledge-exchange.v1',
      tenantId,
      fromDepartment: fromDepartment || 'all',
      toDepartment: toDepartment || 'all',
      exportedCount: items.length,
      contradictionCount: store.contradictions.length,
      entities: Object.freeze(items.slice(0, 100).map((e) => Object.freeze({
        key: e.key,
        label: e.label,
        sourceAuthority: e.sourceAuthority,
        sourceRevision: e.sourceRevision,
        contradictionHold: e.contradictionHold,
      }))),
      actionAuthorized: false,
    });
  }

  return Object.freeze({
    schemaVersion: ONTOLOGY_SCHEMA_VERSION,
    entityTypes: ENTERPRISE_ENTITY_TYPES,
    upsertEntity,
    linkEntities,
    query,
    traceLineage,
    detectContradictions,
    exportDepartmentalExchange,
  });
}
