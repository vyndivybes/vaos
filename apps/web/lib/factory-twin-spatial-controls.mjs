/**
 * Track 3: Interactive Factory Twin Spatial Floor Controller & Bottleneck Heatmaps.
 * Wraps B09 createLayoutStore with non-overlapping carbon bicycle defaults,
 * deterministic heatmap severity classification, bounds/collision feedback,
 * and hard denial of physical actuation.
 */
import { createLayoutStore } from './factory-twin-next.mjs';

export const DEFAULT_TWIN_STATIONS = Object.freeze([
  Object.freeze({ id: 'receiving', name: 'Receiving & Store 01', x: -16, z: -8, width: 6, depth: 5, utilizationPct: 68, queueMinutes: 4 }),
  Object.freeze({ id: 'prepreg-layup', name: 'Prepreg Layup Cleanroom', x: -7, z: -8, width: 7, depth: 5, utilizationPct: 79, queueMinutes: 9 }),
  Object.freeze({ id: 'curing-autoclave', name: 'Curing Autoclave Bay', x: 3, z: -8, width: 7, depth: 5, utilizationPct: 94, queueMinutes: 18 }),
  Object.freeze({ id: 'frame-dressing', name: 'Frame Dressing & CNC', x: -12, z: 4, width: 7, depth: 5, utilizationPct: 74, queueMinutes: 6 }),
  Object.freeze({ id: 'frame-qa', name: 'ISO 4210 Frame QA', x: -1, z: 4, width: 6, depth: 5, utilizationPct: 81, queueMinutes: 8 }),
  Object.freeze({ id: 'final-assembly', name: 'Final Assembly & Pack', x: 10, z: 4, width: 7, depth: 5, utilizationPct: 72, queueMinutes: 5 }),
]);

export function computeBottleneckHeatmap(stations = DEFAULT_TWIN_STATIONS) {
  const list = Array.isArray(stations) ? stations : [];
  let bottleneckId = null;
  let maxQueueMinutes = -1;
  const cells = list.map((s) => {
    const util = Number.isFinite(Number(s.utilizationPct)) ? Number(s.utilizationPct) : 70;
    const queue = Number.isFinite(Number(s.queueMinutes)) ? Number(s.queueMinutes) : 0;
    if (queue > maxQueueMinutes) {
      maxQueueMinutes = queue;
      bottleneckId = s.id;
    }
    const level = queue >= 15 || util >= 90
      ? 'BOTTLENECK'
      : (queue >= 8 || util >= 78 ? 'ELEVATED' : 'NOMINAL');
    const color = level === 'BOTTLENECK' ? '#ef4444' : level === 'ELEVATED' ? '#f59e0b' : '#22c55e';
    return Object.freeze({
      id: String(s.id),
      label: String(s.name || s.id),
      utilizationPct: util,
      queueMinutes: queue,
      level,
      color,
    });
  });

  return Object.freeze({
    schemaVersion: 'vaos.factory-heatmap.v1',
    mode: 'SIMULATED',
    physicalActuationEnabled: false,
    bottleneckId,
    maxQueueMinutes: Math.max(0, maxQueueMinutes),
    cells: Object.freeze(cells),
  });
}

export function createSpatialFloorController({
  stations = DEFAULT_TWIN_STATIONS,
  floorBounds = { minX: -24, maxX: 24, minZ: -16, maxZ: 16 },
  storage = null,
} = {}) {
  const metricsById = new Map(stations.map((s) => [
    String(s.id),
    { utilizationPct: Number(s.utilizationPct ?? 72), queueMinutes: Number(s.queueMinutes ?? 5) },
  ]));
  const store = createLayoutStore({ initialStations: stations, floorBounds, storage });

  function enrichSnapshot(base) {
    const enriched = base.stations.map((s) => {
      const m = metricsById.get(s.id) || { utilizationPct: 72, queueMinutes: 5 };
      return Object.freeze({ ...s, ...m });
    });
    return Object.freeze({
      ...base,
      floorBounds: Object.freeze({ ...floorBounds }),
      stations: Object.freeze(enriched),
      physicalActuationEnabled: false,
    });
  }

  function moveTo(id, x, z) {
    try {
      const snap = store.moveStation(id, x, z);
      return Object.freeze({ status: 'MOVED', reason: 'LAYOUT_UPDATED_SIMULATED', snapshot: enrichSnapshot(snap), physicalActuationEnabled: false });
    } catch (err) {
      const code = err?.code || 'LAYOUT_MOVE_DENIED';
      return Object.freeze({ status: 'COLLISION_DENIED', reason: code, detail: err?.message || code, snapshot: enrichSnapshot(store.snapshot()), physicalActuationEnabled: false });
    }
  }

  function nudge(id, dx = 0, dz = 0) {
    const cur = store.snapshot().stations.find((s) => s.id === id);
    if (!cur) return Object.freeze({ status: 'COLLISION_DENIED', reason: 'LAYOUT_STATION_UNKNOWN', snapshot: enrichSnapshot(store.snapshot()), physicalActuationEnabled: false });
    return moveTo(id, cur.x + Number(dx || 0), cur.z + Number(dz || 0));
  }

  return Object.freeze({
    snapshot: () => enrichSnapshot(store.snapshot()),
    moveTo,
    nudge,
    undo: () => enrichSnapshot(store.undo()),
    redo: () => enrichSnapshot(store.redo()),
    heatmap: () => computeBottleneckHeatmap(enrichSnapshot(store.snapshot()).stations),
    exportJson: () => store.exportLayout(),
  });
}
