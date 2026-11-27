export function parseFactoryThreadQuery(query) {
  const selectors = ['serial', 'lot', 'batch'].filter(key => query.has(key));
  if (selectors.length !== 1 || [...query.keys()].some(key =>
    !['serial', 'lot', 'batch', 'mode'].includes(key) || query.getAll(key).length !== 1)) return null;
  const [kind] = selectors;
  const id = query.get(kind).trim().toUpperCase();
  const mode = query.get('mode') ?? 'SCENARIO';
  if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(id) || !['SCENARIO', 'VERIFIED_LIVE'].includes(mode)) return null;
  return { kind, id, mode };
}

export function isFactoryThreadRead(data, { mode, kind, id }) {
  return data?.schemaVersion === 1 && data.sourceMode === mode &&
    data.authority === (mode === 'SCENARIO' ? 'VAOS_SCENARIO' : 'VYNDI_OS') &&
    data.productionWriteAuthorized === false && typeof data.truncated === 'boolean' &&
    Array.isArray(data.frames) && data.frames.length <= 100 &&
    data.frames.every(frame => frame && frame.sourceMode === mode &&
      typeof frame.serial === 'string' && typeof frame.lotId === 'string' &&
      typeof frame.stage === 'string' &&
      (kind === 'serial' ? frame.serial === id : kind === 'lot' ? frame.lotId === id : frame.cureBatch === id) &&
      (mode === 'SCENARIO' ? frame.physicalFactoryVerified === false :
        frame.physicalFactoryVerified === true && typeof frame.sourceReceipt === 'string' && frame.sourceReceipt.trim().length > 0));
}
