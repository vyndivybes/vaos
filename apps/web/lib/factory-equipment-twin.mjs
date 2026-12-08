/**
 * 2-Line Carbon Bicycle Frame & Fork Factory Digital Twin — Equipment & Section Telemetry.
 * Provides isolated section dashboards, live/scenario parameter shapes, and shareable
 * operational analytics JSON without claiming physical OT/PLC connection.
 */

export const FACTORY_TWO_LINE_SECTIONS = Object.freeze([
  Object.freeze({
    id: 'kitting-cold-storage',
    line: 'SHARED',
    name: 'Cold Storage & Ply Cutter',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'FRZ-01', name: '-18°C Prepreg Freezer', state: 'ACTIVE', tempC: -18.2, outTimeRemainingHrs: 42 },
      { id: 'CUT-01', name: 'CNC Ultrasonic Ply Cutter', state: 'ACTIVE', utilizationPct: 84, nestEfficiencyPct: 91.4 },
    ],
    metrics: { cycleTimeMin: 14, wipUnits: 36, oeePct: 86.2, energyKw: 18.4 },
    details: 'T700S/T800 prepreg kits nested for Line 1 (Frames) & Line 2 (Forks).',
  }),
  Object.freeze({
    id: 'cleanroom-layup',
    line: 'LINE_1_FRAME_AND_LINE_2_FORK',
    name: 'Cleanroom Layup & Roller Tables',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'LAY-L1', name: 'Line 1 Frame Layup Stations (x4)', state: 'ACTIVE', rhPct: 44, tempC: 21.0 },
      { id: 'LAY-L2', name: 'Line 2 Fork Layup Stations (x2)', state: 'ACTIVE', rhPct: 44, tempC: 21.0 },
      { id: 'RLR-01', name: 'Modular Powered Roller Transfer Line', state: 'ACTIVE', speedMpm: 6.5 },
    ],
    metrics: { cycleTimeMin: 38, wipUnits: 28, oeePct: 83.5, energyKw: 14.2 },
    details: 'ISO Class 8 positive-pressure bay with silicone/nylon bladder pressure checks.',
  }),
  Object.freeze({
    id: 'molding-curing',
    line: 'LINE_1_AND_LINE_2',
    name: 'Die Crane, Presses & Autoclave',
    status: 'BOTTLENECK_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'CRN-01', name: '1T Aluminum Die Lifting Bridge Crane', state: 'STANDBY', loadKg: 0, maxLoadKg: 1000 },
      { id: 'PRS-L1', name: 'Line 1 Frame Compression Presses (200T)', state: 'CURING', platenTempC: 148.5, pressureBar: 7.2 },
      { id: 'PRS-L2', name: 'Line 2 Fork Compression Presses (100T)', state: 'CURING', platenTempC: 145.0, pressureBar: 6.8 },
      { id: 'ACL-01', name: 'Composite Curing Autoclave', state: 'CURING', tempC: 135.0, vacuumMbar: 980 },
    ],
    metrics: { cycleTimeMin: 62, wipUnits: 24, oeePct: 79.1, energyKw: 68.5 },
    details: 'Primary cycle bottleneck (+18 min queue). Crane interlocks active.',
  }),
  Object.freeze({
    id: 'cnc-paint-robot',
    line: 'SHARED',
    name: 'CNC Trimming & Paint Booth Robot',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'CNC-01', name: '5-Axis Frame/Fork CNC Trimming Cell', state: 'ACTIVE', spindleRpm: 14000 },
      { id: 'ROB-PNT', name: '6-Axis ATEX Paint Booth Robot Arm', state: 'SPRAYING', coatThicknessUm: 42, vocFilterPct: 96 },
    ],
    metrics: { cycleTimeMin: 26, wipUnits: 18, oeePct: 85.0, energyKw: 31.0 },
    details: 'Automated primer/clearcoat with downdraft HEPA carbon-dust extraction.',
  }),
  Object.freeze({
    id: 'iso-4210-qa-lab',
    line: 'QUALITY',
    name: 'ISO 4210 Quality & NDT Testing Lab',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'ISO-IMP', name: 'ISO 4210 Falling-Mass Impact Rig', state: 'READY', lastResult: 'PASS_SCENARIO' },
      { id: 'ISO-FAT', name: 'Pedalling & Horizontal Fatigue Rigs', state: 'TESTING', cyclesCompleted: 64200, targetCycles: 100000 },
      { id: 'NDT-01', name: 'Ultrasonic Phased-Array Void Scanner', state: 'ACTIVE', fpyPct: 98.3 },
    ],
    metrics: { cycleTimeMin: 45, wipUnits: 6, oeePct: 91.2, energyKw: 9.8 },
    details: 'Dedicated frame & fork fatigue/impact certification + 3-point bend witness coupons.',
  }),
  Object.freeze({
    id: 'store-packing-robot',
    line: 'LOGISTICS',
    name: 'Store & Packing Robot Cell',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'ROB-PCK', name: '6-Axis Store & Palletizing Robot Arm', state: 'PACKING', cartonsPerHr: 22 },
      { id: 'STR-01', name: 'Finished Goods & Hardware Rack', state: 'ACTIVE', occupancyPct: 68 },
    ],
    metrics: { cycleTimeMin: 9, wipUnits: 16, oeePct: 92.4, energyKw: 7.6 },
    details: 'Automated carton erection, foam insert, QR/serial labeling & palletizing.',
  }),
  Object.freeze({
    id: 'receiving-iqc-store01',
    line: 'SHARED',
    name: 'Receiving, IQC & Store 01',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'IQC-01', name: 'Incoming Prepreg COA & Moisture Bench', state: 'READY', rhPct: 45 },
      { id: 'STR-00', name: 'Store 01 Raw Material & Hardware Cages', state: 'ACTIVE', occupancyPct: 68 },
    ],
    metrics: { cycleTimeMin: 12, wipUnits: 42, oeePct: 90.0, energyKw: 4.5 },
    details: 'Incoming T700S/T800 prepreg roll inspection, resin batch quarantine, BB/dropout kits.',
  }),
  Object.freeze({
    id: 'bonding-frame-dressing',
    line: 'LINE_1_AND_LINE_2',
    name: 'Bonding & Frame Dressing',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'BND-01', name: 'BB & Dropout Epoxy Bonding Jigs', state: 'ACTIVE', cureTempC: 65.0 },
      { id: 'SND-01', name: 'Downdraft Wet/Dry Sanding Booths', state: 'ACTIVE', hepaPct: 96 },
    ],
    metrics: { cycleTimeMin: 24, wipUnits: 19, oeePct: 84.8, energyKw: 16.2 },
    details: 'Post-cure adhesive bonding, internal cable routing prep, and HEPA carbon-dust extraction.',
  }),
  Object.freeze({
    id: 'dispatch-staging',
    line: 'LOGISTICS',
    name: 'Dispatch & Carrier Staging',
    status: 'IDLE_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'DSP-01', name: 'Pallet Scale & QR Manifest Terminal', state: 'READY', stagedPallets: 4 },
    ],
    metrics: { cycleTimeMin: 8, wipUnits: 12, oeePct: 94.0, energyKw: 2.1 },
    details: 'Finished-goods pallet staging, serial/QR manifest verification, and VYNDI OS dispatch handoff.',
  }),
  Object.freeze({
    id: 'plant-utilities-ehs',
    line: 'FACILITIES',
    name: 'Plant Utilities, Maint & EHS',
    status: 'RUNNING_SCENARIO',
    telemetryAuthority: 'SCENARIO_ONLY',
    equipment: [
      { id: 'CMP-01', name: 'Oil-Free Rotary-Screw Compressors', state: 'ACTIVE', pressureBar: 8.0 },
      { id: 'CHL-01', name: 'Press & Autoclave Chiller Loop', state: 'ACTIVE', tempC: 18.0 },
      { id: 'GEN-01', name: '3-Phase Backup Generator', state: 'STANDBY', fuelPct: 95 },
      { id: 'VOC-01', name: 'Centralized VOC & Dust Scrubber', state: 'ACTIVE', airflowPct: 94 },
    ],
    metrics: { cycleTimeMin: 0, wipUnits: 0, oeePct: 97.5, energyKw: 28.0 },
    details: 'Bladder air supply, closed-loop cooling, mid-cure backup power, and EHS extraction.',
  }),
]);

