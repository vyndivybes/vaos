// Temporary frame & fork manufacturing test data:
// - Temporary STEP: VYNDI_R56_VAEA_M_v16_SHIMANO_FLATMOUNT_TARMAC_CLAMP.step (replace after upgrade)
// - Layup schedules: 04_VELOXIS_Laminate_Rev-1_Issue_A.docx & Prototype Ply Book Rev 1.1
// - Toray datasheets: T700S, T800H, T300, M40J (reference lot averages only; MATERIAL-01 OPEN)

export const GOVERNANCE_STATUS = Object.freeze({
  materialGate: 'MATERIAL-01_OPEN',
  releaseState: 'NOT_PRODUCTION_RELEASE',
  gatesOpen: 'G1-G10',
  note: 'Toray datasheets are reference lot averages; E2, G12, nu12 and prepreg FAW/RC/CPT are unverified.'
});

export const TEMPORARY_STEP_REFERENCE = Object.freeze({
  filename: 'VYNDI_R56_VAEA_M_v16_SHIMANO_FLATMOUNT_TARMAC_CLAMP.step',
  sizeBytes: 12683272,
  sha256: '3323f3cb79a4e59db0dce98430c25c679c46007e5643ea1eecc4ba120a3178c4',
  cadKernel: 'Open CASCADE 8.0',
  schema: 'ISO-10303-21',
  units: 'MILLIMETRE',
  productEntityCount: 53,
  purpose: 'TEMPORARY_FRAME_AND_FORK_MANUFACTURING_TEST',
  replaceAfterUpgrade: true,
  frameAndForkEntities: Object.freeze([
    'HT_Scott_Addict_RC_Pro_F01',
    'DT_XDS_Pinarello_Curved_Continuous',
    'TT_BMC_Orbea_Compact_FlatTop',
    'BB_T47i_85p5_AeroKeel_Shell',
    'SS_Scott_Addict_RC_SeamlessDropped',
    'CS_NDS_Cervelo_AeroRear34mmBrakeFairing',
    'CS_DS_Cervelo_Asymmetric_Dropped',
    'ST_Aero_D_C2Smooth_Monocoque',
    'Fork_Scott_F01_ZeroSeam_AeroFront70mmMount'
  ])
});

