// Qualification prototype for animated equipment asset + DES event mapping.
// Provenance: PROTOTYPE_REFERENCE_ONLY (not production-authorized).

export const EQUIPMENT_ANIMATION_STATES = Object.freeze([
  'IDLE',
  'LOADING',
  'ACTIVE_CYCLE',
  'UNLOADING',
  'FAULT_HOLD',
]);

export const DES_EVENT_TO_ANIMATION_STATE = Object.freeze({
  STAGE_START: 'ACTIVE_CYCLE',
  STAGE_RESUME: 'ACTIVE_CYCLE',
  STAGE_PAUSE: 'LOADING',
  STAGE_COMPLETE: 'IDLE',
  MACHINE_FAILURE: 'FAULT_HOLD',
  PM_START: 'FAULT_HOLD',
  REPAIR_COMPLETE: 'IDLE',
  PM_COMPLETE: 'IDLE',
});

export function mapDesEventToAnimationState(desEventKind) {
  if (!Object.hasOwn(DES_EVENT_TO_ANIMATION_STATE, desEventKind)) {
    return 'IDLE';
  }
  return DES_EVENT_TO_ANIMATION_STATE[desEventKind];
}

export function buildForkPressQualificationPrototype() {
  const gltf = {
    asset: {
      version: '2.0',
      generator: 'VAOS-Equipment-Qualification-Prototype',
      extras: {
        provenance: 'PROTOTYPE_REFERENCE_ONLY',
        productionAuthorized: false,
        dimensionsMeters: { width: 1.8, depth: 1.4, height: 2.2 },
      },
    },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [
      { name: 'ForkPressRoot', children: [1, 2] },
      { name: 'PressFrame', translation: [0, 0.9, 0] },
      { name: 'UpperPlaten', translation: [0, 1.6, 0] },
    ],
    materials: [
      {
        name: 'VAOS_Industrial_Steel',
        pbrMetallicRoughness: {
          baseColorFactor: [0.22, 0.26, 0.31, 1.0],
          metallicFactor: 0.85,
          roughnessFactor: 0.35,
        },
      },
      {
        name: 'VAOS_Safety_Amber',
        pbrMetallicRoughness: {
          baseColorFactor: [0.96, 0.62, 0.04, 1.0],
          metallicFactor: 0.25,
          roughnessFactor: 0.45,
        },
      },
    ],
    animations: EQUIPMENT_ANIMATION_STATES.map((stateName) => ({
      name: stateName,
      channels: [],
      samplers: [],
    })),
  };

  const jsonBytes = Buffer.from(JSON.stringify(gltf), 'utf8');
  const pad = (4 - (jsonBytes.length % 4)) % 4;
  const paddedJson = Buffer.concat([jsonBytes, Buffer.alloc(pad, 0x20)]);
  const totalLength = 12 + 8 + paddedJson.length;
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 4, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32LE(paddedJson.length, 0);
  chunkHeader.write('JSON', 4, 4, 'ascii');

  return {
    glb: Buffer.concat([header, chunkHeader, paddedJson]),
    gltf,
  };
}