export function getIsolatedSectionDashboard(sectionId) {
  const section = FACTORY_TWO_LINE_SECTIONS.find((s) => s.id === sectionId) || FACTORY_TWO_LINE_SECTIONS[0];
  return Object.freeze({
    schemaVersion: 'vaos.factory-section-dashboard.v1',
    telemetryAuthority: section.telemetryAuthority,
    physicalOtConnected: false,
    section,
  });
}

export function exportFactoryAnalyticsPayload({ lineFilter = 'ALL' } = {}) {
  const sections = lineFilter === 'ALL'
    ? FACTORY_TWO_LINE_SECTIONS
    : FACTORY_TWO_LINE_SECTIONS.filter((s) => s.line.includes(lineFilter));
  const totalWip = sections.reduce((sum, s) => sum + s.metrics.wipUnits, 0);
  const avgOeePct = sections.length
    ? Number((sections.reduce((sum, s) => sum + s.metrics.oeePct, 0) / sections.length).toFixed(1))
    : 0;
  const totalEnergyKw = Number(sections.reduce((sum, s) => sum + s.metrics.energyKw, 0).toFixed(1));
  return Object.freeze({
    schemaVersion: 'vaos.factory-operational-analytics.v1',
    generatedAt: new Date().toISOString(),
    telemetryAuthority: 'SCENARIO_ONLY',
    physicalOtConnected: false,
    summary: Object.freeze({ sectionCount: sections.length, totalWip, avgOeePct, totalEnergyKw }),
    sections,
  });
}