export const TORAY_TECHNICAL_DATASHEETS = Object.freeze({
  T700S: Object.freeze({
    grade: 'T700S',
    document: 'T700S-Technical-Data-Sheet-1.pdf',
    revision: 'Rev. 4',
    date: '2018-04-13',
    resinSystem: '#2592 epoxy',
    cureTempC: 130,
    fiberVolumeFraction: 0.60,
    lotAverageOnly: true,
    fiber: Object.freeze({
      tensileStrengthPa: 4900e6,
      tensileModulusPa: 230e9,
      elongationPct: 2.1,
      densityKgM3: 1800,
      filamentDiameterUm: 7,
      yieldGPer1000m: Object.freeze({ '6K': 400, '12K': 800, '24K': 1650 }),
      ctePerC: -0.38e-6
    }),
    composite: Object.freeze({
      E1Pa: 134e9,
      XtPa: 2860e6,
      XcPa: 1450e6,
      YtPa: 81e6,
      inPlaneShearPa: 136e6,
      ilssPa: 86.9e6,
      flexuralStrengthPa: 1690e6,
      flexuralModulusPa: 120e9,
      elongationPct: 2.02
    }),
    unverifiedCltInputs: Object.freeze(['E2', 'G12', 'nu12', 'prepregFawGsm', 'resinContentPct', 'curedPlyThicknessMm'])
  }),
  T800H: Object.freeze({
    grade: 'T800H',
    document: 'T800H-Technical-Data-Sheet-1.pdf',
    revision: 'Rev. 1',
    date: '2018-04-13',
    resinSystem: '#2592 epoxy',
    cureTempC: 130,
    fiberVolumeFraction: 0.60,
    lotAverageOnly: true,
    fiber: Object.freeze({
      tensileStrengthPa: 5490e6,
      tensileModulusPa: 294e9,
      elongationPct: 1.9,
      densityKgM3: 1810,
      filamentDiameterUm: 5,
      yieldGPer1000m: Object.freeze({ '6K': 223, '12K': 445 }),
      ctePerC: -0.56e-6
    }),
    composite: Object.freeze({
      E1Pa: 168e9,
      XtPa: 2920e6,
      XcPa: 1550e6,
      YtPa: 97e6,
      inPlaneShearPa: 164e6,
      ilssPa: 88.5e6,
      flexuralStrengthPa: 1710e6,
      flexuralModulusPa: 147e9,
      elongationPct: 1.67
    }),
    unverifiedCltInputs: Object.freeze(['E2', 'G12', 'nu12', 'prepregFawGsm', 'resinContentPct', 'curedPlyThicknessMm'])
  }),
  T300: Object.freeze({
    grade: 'T300',
    document: 'T300-Technical-Data-Sheet-1.pdf',
    revision: 'Rev. 2025-04-22',
    date: '2025-04-22',
    resinSystem: '#2500 epoxy',
    cureTempC: 130,
    fiberVolumeFraction: 0.60,
    lotAverageOnly: true,
    fiber: Object.freeze({
      tensileStrengthPa: 3530e6,
      tensileModulusPa: 230e9,
      elongationPct: 1.5,
      densityKgM3: 1760,
      filamentDiameterUm: 7,
      yieldGPer1000m: Object.freeze({ '1K': 66, '3K': 198, '6K': 396 }),
      ctePerC: -0.41e-6
    }),
    composite: Object.freeze({
      E1Pa: 140e9,
      XtPa: 1820e6,
      XcPa: 1470e6,
      YtPa: 76e6,
      inPlaneShearPa: 95e6,
      ilssPa: 94.1e6,
      flexuralStrengthPa: 1790e6,
      flexuralModulusPa: 123e9,
      elongationPct: 1.26
    }),
    unverifiedCltInputs: Object.freeze(['E2', 'G12', 'nu12', 'prepregFawGsm', 'resinContentPct', 'curedPlyThicknessMm'])
  }),
  M40J: Object.freeze({
    grade: 'M40J',
    document: 'M40J-Technical-Data-Sheet-1.pdf',
    revision: 'Rev. 1',
    date: '2018-04-13',
    resinSystem: '#2592 epoxy',
    cureTempC: 130,
    fiberVolumeFraction: 0.60,
    lotAverageOnly: true,
    fiber: Object.freeze({
      tensileStrengthPa: 4400e6,
      tensileModulusPa: 377e9,
      elongationPct: 1.2,
      densityKgM3: 1770,
      filamentDiameterUm: 5,
      yieldGPer1000m: Object.freeze({ '6K': 225, '12K': 450 }),
      ctePerC: -0.83e-6
    }),
    composite: Object.freeze({
      E1Pa: 226e9,
      XtPa: 2500e6,
      XcPa: 1270e6,
      YtPa: 63e6,
      inPlaneShearPa: 123e6,
      ilssPa: 83.1e6,
      flexuralStrengthPa: 1560e6,
      flexuralModulusPa: 190e9,
      elongationPct: 1.11
    }),
    unverifiedCltInputs: Object.freeze(['E2', 'G12', 'nu12', 'prepregFawGsm', 'resinContentPct', 'curedPlyThicknessMm'])
  })
});

export const REV1_PLY_MATERIALS = Object.freeze({
  'UD-T700S': Object.freeze({ thicknessMm: 0.224, fawGsm: 150, curedGsm: 230 }),
  'UD-T800S': Object.freeze({ thicknessMm: 0.229, fawGsm: 150, curedGsm: 235 }),
  'WOV-T800S-TW200': Object.freeze({ thicknessMm: 0.30, fawGsm: 200, nominal: true })
});

