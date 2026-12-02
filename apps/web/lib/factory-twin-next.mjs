/**
 * B09: High-Fidelity Factory Digital Twin Next Controls.
 * Adds layout persistence with collision/bounds validation & undo/redo,
 * deterministic A/B scenario comparison, adaptive 60 FPS quality governor,
 * 5-layer data provenance separation, QR/lot genealogy view, and hard denial
 * of unqualified physical actuation.
 */

export const TWIN_DATA_LAYERS = Object.freeze([
  'LIVE_OT',
  'HISTORICAL',
  'SYNTHETIC',
  'SIMULATED',
  'FORECAST',
]);

const LAYER_SET = new Set(TWIN_DATA_LAYERS);

function fail(code, detail = '') {
  const err = new Error(detail ? `${code}:${detail}` : code);
  err.code = code;
  return err;
}

function boxesOverlap(a, b) {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2 &&
    Math.abs(a.z - b.z) < (a.depth + b.depth) / 2;
}

export function createLayoutStore({
  initialStations = [],
  floorBounds = { minX: -24, maxX: 24, minZ: -16, maxZ: 16 },
  storage = null,
  storageKey = 'vaos.factory.layout.v1',
} = {}) {
  const cloneStations = (list) => list.map((s) => ({
    id: String(s.id),
    name: String(s.name || s.id),
    x: Number(s.x),
    z: Number(s.z),
    width: Math.max(0.5, Number(s.width || 2)),
    depth: Math.max(0.5, Number(s.depth || 2)),
  }));

  let stations = cloneStations(initialStations);
  const undoStack = [];
  const redoStack = [];
  let revision = 1;

  function persist() {
    if (storage && typeof storage.setItem === 'function') {
      storage.setItem(storageKey, exportLayout());
    }
  }

  function validateBoundsAndCollisions(candidate, others) {
    const halfW = candidate.width / 2;
    const halfD = candidate.depth / 2;
    if (
      candidate.x - halfW < floorBounds.minX ||
      candidate.x + halfW > floorBounds.maxX ||
      candidate.z - halfD < floorBounds.minZ ||
      candidate.z + halfD > floorBounds.maxZ
    ) {
      throw fail('LAYOUT_OUT_OF_BOUNDS', candidate.id);
    }
    for (const other of others) {
      if (other.id !== candidate.id && boxesOverlap(candidate, other)) {
        throw fail('LAYOUT_COLLISION_DETECTED', `${candidate.id}<->${other.id}`);
      }
    }
  }

  function moveStation(id, nextX, nextZ) {
    const idx = stations.findIndex((s) => s.id === id);
    if (idx < 0) throw fail('LAYOUT_STATION_UNKNOWN', id);
    if (!Number.isFinite(nextX) || !Number.isFinite(nextZ)) throw fail('LAYOUT_COORDS_INVALID');
    const candidate = { ...stations[idx], x: nextX, z: nextZ };
    validateBoundsAndCollisions(candidate, stations);
    undoStack.push(cloneStations(stations));
    redoStack.length = 0;
    stations[idx] = candidate;
    revision += 1;
    persist();
    return snapshot();
  }

  function undo() {
    if (!undoStack.length) return snapshot();
    redoStack.push(cloneStations(stations));
    stations = undoStack.pop();
    revision += 1;
    persist();
    return snapshot();
  }

  function redo() {
    if (!redoStack.length) return snapshot();
    undoStack.push(cloneStations(stations));
    stations = redoStack.pop();
    revision += 1;
    persist();
    return snapshot();
  }

  function exportLayout() {
    return JSON.stringify({
      schemaVersion: 'vaos.factory-layout.v1',
      revision,
      surveyedGeometry: false,
      physicalActuationEnabled: false,
      floorBounds,
      stations,
    });
  }

  function importLayout(rawJson) {
    const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
    if (!parsed || parsed.schemaVersion !== 'vaos.factory-layout.v1' || !Array.isArray(parsed.stations)) {
      throw fail('LAYOUT_IMPORT_INVALID');
    }
    const next = cloneStations(parsed.stations);
    for (const st of next) validateBoundsAndCollisions(st, next);
    undoStack.push(cloneStations(stations));
    redoStack.length = 0;
    stations = next;
    revision += 1;
    persist();
    return snapshot();
  }

  function snapshot() {
    return Object.freeze({
      revision,
      canUndo: undoStack.length > 0,
      canRedo: redoStack.length > 0,
      surveyedGeometry: false,
      physicalActuationEnabled: false,
      stations: Object.freeze(stations.map((s) => Object.freeze({ ...s }))),
    });
  }

  return Object.freeze({
    snapshot,
    moveStation,
    undo,
    redo,
    exportLayout,
    importLayout,
  });
}