export const REV1_FRAME_AND_FORK_ZONES = Object.freeze({
  DT: Object.freeze({ label: 'Down Tube (DT-1..9)', component: 'frame', anglesDeg: [0, 0, 45, -45, 90, -45, 45, 0, 0], defaultSpec: 'UD-T800S' }),
  TT: Object.freeze({ label: 'Top Tube (TT-1..9)', component: 'frame', anglesDeg: [0, 0, 45, -45, 90, -45, 45, 0, 0], defaultSpec: 'UD-T800S' }),
  ST: Object.freeze({ label: 'Seat Tube (ST-1..9)', component: 'frame', anglesDeg: [0, 45, -45, 0, 90, 0, -45, 45, 0], defaultSpec: 'UD-T700S' }),
  CSR: Object.freeze({ label: 'Chainstay Right (CSR-1..8)', component: 'frame', anglesDeg: [0, 45, 0, 0, 45, -45, 0, 0], defaultSpec: 'UD-T800S' }),
  CSL: Object.freeze({ label: 'Chainstay Left (CSL-1..6)', component: 'frame', anglesDeg: [0, 0, 45, -45, 0, 0], defaultSpec: 'UD-T800S' }),
  SS: Object.freeze({ label: 'Seatstay (SS-1..5)', component: 'frame', anglesDeg: [45, -45, 0, -45, 45], defaultSpec: 'UD-T700S' }),
  BB: Object.freeze({ label: 'Bottom Bracket (BB-1..10)', component: 'frame', anglesDeg: [0, 0, 90, 45, -45, 0, -45, 45, 90, 0], defaultSpec: 'UD-T800S', wovenPlies: [0] }),
  FS: Object.freeze({ label: 'Fork Steerer (FS-1..7)', component: 'fork', anglesDeg: [0, 45, -45, 0, 90, 0, 0], defaultSpec: 'UD-T800S', wovenPlies: [6] }),
  FC: Object.freeze({ label: 'Fork Crown (FC-1..5)', component: 'fork', anglesDeg: [0, 0, 45, -45, 0], defaultSpec: 'UD-T800S', wovenPlies: [0, 4] }),
  FB: Object.freeze({ label: 'Fork Blades (FB-1..7)', component: 'fork', anglesDeg: [0, 0, 45, -45, 90, 0, 0], defaultSpec: 'UD-T800S', wovenPlies: [6] })
});

export function buildTestLaminateSchedule({
  zone = 'DT',
  grade = 'T800H',
  syntheticTransverseOverrides = { E2: 10e9, G12: 5e9, nu12: 0.3 }
} = {}) {
  const zoneDef = REV1_FRAME_AND_FORK_ZONES[zone];
  const tds = TORAY_TECHNICAL_DATASHEETS[grade];
  if (!zoneDef) throw new Error('Unknown Rev-1 zone: ' + zone);
  if (!tds) throw new Error('Unknown Toray datasheet grade: ' + grade);
  const spec = REV1_PLY_MATERIALS[zoneDef.defaultSpec];
  const wovenSet = new Set(zoneDef.wovenPlies || []);
  const material = {
    name: tds.grade + '_LOT_AVG_TEST',
    E1: tds.composite.E1Pa,
    E2: syntheticTransverseOverrides.E2,
    G12: syntheticTransverseOverrides.G12,
    nu12: syntheticTransverseOverrides.nu12,
    isTestOnly: true,
    hasUnverifiedTransverseInputs: true
  };
  return {
    revision: 'REV-1-ISSUE-A-TEST',
    zone,
    zoneLabel: zoneDef.label,
    component: zoneDef.component,
    grade: tds.grade,
    stepReference: TEMPORARY_STEP_REFERENCE,
    governance: GOVERNANCE_STATUS,
    plies: zoneDef.anglesDeg.map((angleDeg, idx) => {
      const woven = wovenSet.has(idx);
      const plySpec = woven ? REV1_PLY_MATERIALS['WOV-T800S-TW200'] : spec;
      return {
        angleDeg,
        thicknessMm: plySpec.thicknessMm,
        spec: woven ? 'WOV-T800S-TW200' : zoneDef.defaultSpec,
        material
      };
    })
  };
}