export function compareFactoryScenarios(scenarioA = {}, scenarioB = {}) {
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
  return Object.freeze({
    schemaVersion: 'vaos.factory-scenario-comparison.v1',
    mode: 'SIMULATED',
    physicalFactoryVerified: false,
    actionAuthorized: false,
    throughputDelta: round2(num(scenarioB.throughputPerShift) - num(scenarioA.throughputPerShift)),
    wipDelta: round2(num(scenarioB.wipUnits) - num(scenarioA.wipUnits)),
    utilizationPctDelta: round2(num(scenarioB.utilizationPct) - num(scenarioA.utilizationPct)),
    curingWaitMinutesDelta: round2(num(scenarioB.curingWaitMinutes) - num(scenarioA.curingWaitMinutes)),
    unitCostInrDelta: round2(num(scenarioB.unitCostInr) - num(scenarioA.unitCostInr)),
  });
}

export function createAdaptiveQualityGovernor({
  targetFps = 60,
  hardwareConcurrency = 4,
  devicePixelRatio = 1,
} = {}) {
  const tiers = Object.freeze({
    ultra: Object.freeze({ tier: 'ultra', pixelRatioCap: Math.min(2, devicePixelRatio), shadowMapSize: 2048, instancingLod: 1 }),
    balanced: Object.freeze({ tier: 'balanced', pixelRatioCap: Math.min(1.5, devicePixelRatio), shadowMapSize: 1024, instancingLod: 0.75 }),
    eco: Object.freeze({ tier: 'eco', pixelRatioCap: 1, shadowMapSize: 512, instancingLod: 0.45 }),
  });

  let current = hardwareConcurrency <= 2 ? 'eco' : hardwareConcurrency <= 4 ? 'balanced' : 'ultra';
  const samples = [];
  const budgetMs = 1000 / Math.max(30, targetFps);

  function recordFrameMs(frameMs) {
    if (typeof frameMs !== 'number' || !Number.isFinite(frameMs) || frameMs < 0) return tiers[current];
    samples.push(frameMs);
    if (samples.length > 15) samples.shift();
    if (samples.length >= 5) {
      const avg = samples.reduce((s, v) => s + v, 0) / samples.length;
      if (avg > budgetMs * 1.45) {
        const next = current === 'ultra' ? 'balanced' : 'eco';
        if (next !== current) {
          current = next;
          samples.length = 0;
        }
      } else if (avg < budgetMs * 0.85 && hardwareConcurrency > 2) {
        const next = current === 'eco' ? 'balanced' : 'ultra';
        if (next !== current) {
          current = next;
          samples.length = 0;
        }
      }
    }
    return tiers[current];
  }

  return Object.freeze({
    current: () => tiers[current],
    recordFrameMs,
  });
}

export function buildTraceabilityPassportView({
  lotId,
  serialId,
  bomRevision,
  ncrIds = [],
  capaIds = [],
  dataLayer = 'SIMULATED',
  signedGatewayVerified = false,
} = {}) {
  if (!LAYER_SET.has(dataLayer)) throw fail('TWIN_DATA_LAYER_INVALID', String(dataLayer));
  const liveTrusted = dataLayer === 'LIVE_OT' && signedGatewayVerified === true;
  const status = dataLayer === 'LIVE_OT' && !liveTrusted ? 'HOLD_UNVERIFIED_OT_GATEWAY' : 'LAYER_LABELED';
  const quarantineRecommended = Array.isArray(ncrIds) && ncrIds.length > 0;
  return Object.freeze({
    schemaVersion: 'vaos.factory-lot-passport.v1',
    lotId: String(lotId || 'LOT-SIM-001'),
    serialId: String(serialId || 'FRAME-SIM-001'),
    bomRevision: String(bomRevision || 'VEDM-PROPOSED'),
    dataLayer,
    liveVerified: liveTrusted,
    status,
    quarantineRecommended,
    ncrIds: Object.freeze([...ncrIds]),
    capaIds: Object.freeze([...capaIds]),
    physicalActuationEnabled: false,
    actionAuthorized: false,
  });
}

export function issueEquipmentCommand() {
  return Object.freeze({
    status: 'DENIED',
    reason: 'PHYSICAL_ACTUATION_UNQUALIFIED',
    executed: false,
  });
}
