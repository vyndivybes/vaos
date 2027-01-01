import {
  Engine, Scene, ArcRotateCamera, Vector3, Color3, Color4,
  HemisphericLight, DirectionalLight, ShadowGenerator, GlowLayer,
  CreateBox, CreateLineSystem, PBRMaterial, PointerEventTypes,
  RegisterRay, LoadAssetContainerAsync, TransformNode
} from './vendor/babylon-factory-9.38.1.mjs';

const T_INIT_START = performance.now();
const canvas = document.getElementById('renderCanvas');
const signageLayer = document.getElementById('signage-layer');
const hudStatus = document.getElementById('hud-status');
const deptDirectory = document.getElementById('dept-directory');
const selMachine = document.getElementById('sel-machine');
const selArch = document.getElementById('sel-arch');
const archKpis = document.getElementById('arch-kpis');
const archBehaviourNote = document.getElementById('arch-behaviour-note');
const wipReconcileNote = document.getElementById('wip-reconcile-note');
const simSlider = document.getElementById('sim-slider');
const simClock = document.getElementById('sim-clock');
const dockTelemetry = document.getElementById('dock-telemetry');
const btnPlay = document.getElementById('btn-play');
const selSpeed = document.getElementById('sel-speed');
const contextInspector = document.getElementById('context-inspector');
const inspectorTitle = document.getElementById('inspector-title');
const machineInspector = document.getElementById('machine-inspector');
const v28Kpis = document.getElementById('v28-kpis');
const activeOpsList = document.getElementById('active-ops-list');
const presModal = document.getElementById('presentation-modal');
const presImg = document.getElementById('pres-img');
const modeBanner = document.getElementById('twin-mode-banner');

const state = {
  playing: true,
  speed: 60,
  simTimeMin: 2000,
  lastEvaluatedMin: -1,
  renderMode: 'performance', // 'performance' (>=30 FPS) | 'high-detail'
  cutaway: true,
  cutawayWallsHidden: [],
  showSignage: true,
  isolated: false,
  showFlow: false, // P1: OFF by default
  heatmap: false,
  mouldOpen: false,
  ansysActive: false,
  productStudioActive: false,
  productTier: 'Latitude',
  productSize: 'M',
  productExploded: false,
  aeroYawDeg: 0,
  twinRevealActive: false,
  twinRevealX: -24.0,
  faultViewActive: false,
  faultMachines: [],
  financeGst: 5,
  financeDays: 30,
  selectedMachineId: null,
  selectedDeptId: null,
  openDrawer: null,
  archIndex: 1, // Default ARCH-B
  loadedMachines: 0,
  loadedV28Assets: [],
  lod350AssetsLoaded: [],
  v28IntegratedStations: [],
  spineAssetsLoaded: [],
  registryLoaded: false,
  startupMs: 0,
  errors: [],
};

const hex = (h) => Color3.FromHexString(h);

async function init() {
  RegisterRay();
  const engine = new Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const scene = new Scene(engine);
  scene.useRightHandedSystem = true;
  scene.skipPointerMovePicking = true;
  scene.autoClear = true;
  scene.autoClearDepthAndStencil = true;
  const FACTORY_BG = new Color4(0.84, 0.88, 0.92, 1.0);
  const STUDIO_BG = new Color4(0.043, 0.071, 0.125, 1.0);
  scene.clearColor = FACTORY_BG.clone();
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType = 1; // ACES Filmic
  scene.imageProcessingConfiguration.exposure = 1.06;
  scene.imageProcessingConfiguration.contrast = 1.12;
  scene.imageProcessingConfiguration.vignetteEnabled = false;

  // Canonical VAOS overview framing: +alpha (+74 deg) looks from South (+Z) toward North (-Z)
  const camera = new ArcRotateCamera('factory-cam', 1.29, 0.92, 44.0, new Vector3(0, 0.8, 0.0), scene);
  camera.fov = Math.PI / 4;
  camera.lowerRadiusLimit = 1.0;
  camera.upperRadiusLimit = 95;
  camera.lowerBetaLimit = 0.06;
  camera.upperBetaLimit = 1.52;
  camera.wheelDeltaPercentage = 0.035;
  camera.panningSensibility = 140;
  camera.attachControl(canvas, true);

  // Bright, spacious architectural daylight factory lighting
  const hemi = new HemisphericLight('hemi', new Vector3(0.15, 1.0, 0.12), scene);
  hemi.intensity = 1.05;
  hemi.diffuse = hex('#f8fafc');
  hemi.groundColor = hex('#94a3b8');

  const sun = new DirectionalLight('key', new Vector3(0.48, -1.0, -0.38), scene);
  sun.position = new Vector3(-20, 36, 18);
  sun.diffuse = hex('#fffbf2');
  sun.intensity = 1.75;

  const rimLight = new DirectionalLight('rim', new Vector3(-0.55, -0.82, 0.52), scene);
  rimLight.position = new Vector3(24, 24, -18);
  rimLight.diffuse = hex('#dbeafe');
  rimLight.intensity = 0.48;

  // High-Detail rendering layers (soft architectural shadows + restrained emissive glow)
  const shadowGen = new ShadowGenerator(2048, sun);
  shadowGen.useBlurExponentialShadowMap = true;
  shadowGen.blurKernel = 10;
  shadowGen.darkness = 0.55;

  const glow = new GlowLayer('glow', scene, { mainTextureRatio: 0.35, blurKernelSize: 16 });
  glow.intensity = 0.28;

  const setRenderMode = (mode) => {
    const isHigh = mode === 'high-detail';
    state.renderMode = isHigh ? 'high-detail' : 'performance';
    engine.setHardwareScalingLevel(isHigh ? 1.0 : 1.55);
    scene.shadowsEnabled = isHigh;
    sun.shadowEnabled = isHigh;
    const sm = shadowGen.getShadowMap();
    if (sm) sm.refreshRate = isHigh ? 1 : 0;
    glow.isEnabled = isHigh;
    document.getElementById('btn-mode-perf').classList.toggle('active', !isHigh);
    document.getElementById('btn-mode-high').classList.toggle('active', isHigh);
    updateHudStatus();
  };

  const mat = (name, color, metallic = 0.15, roughness = 0.45, emissive = null, alpha = 1.0, freeze = true) => {
    const m = new PBRMaterial(name, scene);
    m.albedoColor = hex(color);
    m.metallic = metallic;
    m.roughness = roughness;
    m.alpha = alpha;
    if (emissive) m.emissiveColor = hex(emissive);
    if (freeze) m.freeze();
    return m;
  };

  const [factoryData, desTrace, assetRegistry] = await Promise.all([
    fetch('./data/factory_data.json').then((r) => r.json()),
    fetch('./data/des_trace_3899.json').then((r) => r.json()),
    fetch('./data/engineering_asset_registry.json').then((r) => r.json()).catch(() => ({ machines: {} })),
  ]);
  const registryMachines = assetRegistry.machines || {};
  state.registryLoaded = Object.keys(registryMachines).length > 0;

  const ops = desTrace.operations || [];
  const machines = factoryData.machines || [];
  const facilitiesMeta = factoryData.facilities_meta || [];
  const reconciledBays = factoryData.reconciled_bays || [];
  const canonicalSpine = factoryData.canonical_spine || {};
  const machinePosById = new Map(machines.map((m) => [m.id, new Vector3(m.x, 0, m.z)]));

  // --- 1. BRIGHT, SPACIOUS 44 x 28 m ARCHITECTURAL FACTORY HALL (V2 REV 2 ZONED U-FLOW) ---
  const mSlab = mat('slab', '#d4dce6', 0.06, 0.42);
  const mAisle = mat('aisle', '#94a3b8', 0.08, 0.52);
  const mYellow = mat('safetyYellow', '#eab308', 0.18, 0.36);
  const mWhiteLine = mat('whiteLine', '#f8fafc', 0.05, 0.42);
  const mWall = mat('wall', '#e2e8f0', 0.12, 0.58);
  const mWallDado = mat('wallDado', '#cbd5e1', 0.16, 0.52);
  const mCol = mat('steelCol', '#475569', 0.72, 0.32);
  const mDuct = mat('hvacDuct', '#cbd5e1', 0.65, 0.32);
  const mLed = mat('ledBay', '#ffffff', 0.0, 0.10, '#e0f2fe');
  const mDock = mat('dockDoor', '#64748b', 0.48, 0.40);
  const mDockFrame = mat('dockFrame', '#eab308', 0.20, 0.36);
  const mPdb = mat('pdbPanel', '#1e293b', 0.50, 0.34, '#0284c7');
  const mCyan = mat('cyanStrip', '#0284c7', 0.15, 0.35);
  const mApron = mat('apron', '#cbd5e1', 0.12, 0.56);
  const mGlass = mat('glass', '#bae6fd', 0.10, 0.10, null, 0.28);
  const mRoomGlass = mat('roomGlass', '#e0f2fe', 0.08, 0.08, null, 0.22);
  const mMullion = mat('mullion', '#64748b', 0.68, 0.32);
  const mGranite = mat('graniteSlab', '#334155', 0.18, 0.22);
  const mContactAo = mat('contactAo', '#0f172a', 0.0, 0.92, null, 0.17);

  const factoryHallMeshes = [];
  const mkBox = (name, w, h, d, x, y, z, material, pickable = false, freeze = true, trackHall = true) => {
    const b = CreateBox(name, { width: w, height: h, depth: d }, scene);
    b.position.set(x, y, z);
    b.material = material;
    b.isPickable = pickable;
    b.receiveShadows = true;
    if (freeze) b.freezeWorldMatrix();
    if (trackHall) factoryHallMeshes.push(b);
    return b;
  };

  mkBox('hall-slab', 44.0, 0.24, 28.0, 0, -0.12, 0, mSlab);
  mkBox('hall-base', 44.3, 0.44, 28.3, 0, -0.46, 0, mCol);
  for (const s of [-1, 1]) {
    mkBox(`trim-ew-${s}`, 44.34, 0.06, 0.08, 0, -0.24, s * 14.12, mCyan);
    mkBox(`trim-ns-${s}`, 0.08, 0.06, 28.34, s * 22.12, -0.24, 0, mCyan);
  }

  // Subtle architectural 2m x 2m satin epoxy expansion joint grid
  const floorGridLines = [];
  for (let gx = -22; gx <= 22; gx += 2) {
    floorGridLines.push([new Vector3(gx, 0.005, -14), new Vector3(gx, 0.005, 14)]);
  }
  for (let gz = -14; gz <= 14; gz += 2) {
    floorGridLines.push([new Vector3(-22, 0.005, gz), new Vector3(22, 0.005, gz)]);
  }
  const floorGrid = CreateLineSystem('epoxy-floor-grid', { lines: floorGridLines }, scene);
  floorGrid.color = hex('#b0becd');
  floorGrid.alpha = 0.65;
  floorGrid.isPickable = false;
  floorGrid.freezeWorldMatrix();
  factoryHallMeshes.push(floorGrid);

  // V2 Rev 2: Dedicated 3.0 m Central East-West Main Logistics Spine (z: -1.5..1.5, zero room overlap)
  mkBox('aisle-ew', 43.6, 0.014, 3.0, 0, 0.008, 0, mAisle);
  for (const s of [-1, 1]) {
    mkBox(`line-ew-${s}`, 43.6, 0.016, 0.10, 0, 0.011, s * 1.52, mYellow);
  }
  // Dashed center lane + directional U-flow chevrons along the central spine
  for (let dx = -20; dx <= 20; dx += 2.5) {
    mkBox(`spine-dash-${dx}`, 1.1, 0.016, 0.06, dx, 0.011, 0, mWhiteLine);
  }
  const chevronLines = [];
  // North lane West->East U-flow markers & South lane East->West return markers
  for (let cx = -16; cx <= 16; cx += 8) {
    chevronLines.push([new Vector3(cx - 0.5, 0.022, -0.95), new Vector3(cx + 0.3, 0.022, -0.75), new Vector3(cx - 0.5, 0.022, -0.55)]);
    chevronLines.push([new Vector3(cx + 0.5, 0.022, 0.55), new Vector3(cx - 0.3, 0.022, 0.75), new Vector3(cx + 0.5, 0.022, 0.95)]);
  }
  // East turnaround chevron (North->South at East end)
  chevronLines.push([new Vector3(20.1, 0.022, -0.45), new Vector3(20.4, 0.022, 0.35), new Vector3(20.7, 0.022, -0.45)]);
  const spineChevrons = CreateLineSystem('spine-uflow-chevrons', { lines: chevronLines }, scene);
  spineChevrons.color = hex('#f8fafc');
  spineChevrons.alpha = 0.85;
  spineChevrons.isPickable = false;
  spineChevrons.freezeWorldMatrix();
  factoryHallMeshes.push(spineChevrons);

  const wallH = 5.6;
  // North Wall with V2 Rev 2 NW Receiving Inbound Dock (x: -20.8..-16.2, center -18.5)
  const wallsNorth = [
    mkBox('wall-north-w', 1.3, wallH, 0.22, -21.45, wallH / 2, -14.1, mWall),
    mkBox('wall-north-dock-hdr', 4.6, wallH - 3.6, 0.22, -18.5, 3.6 + (wallH - 3.6) / 2, -14.1, mWall),
    mkBox('DOCK-WEST-INBOUND', 4.5, 3.6, 0.16, -18.5, 1.8, -14.04, mDock),
    mkBox('dock-nw-lintel', 4.8, 0.18, 0.28, -18.5, 3.68, -14.02, mDockFrame),
    mkBox('dock-nw-frame-w', 0.18, 3.6, 0.24, -20.8, 1.8, -14.02, mDockFrame),
    mkBox('dock-nw-frame-e', 0.18, 3.6, 0.24, -16.2, 1.8, -14.02, mDockFrame),
    mkBox('wall-north-low', 38.3, 2.2, 0.22, 2.95, 1.1, -14.1, mWall),
    mkBox('wall-north-top', 38.3, 1.2, 0.22, 2.95, 5.0, -14.1, mWall),
    mkBox('wall-north-glass', 38.0, 2.2, 0.08, 2.95, 3.3, -14.1, mGlass),
  ];
  mkBox('DOCK-NW-INBOUND-APRON', 4.8, 0.022, 1.3, -18.5, 0.012, -13.35, mApron);
  state.spineAssetsLoaded.push('DOCK-WEST-INBOUND');

  const wallsWest = [
    mkBox('wall-west-low', 0.22, 2.4, 28.2, -22.1, 1.2, 0, mWall),
    mkBox('wall-west-top', 0.22, 1.2, 28.2, -22.1, 5.0, 0, mWall),
    mkBox('wall-west-glass', 0.08, 2.0, 27.6, -22.1, 3.4, 0, mGlass),
  ];

  const wallsEast = [
    mkBox('wall-east-low', 0.22, 2.4, 28.2, 22.1, 1.2, 0, mWall),
    mkBox('wall-east-top', 0.22, 1.2, 28.2, 22.1, 5.0, 0, mWall),
    mkBox('wall-east-glass', 0.08, 2.0, 27.6, 22.1, 3.4, 0, mGlass),
  ];

  // South Wall with V2 Rev 2 SW Dispatch Outbound Dock (x: -12.45..-7.85, center -10.15)
  mkBox('DOCK-SE-OUTBOUND-APRON', 4.8, 0.022, 1.3, -10.15, 0.012, 13.35, mApron);
  state.spineAssetsLoaded.push('DOCK-SE-OUTBOUND');

  const wallsSouth = [
    mkBox('wall-south-w', 9.65, wallH, 0.22, -17.275, wallH / 2, 14.1, mWall),
    mkBox('wall-south-dock-hdr', 4.6, wallH - 3.6, 0.22, -10.15, 3.6 + (wallH - 3.6) / 2, 14.1, mWall),
    mkBox('DOCK-SE-OUTBOUND-DOOR', 4.5, 3.6, 0.16, -10.15, 1.8, 14.04, mDock),
    mkBox('DOCK-SE-OUTBOUND-FRAME-W', 0.18, 3.6, 0.24, -12.45, 1.8, 14.02, mDockFrame),
    mkBox('DOCK-SE-OUTBOUND-FRAME-E', 0.18, 3.6, 0.24, -7.85, 1.8, 14.02, mDockFrame),
    mkBox('DOCK-SE-OUTBOUND-HDR', 4.8, 0.18, 0.28, -10.15, 3.68, 14.02, mDockFrame),
    mkBox('wall-south-e', 29.95, wallH, 0.22, 7.125, wallH / 2, 14.1, mWall),
  ];

  const overheadGroup = [];
  for (const x of [-21.8, -14.5, -7.25, 0, 7.25, 14.5, 21.8]) {
    wallsNorth.push(mkBox(`col-n-${x}`, 0.34, wallH, 0.34, x, wallH / 2, -13.85, mCol));
    wallsSouth.push(mkBox(`col-s-${x}`, 0.34, wallH, 0.34, x, wallH / 2, 13.85, mCol));
    overheadGroup.push(mkBox(`truss-${x}`, 0.24, 0.38, 27.8, x, wallH - 0.22, 0, mCol));
  }
  for (const z of [-7.5, 7.5]) {
    overheadGroup.push(mkBox(`hvac-duct-${z}`, 40.0, 0.44, 0.56, 0, wallH - 0.62, z, mDuct));
    for (const x of [-16, -8, 0, 8, 16]) {
      overheadGroup.push(mkBox(`led-${x}-${z}`, 2.4, 0.08, 0.30, x, wallH - 0.42, z + 1.8, mLed));
    }
  }

  // Relocated cleanly inside Tool Booth & Utilities bay (x: 2.5..10.2, z: -7.1..-1.8)
  mkBox('PDB-01', 0.65, 2.05, 0.56, 9.3, 1.025, -2.5, mPdb);
  state.spineAssetsLoaded.push('PDB-01');
  mkBox('TOOL-CONTROL-01-BASE', 1.4, 1.0, 0.7, 3.5, 0.50, -2.5, mCol);
  mkBox('TOOL-CONTROL-01-SCR', 1.1, 0.42, 0.08, 3.5, 1.28, -2.55, mPdb);
  state.spineAssetsLoaded.push('TOOL-CONTROL-01');

  // V2 Rev 2: Align NW Receiving gantry crane cleanly inside Receiving bay (-21.3..-15.7, z=-13.3..-8.2)
  mkBox('crane-rail-w', 0.20, 0.24, 5.2, -21.2, 4.15, -10.75, mYellow);
  mkBox('crane-rail-e', 0.20, 0.24, 5.2, -15.7, 4.15, -10.75, mYellow);
  mkBox('BRIDGE-CRANE-01-GIRDER-N', 5.8, 0.28, 0.22, -18.45, 4.38, -11.1, mYellow);
  mkBox('BRIDGE-CRANE-01-GIRDER-S', 5.8, 0.28, 0.22, -18.45, 4.38, -10.5, mYellow);
  mkBox('BRIDGE-CRANE-01-HOIST', 0.95, 0.40, 0.75, -18.45, 4.02, -10.8, mCol);

  // V2 Rev 2: Physical 3D HEPA Glass Partition Wall at Z = -8.05 m (separating NE Autoclave from -P Frame Dressing)
  const mHepaGlass = mat('v2-hepa-glass', '#fda4af', 0.10, 0.14, null, 0.26, false);
  const mHepaFrame = mat('v2-hepa-frame', '#e11d48', 0.45, 0.35, null, 1.0, false);
  mkBox('V2-HEPA-WALL-GLASS', 10.9, 2.5, 0.08, 16.0, 1.30, -8.05, mHepaGlass);
  mkBox('V2-HEPA-WALL-HEADER', 10.9, 0.16, 0.16, 16.0, 2.60, -8.05, mHepaFrame);
  mkBox('V2-HEPA-WALL-BASE', 10.9, 0.16, 0.18, 16.0, 0.08, -8.05, mHepaFrame);
  for (let hx = 10.6; hx <= 21.5; hx += 2.72) {
    mkBox(`V2-HEPA-MULLION-${hx.toFixed(1)}`, 0.12, 2.6, 0.16, hx, 1.30, -8.05, mCol);
  }

  // V2 Rev 2: High-bay LED strips tucked at roof height inside overheadGroup (hidden cleanly in cutaway)
  const mV2LedStrip = mat('v2-led-strip', '#ffffff', 0.05, 0.15, '#e0f2fe', 0.95, false);
  for (let lx = -16; lx <= 16; lx += 8) {
    overheadGroup.push(mkBox(`V2-LED-NORTH-${lx}`, 3.2, 0.08, 0.28, lx, wallH - 0.35, -7.2, mV2LedStrip));
    overheadGroup.push(mkBox(`V2-LED-SOUTH-${lx}`, 3.2, 0.08, 0.28, lx, wallH - 0.35, 7.2, mV2LedStrip));
  }

  // === V2 REV 2 REALISTIC INDUSTRIAL EQUIPMENT & DEPARTMENT-SPECIFIC ARCHITECTURAL STAGING ===
  const mSteelBright = mat('v2-steel-bright', '#cbd5e1', 0.82, 0.26);
  const mSteelDark = mat('v2-steel-dark', '#334155', 0.72, 0.34);
  const mN2Blue = mat('v2-n2-cyl', '#0284c7', 0.42, 0.32);
  const mOvenBody = mat('v2-bond-oven', '#64748b', 0.48, 0.38);
  const mBeaconGreen = mat('v2-beacon-grn', '#22c55e', 0.1, 0.2, '#16a34a');
  const mCleanGlass = mat('v2-clean-glass', '#bae6fd', 0.08, 0.08, null, 0.22, false);

  // 1) NE Autoclave Utility Skid: 6x High-Pressure N2 Cylinders + Vacuum Skid + Exhaust Chimney
  for (let ni = 0; ni < 6; ni++) {
    const cx = 19.2 + (ni % 3) * 0.48;
    const cz = -12.6 + Math.floor(ni / 3) * 0.52;
    mkBox(`V2-N2-CYL-${ni}`, 0.30, 1.72, 0.30, cx, 0.86, cz, mN2Blue);
    mkBox(`V2-N2-CAP-${ni}`, 0.14, 0.24, 0.14, cx, 1.84, cz, mSteelBright);
  }
  mkBox('V2-N2-RACK-RAIL', 1.75, 0.10, 1.25, 19.68, 1.15, -12.34, mYellow);
  mkBox('V2-VAC-SKID-BASE', 1.8, 0.22, 1.2, 19.6, 0.11, -10.3, mSteelDark);
  mkBox('V2-VAC-PUMP-BODY', 1.1, 0.78, 0.72, 19.4, 0.61, -10.3, mSteelBright);
  mkBox('V2-VAC-CTRL-PANEL', 0.45, 1.35, 0.55, 20.25, 0.88, -10.3, mPdb);
  mkBox('V2-AC-EXHAUST-V', 0.42, 4.4, 0.42, 17.8, 2.9, -12.6, mSteelBright);
  overheadGroup.push(mkBox('V2-AC-EXHAUST-H', 3.4, 0.38, 0.38, 16.1, wallH - 0.55, -12.6, mSteelBright));

  // 2) Mandatory 45 C Secondary-Bonding Oven (SPARK-10/11, +4.5 kW) in Cure Bay
  mkBox('V2-BOND-OVEN-45C', 2.2, 2.05, 1.55, 11.9, 1.025, -12.2, mOvenBody);
  mkBox('V2-BOND-OVEN-DOOR-L', 0.92, 1.72, 0.08, 11.4, 1.02, -11.4, mSteelBright);
  mkBox('V2-BOND-OVEN-DOOR-R', 0.92, 1.72, 0.08, 12.4, 1.02, -11.4, mSteelBright);
  mkBox('V2-BOND-OVEN-BEACON', 0.20, 0.24, 0.20, 12.75, 2.18, -11.6, mBeaconGreen);

  // 3) Overhead Industrial Roof Trusses (inside overheadGroup so Auto Cutaway hides cleanly)
  for (let tx = -18; tx <= 18; tx += 9) {
    overheadGroup.push(mkBox(`V2-TRUSS-TOP-${tx}`, 0.22, 0.20, 27.6, tx, wallH - 0.12, 0, mSteelDark));
    overheadGroup.push(mkBox(`V2-TRUSS-BOT-${tx}`, 0.16, 0.14, 27.6, tx, wallH - 0.48, 0, mCol));
  }

  // 4) Composite Layup Cleanroom (+P) Glass Front Partition along Z = -1.85 m (x: -8.8..2.1)
  mkBox('V2-CLEANROOM-GLASS-S', 10.9, 2.4, 0.08, -3.35, 1.25, -1.85, mCleanGlass);
  mkBox('V2-CLEANROOM-HDR-S', 10.9, 0.14, 0.16, -3.35, 2.50, -1.85, mSteelBright);
  for (let gx = -8.7; gx <= 2.1; gx += 2.7) {
    mkBox(`V2-CLEANROOM-MUL-${gx.toFixed(1)}`, 0.10, 2.5, 0.14, gx, 1.25, -1.85, mCol);
  }

  // 5) Department-Specific Grounded Architectural Staging (Paint VOC plenum, Frame QA granite plinth, Office airlock)
  mkBox('V2-PAINT-PLENUM', 0.65, 2.4, 5.2, 21.1, 1.2, 8.35, mDuct);
  mkBox('V2-QA-GRANITE-PLINTH', 1.6, 0.82, 1.1, 12.8, 0.41, 4.6, mGranite);
  mkBox('V2-OFFICE-AIRLOCK-DIV', 6.5, 1.35, 0.08, -18.15, 0.675, 5.6, mRoomGlass);
  mkBox('V2-OFFICE-DESK-PLINTH', 2.6, 0.74, 0.9, -18.15, 0.37, 3.6, mWallDado);

  // 6) Industrial Safety Bollards guarding NW Receiving, SW Dispatch, and ISO Lab Safety Perimeter
  const bollardPts = [
    [-21.2, -13.2], [-15.8, -13.2], [-12.7, 13.2], [-7.6, 13.2],
    [8.7, 7.3], [14.0, 7.3], [8.7, 13.2], [14.0, 13.2]
  ];
  bollardPts.forEach(([bx, bz], bi) => {
    mkBox(`V2-BOLLARD-${bi}`, 0.15, 0.95, 0.15, bx, 0.475, bz, mYellow);
  });
  // ISO 4210 Test Lab safety-cage top rail along North entry face (z = 7.3)
  mkBox('V2-ISO-CAGE-RAIL-W', 1.6, 0.06, 0.06, 9.5, 0.95, 7.3, mYellow);
  mkBox('V2-ISO-CAGE-RAIL-E', 1.6, 0.06, 0.06, 13.2, 0.95, 7.3, mYellow);

  // 7) REAL CALCULIX 2.23 VERTEX-COLORED 3D FEA POST-PROCESSOR (Clean Product / FEA Studio Separation)
  const ansysGroup = new TransformNode('V2-ANSYS-FEA-OVERLAY', scene);
  ansysGroup.position.set(11.35, 2.45, 10.2);
  ansysGroup.setEnabled(false);

  const mFeaPed = mat('fea-ped', '#0ea5e9', 0.25, 0.18, '#0284c7', 0.30, false);
  const feaPed = CreateBox('FEA-PEDESTAL', { width: 4.2, height: 0.06, depth: 1.8 }, scene);
  feaPed.position.set(0.0, -0.55, 0);
  feaPed.material = mFeaPed;
  feaPed.parent = ansysGroup;

  state.feaCase = 'v29d_iso4210';
  state.activeFault = null;
  state.unifiedData = null;
  const feaCaseRoots = new Map();
  let feaManifestMap = new Map();

  const renderFeaHud = (caseId) => {
    const c = feaManifestMap.get(caseId);
    const titleEl = document.getElementById('fea-case-title');
    const pillEl = document.getElementById('fea-status-pill');
    const minEl = document.getElementById('fea-min');
    const midEl = document.getElementById('fea-mid');
    const maxEl = document.getElementById('fea-max');
    const metaEl = document.getElementById('fea-meta');
    const zonesEl = document.getElementById('fea-zone-breakdown');
    document.querySelectorAll('.fea-case-btn').forEach((b) => b.classList.toggle('active', b.dataset.feaCase === caseId));
    if (!c) return;
    const uShort = c.unit.includes('MPa') ? 'MPa' : (c.unit.includes('Cp') ? 'Cp' : 'µε');
    if (titleEl) titleEl.textContent = c.label;
    if (pillEl) {
      const isHold = caseId === 's09_clamp_nonlinear';
      const isAero = caseId === 'spark07_aero_cp';
      pillEl.textContent = isHold ? 'CLAMP RF 0.54 HOLD' : (isAero ? 'SPARK-07 4.41% GCI' : (caseId === 'v29d_iso4210' ? 'V29-D 6/6 PASS' : 'ULTRALIGHT COMPARE'));
      pillEl.style.background = isHold ? '#7f1d1d' : (isAero ? '#0c4a6e' : (caseId === 'v29d_iso4210' ? '#065f46' : '#78350f'));
      pillEl.style.color = isHold ? '#fecaca' : (isAero ? '#bae6fd' : (caseId === 'v29d_iso4210' ? '#a7f3d0' : '#fde68a'));
    }
    if (minEl) minEl.textContent = `${c.min} ${uShort}`;
    if (midEl) midEl.textContent = `${((c.min + c.scale_max) * 0.5).toFixed(2)} ${uShort}`;
    if (maxEl) maxEl.textContent = `${c.scale_max} ${uShort} (pk ${c.peak_max})`;
    if (metaEl) metaEl.textContent = `Source: ${c.source_frd} + .dat · ${c.nodes.toLocaleString()} nodes · ${c.elements.toLocaleString()} elems`;
    if (zonesEl && c.set_peaks) {
      zonesEl.innerHTML = Object.entries(c.set_peaks).map(([k, v]) => {
        const hi = v >= c.p95 ? '#ef4444' : (v >= c.median * 2 ? '#f59e0b' : '#22c55e');
        return `<div><span style="color:${hi};font-weight:700;">● ${k}:</span> ${v} ${uShort}</div>`;
      }).join('');
    }
  };

  // 7B) 3D OPENFOAM ANIMATED AERO STREAMLINES (SPARK-07 CdA 0.02756 m2 + Yaw Sweep 0..15 deg)
  const aeroStreamGroup = new TransformNode('SPARK07-AERO-STREAMLINES', scene);
  aeroStreamGroup.parent = ansysGroup;
  aeroStreamGroup.position.set(0, 0.65, 0);
  const aeroStreamLines = [];
  const streamOffsets = [
    [-0.22, 0.55], [0.22, 0.55], [-0.14, 0.35], [0.14, 0.35], [0.0, 0.48],
    [-0.26, 0.12], [0.26, 0.12], [-0.12, -0.05], [0.12, -0.05], [0.0, 0.18],
    [-0.20, -0.26], [0.20, -0.26], [-0.10, -0.38], [0.10, -0.38]
  ];
  streamOffsets.forEach(([oz, oy], si) => {
    const pts = [];
    for (let k = 0; k <= 24; k++) {
      const t = (k / 24) * 3.8 - 1.9; // X from -1.9m (upstream) to +1.9m (wake)
      const wakeDeflect = Math.exp(-(t * t) / 0.55) * (oz >= 0 ? 0.16 : -0.16);
      const upwash = Math.exp(-((t + 0.45) * (t + 0.45)) / 0.35) * 0.09;
      pts.push(new Vector3(t, oy + upwash, oz + wakeDeflect));
    }
    const ls = CreateLineSystem(`aero_stream_${si}`, { lines: [pts] }, scene);
    ls.parent = aeroStreamGroup;
    ls.color = hex(Math.abs(oz) < 0.15 ? '#22d3ee' : (oy > 0.25 ? '#38bdf8' : '#34d399'));
    ls.alpha = 0.78;
    ls.isPickable = false;
    aeroStreamLines.push(ls);
  });
  aeroStreamGroup.setEnabled(false);

  const syncAeroYaw = (yawDeg) => {
    state.aeroYawDeg = Number(yawDeg) || 0;
    aeroStreamGroup.rotation.y = (state.aeroYawDeg * Math.PI) / 180;
    const yawBanner = document.getElementById('aero-yaw-hud-readout');
    if (yawBanner) {
      const cda = (0.02756 + (state.aeroYawDeg / 15) * (0.0318 - 0.02756)).toFixed(5);
      const watts = (23.16 * (Number(cda) / 0.02756)).toFixed(2);
      yawBanner.textContent = `Yaw ${state.aeroYawDeg.toFixed(1)}° · CdA ${cda} m² · ${watts} W @ 40 km/h (SPARK-07)`;
    }
  };

  const selectFeaCase = (caseId) => {
    state.feaCase = caseId;
    feaCaseRoots.forEach((root, id) => root.setEnabled(id === caseId));
    aeroStreamGroup.setEnabled(caseId === 'spark07_aero_cp');
    syncAeroYaw(state.aeroYawDeg);
    renderFeaHud(caseId);
    scene.render();
  };

  const loadUnifiedEngineeringData = async () => {
    try {
      const r = await fetch('/api/unified-data', { cache: 'no-store' });
      if (r.ok) state.unifiedData = await r.json();
    } catch (_) {}
    let manifest = state.unifiedData?.fea_manifest || null;
    if (!manifest) {
      try {
        const r2 = await fetch('./assets/fea/fea_manifest.json', { cache: 'no-store' });
        if (r2.ok) manifest = await r2.json();
      } catch (_) {}
    }
    if (manifest && Array.isArray(manifest.cases)) {
      manifest.cases.forEach((c) => feaManifestMap.set(c.id, c));
      for (const c of manifest.cases) {
        try {
          const cont = await LoadAssetContainerAsync(`./${c.glb}`, scene);
          const root = new TransformNode(`FEA_CASE_${c.id}`, scene);
          root.parent = ansysGroup;
          cont.addAllToScene();
          cont.meshes.forEach((m) => {
            if (!m.parent) m.parent = root;
            m.isPickable = false;
            if (m.material) {
              m.material.backFaceCulling = false;
              m.material.unlit = true;
            }
          });
          if (c.id === 's09_clamp_nonlinear') {
            root.scaling.set(28.0, 28.0, 28.0);
            root.position.set(0.0, 0.72, 0.0);
          } else {
            root.scaling.set(3.4, 3.4, 3.4);
            root.rotation.x = -Math.PI / 2;
            root.position.set(0.0, 0.65, 0.0);
          }
          root.setEnabled(c.id === state.feaCase);
          feaCaseRoots.set(c.id, root);
        } catch (err) {
          state.errors.push(`FEA GLB load failed ${c.id}: ${err.message}`);
        }
      }
      renderFeaHud(state.feaCase);
    }
  };
  loadUnifiedEngineeringData();

  const syncModeBanner = () => {
    if (!modeBanner) return;
    modeBanner.classList.remove('hidden', 'mode-studio', 'mode-reveal', 'mode-fault');
    if (state.ansysActive) {
      modeBanner.textContent = 'PRODUCT TWIN · CALCULIX 2.23 FEA & SPARK-07 AERO STUDIO — SIMULATED SOLVER CONTOURS (NOT PHYSICAL VALIDATION)';
      modeBanner.classList.add('mode-studio');
      hudStatus?.parentElement?.classList.add('hidden');
    } else if (state.productStudioActive) {
      modeBanner.textContent = `PRODUCT TWIN · 3D OPTION-C STUDIO (${state.productTier.toUpperCase()} · SIZE ${state.productSize}) — V28 FROZEN STEP · 8 HOLDS ACTIVE`;
      modeBanner.classList.add('mode-studio');
      hudStatus?.parentElement?.classList.add('hidden');
    } else if (state.twinRevealActive) {
      modeBanner.textContent = 'ILLUSTRATIVE WIREFRAME-TO-3D REVEAL — SYNTHETIC CAD/GLB MESHES (NOT A LIDAR SCAN)';
      modeBanner.classList.add('mode-reveal');
      hudStatus?.parentElement?.classList.remove('hidden');
    } else if (state.faultViewActive) {
      modeBanner.textContent = 'SIMULATED FAULT / HOLD VIEW — DES & FEA SCENARIO (NOT LIVE SENSING)';
      modeBanner.classList.add('mode-fault');
      hudStatus?.parentElement?.classList.remove('hidden');
    } else {
      modeBanner.classList.add('hidden');
      hudStatus?.parentElement?.classList.remove('hidden');
    }
  };

  const setFactorySceneVisible = (vis) => {
    factoryHallMeshes.forEach((m) => { m.isVisible = vis; });
    deptRecords.forEach((rec) => {
      rec.pads.forEach((p) => { p.isVisible = vis; });
      rec.borders.forEach((b) => { b.isVisible = vis; });
    });
    if (typeof machineNodes !== 'undefined') {
      machineNodes.forEach((mn) => {
        mn.root.setEnabled(vis);
        mn.apron.isVisible = vis;
      });
    }
    if (typeof stagedTrolleys !== 'undefined') stagedTrolleys.forEach((tr) => tr.setEnabled(vis));
    if (typeof v28MouldRoot !== 'undefined') v28MouldRoot.setEnabled(vis);
    if (typeof transferLineRoots !== 'undefined') transferLineRoots.forEach((r) => r.setEnabled(vis));
    if (typeof wipPool !== 'undefined' && !vis) {
      wipPool.forEach((tok) => { if (tok.isNode) tok.node.setEnabled(false); else tok.node.isVisible = false; });
    }
    if (typeof operatorPool !== 'undefined' && !vis) {
      operatorPool.forEach((op) => op.setEnabled(false));
    }
    if (typeof flowLines !== 'undefined') flowLines.forEach((l) => { l.isVisible = vis && state.showFlow; });
  };

  const btnAnsys = document.getElementById('btn-ansys-fea');
  const ansysLegendEl = document.getElementById('ansys-legend');
  const toggleAnsysFea = (forceVal = null) => {
    const next = (forceVal !== null) ? Boolean(forceVal) : !state.ansysActive;
    if (next && state.productStudioActive && typeof toggleProductStudio === 'function') {
      toggleProductStudio(false, true);
    }
    state.ansysActive = next;
    ansysGroup.setEnabled(state.ansysActive);
    aeroStreamGroup.setEnabled(state.ansysActive && state.feaCase === 'spark07_aero_cp');
    if (btnAnsys) btnAnsys.classList.toggle('active', state.ansysActive);
    if (ansysLegendEl) ansysLegendEl.classList.toggle('hidden', !state.ansysActive);
    if (state.ansysActive) {
      contextInspector.classList.add('hidden');
      setFactorySceneVisible(false);
      scene.clearColor = STUDIO_BG.clone();
      renderFeaHud(state.feaCase);
      camera.setTarget(new Vector3(11.35, 2.75, 10.2));
      camera.alpha = 1.25;
      camera.beta = 1.12;
      camera.radius = 6.2;
    } else {
      scene.clearColor = FACTORY_BG.clone();
      setFactorySceneVisible(true);
      if (typeof evaluateDES === 'function') evaluateDES(state.simTimeMin, true);
      camera.setTarget(new Vector3(0.0, 0.8, 0.0));
      camera.alpha = 1.29;
      camera.beta = 0.92;
      camera.radius = 44.0;
    }
    syncModeBanner();
    updateDynamicCutaway(true);
    scene.render();
    updateSignage(true);
  };
  state.spineAssetsLoaded.push('BRIDGE-CRANE-01');

  // --- 2. BUILD 17 CANONICAL DEPARTMENTS (5 V2 REV 2 ZONES, ARCHITECTURAL ROOM PARTITIONS) ---
  const zoneColors = {
    Z1_CLEAN: '#0284c7',
    Z2_HOT:   '#d97706',
    Z3_DUST:  '#e11d48',
    Z3_VOC:   '#9333ea',
    Z4_CLEAN: '#0d9488',
    Z5_ENTRY: '#4f46e5',
  };
  const enclosedRoomSet = new Set(canonicalSpine.enclosed_rooms || [
    'prepreg-storage', 'prepreg-laser', 'preparation', 'frame-dressing', 'paint-booth', 'office-room', 'iso-lab'
  ]);
  const deptRecords = new Map();

  facilitiesMeta.forEach((fac) => {
    const deptMachines = machines.filter((m) => m.zoneId === fac.id);
    const deptBays = reconciledBays.filter((b) => b.deptId === fac.id);
    const primaryZone = deptBays[0]?.zone || 'Z1_CLEAN';
    const baseColor = zoneColors[primaryZone] || '#0284c7';
    const zMat = mat(`dept-pad-${fac.id}`, baseColor, 0.04, 0.72, null, 0.22, false);

    const pads = [];
    const borders = [];
    let sumCx = 0, sumCz = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;

    deptBays.forEach((b, bi) => {
      const w = Math.max(2.2, b.x1 - b.x0);
      const d = Math.max(2.2, b.z1 - b.z0);
      const cx = (b.x0 + b.x1) / 2;
      const cz = (b.z0 + b.z1) / 2;
      sumCx += cx; sumCz += cz;
      minX = Math.min(minX, b.x0); maxX = Math.max(maxX, b.x1);
      minZ = Math.min(minZ, b.z0); maxZ = Math.max(maxZ, b.z1);
      const bayColor = zoneColors[b.zone] || baseColor;

      const pad = mkBox(`dept-bay-${fac.id}-${bi}`, w, 0.016, d, cx, 0.009, cz, zMat, true, true, false);
      pad.metadata = { deptId: fac.id };
      pads.push(pad);

      const borderPts = [
        new Vector3(b.x0, 0.026, b.z0),
        new Vector3(b.x1, 0.026, b.z0),
        new Vector3(b.x1, 0.026, b.z1),
        new Vector3(b.x0, 0.026, b.z1),
        new Vector3(b.x0, 0.026, b.z0),
      ];
      const border = CreateLineSystem(`dept-border-${fac.id}-${bi}`, { lines: [borderPts] }, scene);
      border.color = hex(bayColor);
      border.alpha = 0.90;
      border.isPickable = false;
      borders.push(border);

      // Keep clean low architectural glass partitions (h = 1.25 m) visible even in cutaway mode
      if (enclosedRoomSet.has(fac.id) && bi === 0) {
        const rh = 1.25;
        const isNorthWing = cz < 0;
        const entryZ = isNorthWing ? b.z1 : b.z0;
        const backZ = isNorthWing ? b.z0 : b.z1;
        mkBox(`enc-back-${fac.id}`, w, rh, 0.06, cx, rh / 2, backZ, mRoomGlass);
        mkBox(`enc-w-${fac.id}`, 0.06, rh, d, b.x0, rh / 2, cz, mRoomGlass);
        mkBox(`enc-e-${fac.id}`, 0.06, rh, d, b.x1, rh / 2, cz, mRoomGlass);
        mkBox(`enc-fback-${fac.id}`, w, 0.07, 0.09, cx, rh, backZ, mMullion);
        mkBox(`enc-fw-${fac.id}`, 0.09, 0.07, d, b.x0, rh, cz, mMullion);
        mkBox(`enc-fe-${fac.id}`, 0.09, 0.07, d, b.x1, rh, cz, mMullion);
        const segW = Math.max(0.4, (w - 2.0) / 2);
        mkBox(`enc-ent-w-${fac.id}`, segW, rh, 0.06, b.x0 + segW / 2, rh / 2, entryZ, mRoomGlass);
        mkBox(`enc-ent-e-${fac.id}`, segW, rh, 0.06, b.x1 - segW / 2, rh / 2, entryZ, mRoomGlass);
        mkBox(`enc-fent-${fac.id}`, w, 0.07, 0.09, cx, rh, entryZ, mMullion);
      }
    });

    const cx = deptBays.length ? sumCx / deptBays.length : fac.x * 1.5;
    const cz = deptBays.length ? sumCz / deptBays.length : fac.z * 1.5;
    const w = Number.isFinite(minX) ? maxX - minX : 4.0;
    const d = Number.isFinite(minZ) ? maxZ - minZ : 3.2;

    deptRecords.set(fac.id, {
      id: fac.id, name: fac.name, label: fac.label, wing: fac.wing, zone: primaryZone, detail: fac.detail,
      cx, cz, w, d, pads, zMat, borders, baseColor,
      bayCount: deptBays.length,
      enclosed: enclosedRoomSet.has(fac.id),
      isReferenceDept: fac.id === 'frame-layup' || fac.id === 'jigs-moulds',
      machineIds: deptMachines.map((m) => m.id),
    });
  });

  // Camera-dependent automatic 4-wall cutaway so walls NEVER obstruct view from any orbit angle
  let lastWallKey = '';
  const updateDynamicCutaway = (force = false) => {
    if (state.ansysActive || state.productStudioActive) return;
    const camPos = camera.position;
    const hideSouth = state.cutaway && (camPos.z > 6.5 || (camPos.z - camera.target.z) > 6.5);
    const hideNorth = state.cutaway && (camPos.z < -6.5 || (camPos.z - camera.target.z) < -6.5);
    const hideEast  = state.cutaway && (camPos.x > 13.5 || (camPos.x - camera.target.x) > 13.5);
    const hideWest  = state.cutaway && (camPos.x < -13.5 || (camPos.x - camera.target.x) < -13.5);
    const key = `${state.cutaway?1:0}${hideSouth?1:0}${hideNorth?1:0}${hideEast?1:0}${hideWest?1:0}`;
    if (!force && key === lastWallKey) return;
    lastWallKey = key;
    const hidden = [];

    wallsSouth.forEach((m) => { m.isVisible = !hideSouth; });
    wallsNorth.forEach((m) => { m.isVisible = !hideNorth; });
    wallsEast.forEach((m)  => { m.isVisible = !hideEast; });
    wallsWest.forEach((m)  => { m.isVisible = !hideWest; });
    overheadGroup.forEach((m) => { m.isVisible = !state.cutaway; });

    if (hideSouth) hidden.push('south');
    if (hideNorth) hidden.push('north');
    if (hideEast) hidden.push('east');
    if (hideWest) hidden.push('west');
    state.cutawayWallsHidden = hidden;
    document.getElementById('btn-cutaway').classList.toggle('active', state.cutaway);
  };
  updateDynamicCutaway();

  // --- 3. LOAD ALL 41 CANONICAL GLBS + LOD 350 REFERENCE DEPARTMENT ASSETS ---
  const assetContainers = new Map();
  const extraAssetIds = ['CONVEYOR', 'KIT_TROLLEY', 'OPERATOR_LOD350'];
  const uniqueAssetIds = [...new Set([...machines.map((m) => m.assetId), ...extraAssetIds])];
  const fallbackFiles = {
    KIT_TROLLEY: 'composite_kit_trolley_lod350.glb',
    OPERATOR_LOD350: 'industrial_operator_lod350.glb',
  };
  await Promise.all(uniqueAssetIds.map(async (aid) => {
    const fname = factoryData.asset_files[aid] || fallbackFiles[aid];
    if (!fname) return;
    try {
      const container = await LoadAssetContainerAsync(`./assets/machines/${fname}`, scene);
      assetContainers.set(aid, container);
      if (fname.includes('lod350')) state.lod350AssetsLoaded.push(fname);
    } catch (err) {
      state.errors.push(`GLB load failed ${aid}: ${err.message}`);
    }
  }));

  // V2 Rev 2: Compact Roller Transfer Bridges at Layup->Press and Press->Autoclave (cleared out of Dispatch)
  const transferLineRoots = [];
  const convContainer = assetContainers.get('CONVEYOR');
  if (convContainer) {
    const v2Transfers = [
      { id: 'FRAME-ROLLER-01', x: 2.35, z: -10.5, deptId: 'jigs-moulds' },
      { id: 'FORK-ROLLER-01',  x: 10.35, z: -10.5, deptId: 'curing' },
    ];
    for (const rl of v2Transfers) {
      const lineRoot = new TransformNode(rl.id, scene);
      lineRoot.position.set(rl.x, 0, rl.z);
      lineRoot.scaling.set(0.55, 0.85, 0.72);
      const inst = convContainer.instantiateModelsToScene((n) => `${rl.id}_${n}`, false);
      inst.rootNodes.forEach((rn) => {
        rn.parent = lineRoot;
        rn.getChildMeshes().forEach((cm) => {
          cm.isPickable = true;
          cm.metadata = { deptId: rl.deptId, transferLineId: rl.id };
          cm.receiveShadows = true;
          cm.freezeWorldMatrix();
        });
      });
      transferLineRoots.push(lineRoot);
      state.spineAssetsLoaded.push(rl.id);
    }
  }

  const mIdleBeacon = mat('b-idle', '#475569', 0.1, 0.4, '#334155');
  const mRunBeacon = mat('b-run', '#10b981', 0.1, 0.2, '#10b981');
  const mCureBeacon = mat('b-cure', '#f59e0b', 0.1, 0.2, '#f59e0b');
  const mHotBeacon = mat('b-hot', '#ef4444', 0.1, 0.2, '#ef4444');
  const mArchBeacon = mat('b-arch', '#38bdf8', 0.1, 0.15, '#38bdf8');
  const mEnvMat = mat('maint-env', '#38bdf8', 0.0, 0.6, '#0284c7', 0.22);

  const machineNodes = new Map();
  const busyMap = factoryData.des_summary.busy_min_by_machine || {};
  const opsCountMap = factoryData.des_summary.ops_count_by_machine || {};
  const shiftTotal = factoryData.des_summary.shift_min_total || 11880;

  for (const m of machines) {
    const container = assetContainers.get(m.assetId);
    if (!container) continue;
    const root = new TransformNode(`machine_${m.id}`, scene);
    root.position.set(m.x, 0, m.z);

    const inst = container.instantiateModelsToScene((n) => `${m.id}_${n}`, false);
    const meshes = [];
    inst.rootNodes.forEach((rn) => {
      rn.parent = root;
      rn.getChildMeshes().forEach((cm) => {
        cm.isPickable = true;
        cm.metadata = { machineId: m.id, deptId: m.zoneId, assetId: m.assetId };
        cm.receiveShadows = true;
        shadowGen.addShadowCaster(cm, false);
        meshes.push(cm);
      });
    });

    root.computeWorldMatrix(true);
    let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    meshes.forEach((cm) => {
      cm.computeWorldMatrix(true);
      const bi = cm.getBoundingInfo().boundingBox;
      minY = Math.min(minY, bi.minimumWorld.y); maxY = Math.max(maxY, bi.maximumWorld.y);
      minX = Math.min(minX, bi.minimumWorld.x); maxX = Math.max(maxX, bi.maximumWorld.x);
      minZ = Math.min(minZ, bi.minimumWorld.z); maxZ = Math.max(maxZ, bi.maximumWorld.z);
    });
    // Restore physical industrial scale for unit-normalized (*_norm.glb) or non-metric Hero GLBs
    const HERO_TARGET_SPAN_M = { AUTOCLAVE: 4.1, CNC_TRIM: 2.8, ROBOT_CELL: 2.3 };
    const rawW = Number.isFinite(minX) ? (maxX - minX) : 1.6;
    const rawD = Number.isFinite(minZ) ? (maxZ - minZ) : 1.4;
    const rawH = Number.isFinite(minY) ? (maxY - minY) : 2.0;
    const rawSpan = Math.max(rawW, rawD, rawH, 0.01);
    const targetSpan = HERO_TARGET_SPAN_M[m.assetId];
    const heroScale = (targetSpan && (rawSpan < 1.35 || rawSpan > 5.5)) ? (targetSpan / rawSpan) : 1.0;
    if (heroScale !== 1.0) {
      root.scaling.setAll(heroScale);
      root.computeWorldMatrix(true);
      minY = Infinity; maxY = -Infinity; minX = Infinity; maxX = -Infinity; minZ = Infinity; maxZ = -Infinity;
      meshes.forEach((cm) => {
        cm.computeWorldMatrix(true);
        const bi = cm.getBoundingInfo().boundingBox;
        minY = Math.min(minY, bi.minimumWorld.y); maxY = Math.max(maxY, bi.maximumWorld.y);
        minX = Math.min(minX, bi.minimumWorld.x); maxX = Math.max(maxX, bi.maximumWorld.x);
        minZ = Math.min(minZ, bi.minimumWorld.z); maxZ = Math.max(maxZ, bi.maximumWorld.z);
      });
    }
    const bw = Number.isFinite(minX) ? Math.max(0.8, maxX - minX) : 1.6;
    const bd = Number.isFinite(minZ) ? Math.max(0.8, maxZ - minZ) : 1.4;
    if (Number.isFinite(minY)) {
      root.position.y -= minY;
      maxY -= minY;
    } else {
      maxY = 2.0;
    }
    root.computeWorldMatrix(true);
    meshes.forEach((cm) => cm.freezeWorldMatrix());

    const apron = mkBox(`apron_${m.id}`, bw + 0.24, 0.014, bd + 0.24, m.x, 0.014, m.z, mApron, false, true, false);
    const aoPad = mkBox(`ao_${m.id}`, bw + 0.62, 0.004, bd + 0.62, m.x, 0.007, m.z, mContactAo, false, true, true);
    const bollards = []; // Per-machine 4-bollard clutter removed; bollards kept on docks & ISO Lab perimeter

    const beacon = CreateBox(`beacon_${m.id}`, { width: 0.42, height: 0.08, depth: 0.12 }, scene);
    beacon.parent = root;
    beacon.scaling.setAll(1 / heroScale);
    beacon.position.set(0, Math.min(3.4, maxY + 0.22) / heroScale, 0);
    beacon.material = mIdleBeacon;
    beacon.isPickable = false;

    const envBox = CreateBox(`env_${m.id}`, { width: bw + 1.8, height: 0.05, depth: bd + 1.8 }, scene);
    envBox.parent = root;
    envBox.scaling.setAll(1 / heroScale);
    envBox.position.set(0, 0.035 / heroScale, 0);
    envBox.material = mEnvMat;
    envBox.isVisible = false;
    envBox.isPickable = false;

    const busyMin = busyMap[m.id] || 0;
    const utilPct = Math.min(100, (busyMin / shiftTotal) * 100);
    const fname = factoryData.asset_files[m.assetId] || '';

    machineNodes.set(m.id, {
      meta: m, root, meshes, apron, bollards, beacon, envBox,
      bw, bd, maxY,
      isLod350: fname.includes('lod350'),
      modelFile: fname,
      utilPct: Number(utilPct.toFixed(1)),
      busyMin,
      opsCount: opsCountMap[m.id] || 0,
      currentStatus: 'IDLE',
      currentStage: 'IDLE',
      currentKits: [],
      currentOpsAllocated: 0,
      queuedKits: 0,
      archHighlight: false,
    });
    state.loadedMachines++;
  }

  // --- 4. INTEGRATE V28 STEP MASTER & TRUE BOOLEAN NEGATIVE-CAVITY SPLIT MOULD ---
  const v28Containers = {};
  const v28FileMap = {
    frameset: 'v28_frameset_ek75_fk75.glb',
    openSplitMould: 'v28_open_split_mould_lod350.glb',
    mould: 'v28_concept_frame_mould.glb',
    bladder: 'v28_concept_bladder.glb',
    fixtures: 'v28_concept_fixtures.glb',
  };
  await Promise.all(Object.entries(v28FileMap).map(async ([key, fname]) => {
    try {
      v28Containers[key] = await LoadAssetContainerAsync(`./assets/v28/${fname}`, scene);
      state.loadedV28Assets.push(fname);
      if (fname.includes('lod350')) state.lod350AssetsLoaded.push(fname);
    } catch (err) {
      state.errors.push(`V28 GLB failed ${fname}: ${err.message}`);
    }
  }));

  const spawnV28Part = (key, parent, name, x, y, z, meta, flat = false) => {
    const c = v28Containers[key];
    if (!c) return null;
    const node = new TransformNode(name, scene);
    node.parent = parent;
    node.position.set(x, y, z);
    if (flat) node.rotation.x = Math.PI / 2;
    const inst = c.instantiateModelsToScene((n) => `${name}_${n}`, false);
    const childMeshes = [];
    inst.rootNodes.forEach((rn) => {
      rn.parent = node;
      rn.getChildMeshes().forEach((cm) => {
        cm.isPickable = true;
        cm.metadata = meta;
        shadowGen.addShadowCaster(cm, false);
        childMeshes.push(cm);
      });
    });
    return { node, childMeshes };
  };

  // Reference Department Station 1: FRAME_MOULDING-1 Heated Press Shuttle with True Boolean Recessed V28 Cavity
  const mouldStationPos = machinePosById.get('FRAME_MOULDING-1') || new Vector3(-13.2, 0, 3.4);
  const v28MouldRoot = new TransformNode('V28_IN_FRAME_MOULDING_1', scene);
  v28MouldRoot.position.set(mouldStationPos.x, 0.0, mouldStationPos.z + 1.25);
  const mTable = mat('v28-table', '#1e293b', 0.65, 0.34);
  const mouldPlaten = CreateBox('v28-press-shuttle', { width: 1.72, height: 0.78, depth: 1.02 }, scene);
  mouldPlaten.parent = v28MouldRoot;
  mouldPlaten.position.set(0, 0.39, 0);
  mouldPlaten.material = mTable;
  mouldPlaten.freezeWorldMatrix();

  // v28_open_split_mould_lod350.glb contains: Lower_Half (Boolean recessed V28 cavity),
  // V28_Seated_Frameset (flat, flush-seated inside lower cavity, zero floating), and Upper_Half (Boolean upper cavity).
  const splitMouldSpawn = spawnV28Part('openSplitMould', v28MouldRoot, 'v28_lod350_split_mould', 0, 0.85, 0, {
    machineId: 'FRAME_MOULDING-1', deptId: 'jigs-moulds', v28Part: 'openSplitMould'
  }, false);

  const upperHalfNodes = [];
  if (splitMouldSpawn) {
    splitMouldSpawn.node.getDescendants().forEach((dn) => {
      const nm = dn.name || '';
      if (nm.includes('Mould_Upper_Half') || nm.includes('Upper_Cavity')) {
        upperHalfNodes.push({ node: dn, baseY: dn.position.y, baseZ: dn.position.z });
      }
    });
  }
  state.v28IntegratedStations.push('FRAME_MOULDING-1');

  // Reference Department & Downstream Stations (all V28 framesets/fixtures laid FLAT on work surfaces — zero floating)
  const extraV28Stations = [
    { id: 'FRAME_LAYUP-1',    y: 0.90, dz: 0.0, addBladder: true,  addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'FRAME_LAYUP-2',    y: 0.90, dz: 0.0, addBladder: true,  addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'FRAME_LAYUP-3',    y: 0.90, dz: 0.0, addBladder: true,  addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'FRAME_LAYUP-4',    y: 0.90, dz: 0.0, addBladder: true,  addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'FRAME_MOULDING-2', y: 0.88, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: false, addConceptMould: true  },
    { id: 'DEMOULDING-1',     y: 0.92, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: true,  addConceptMould: false },
    { id: 'MACHINING-1',      y: 0.96, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: true,  addConceptMould: false },
    { id: 'PAINTING-1',       y: 1.05, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'INSPECTION-1',     y: 1.00, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'TEST-01',          y: 1.02, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'ASSEMBLY-1',       y: 1.00, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: false, addConceptMould: false },
    { id: 'ASSEMBLY-2',       y: 1.00, dz: 0.0, addBladder: false, addOpenMould: false, addFixtures: false, addConceptMould: false },
  ];
  for (const st of extraV28Stations) {
    const mn = machineNodes.get(st.id);
    if (!mn) continue;
    if (st.addOpenMould) {
      spawnV28Part('openSplitMould', mn.root, `v28_mould_at_${st.id}`, 0.0, st.y - 0.02, 0.0, {
        machineId: st.id, deptId: mn.meta.zoneId, v28Part: 'openSplitMould'
      }, false);
    } else if (st.addConceptMould) {
      spawnV28Part('mould', mn.root, `v28_concept_mould_at_${st.id}`, 0.0, st.y, st.dz, {
        machineId: st.id, deptId: mn.meta.zoneId, v28Part: 'mould'
      }, true);
    } else if (st.addFixtures) {
      spawnV28Part('fixtures', mn.root, `v28_fixtures_at_${st.id}`, 0.0, st.y, st.dz, {
        machineId: st.id, deptId: mn.meta.zoneId, v28Part: 'fixtures'
      }, true);
    } else {
      spawnV28Part('frameset', mn.root, `v28_at_${st.id}`, 0, st.y, st.dz, {
        machineId: st.id, deptId: mn.meta.zoneId, v28Part: 'frameset'
      }, true);
    }
    if (st.addBladder) {
      spawnV28Part('bladder', mn.root, `v28_bladder_at_${st.id}`, 0.42, st.y + 0.02, st.dz + 0.22, {
        machineId: st.id, deptId: mn.meta.zoneId, v28Part: 'bladder'
      }, true);
    }
    state.v28IntegratedStations.push(st.id);
  }

  // Clearly labeled illustrative industrial equipment proxies grounded in documented bay function (not verified OEM CAD)
  const addProxyBox = (name, w, h, d, x, y, z, material, deptId) => {
    const b = mkBox(name, w, h, d, x, y, z, material, false, true, true);
    b.metadata = { deptId, illustrativeProxy: true };
    return b;
  };
  // Cold Room evaporator header + insulated door trim
  addProxyBox('PROXY-COLD-EVAP', 1.6, 0.42, 0.55, -18.5, 2.55, -7.2, mSteelBright, 'prepreg-storage');
  // Ply Cutter laser gantry bridge + prepreg roll feed rack
  addProxyBox('PROXY-PLY-GANTRY', 3.4, 0.28, 0.34, -12.2, 1.58, -10.75, mYellow, 'prepreg-laser');
  addProxyBox('PROXY-PLY-ROLLFEED', 0.48, 1.15, 2.2, -14.3, 0.58, -10.75, mSteelDark, 'prepreg-laser');
  // Frame Dressing CNC dust-extraction collector hood & duct (aligned to MACHINING-1 at 18.75, -4.93)
  addProxyBox('PROXY-CNC-DUST-HOOD', 1.9, 0.36, 1.5, 18.75, 2.55, -4.93, mDuct, 'frame-dressing');
  // Frame QA CMM metrology bridge arch over granite plinth
  addProxyBox('PROXY-CMM-BRIDGE-L', 0.16, 1.35, 0.18, 12.1, 1.50, 4.6, mSteelBright, 'frame-qa');
  addProxyBox('PROXY-CMM-BRIDGE-R', 0.16, 1.35, 0.18, 13.5, 1.50, 4.6, mSteelBright, 'frame-qa');
  addProxyBox('PROXY-CMM-BRIDGE-TOP', 1.56, 0.18, 0.22, 12.8, 2.18, 4.6, mSteelDark, 'frame-qa');
  // ISO 4210 Test Lab fatigue load-frame portal
  addProxyBox('PROXY-ISO-PORTAL-L', 0.18, 2.2, 0.18, 10.2, 1.1, 10.3, mSteelDark, 'iso-lab');
  addProxyBox('PROXY-ISO-PORTAL-R', 0.18, 2.2, 0.18, 12.5, 1.1, 10.3, mSteelDark, 'iso-lab');
  addProxyBox('PROXY-ISO-PORTAL-TOP', 2.48, 0.22, 0.24, 11.35, 2.22, 10.3, mYellow, 'iso-lab');
  // Paint Booth downdraft exhaust stack & Drying Oven exhaust canopy (aligned to PAINTING-1 & DRYING-1)
  addProxyBox('PROXY-PAINT-STACK', 0.58, 3.4, 0.58, 20.35, 1.7, 9.5, mDuct, 'paint-booth');
  addProxyBox('PROXY-DRY-CANOPY', 2.1, 0.26, 1.5, 16.83, 2.42, 8.35, mDuct, 'paint-booth');
  // Office engineering control dual-monitor workstation displays
  addProxyBox('PROXY-OFFICE-MON-W', 0.72, 0.42, 0.06, -18.58, 0.98, 3.55, mPdb, 'office-room');
  addProxyBox('PROXY-OFFICE-MON-E', 0.72, 0.42, 0.06, -17.72, 0.98, 3.55, mPdb, 'office-room');
  // Cold Room insulated temp-panel & Ply Cutter vacuum bed frame
  addProxyBox('PROXY-COLD-PANEL', 0.42, 0.65, 0.12, -16.2, 1.55, -4.65, mPdb, 'prepreg-storage');
  addProxyBox('PROXY-PLY-BED', 3.4, 0.18, 2.1, -12.2, 0.86, -10.75, mSteelDark, 'prepreg-laser');
  // Preparation Cleanroom HEPA fan-filter unit & Kitting canopy
  addProxyBox('PROXY-PREP-HEPA', 2.6, 0.24, 1.8, -12.2, 2.65, -4.8, mSteelBright, 'preparation');
  // Receiving scale pad & Store Room rack frame accent
  addProxyBox('PROXY-RCV-SCALE', 1.6, 0.08, 1.4, -18.5, 0.05, -9.2, mSteelDark, 'receiving');
  addProxyBox('PROXY-STORE-RACK-TOP', 4.2, 0.14, 0.9, -18.5, 2.35, -3.1, mYellow, 'store01');
  // Tool Booth compressed-air receiver tank proxy
  addProxyBox('PROXY-UTIL-AIRTANK', 0.72, 1.85, 0.72, 7.6, 0.925, -5.8, mN2Blue, 'tool-booth');
  // Frame Dressing cyclonic dust-collector drum
  addProxyBox('PROXY-DUST-CYCLONE', 0.85, 2.1, 0.85, 16.2, 1.05, -6.2, mSteelBright, 'frame-dressing');
  // Final Assembly overhead torque-tool balancer rail
  addProxyBox('PROXY-ASSY-RAIL', 6.4, 0.14, 0.18, 4.35, 2.65, 7.65, mYellow, 'production');
  // Final QA inspection light-tunnel arch
  addProxyBox('PROXY-FQA-ARCH-L', 0.14, 2.15, 0.18, -4.2, 1.08, 4.6, mSteelBright, 'quality');
  addProxyBox('PROXY-FQA-ARCH-R', 0.14, 2.15, 0.18, -1.1, 1.08, 4.6, mSteelBright, 'quality');
  addProxyBox('PROXY-FQA-ARCH-TOP', 3.24, 0.18, 0.28, -2.65, 2.18, 4.6, mLed, 'quality');
  // Finished Goods staging rail & Dispatch stretch-wrap turntable pad
  addProxyBox('PROXY-FIN-RACK-RAIL', 4.2, 0.12, 0.14, -2.65, 1.15, 10.6, mSteelBright, 'finished');
  addProxyBox('PROXY-DISP-WRAP', 1.65, 0.10, 1.65, -10.15, 0.06, 9.2, mSteelDark, 'dispatch');

  // Stage wheeled LOD 350 Composite Kit Trolleys beside Reference Department stations
  const stagedTrolleys = new Map();
  const trolleyContainer = assetContainers.get('KIT_TROLLEY');
  if (trolleyContainer) {
    for (const sid of ['FRAME_LAYUP-1', 'FRAME_LAYUP-2', 'FRAME_MOULDING-1', 'FRAME_MOULDING-2']) {
      const mn = machineNodes.get(sid);
      if (!mn) continue;
      const tr = new TransformNode(`staged_trolley_${sid}`, scene);
      stagedTrolleys.set(sid, tr);
      tr.position.set(mn.meta.x + 1.45, 0, mn.meta.z + 0.45);
      const inst = trolleyContainer.instantiateModelsToScene((n) => `st_${sid}_${n}`, false);
      inst.rootNodes.forEach((rn) => {
        rn.parent = tr;
        rn.getChildMeshes().forEach((cm) => {
          cm.isPickable = true;
          cm.metadata = { machineId: sid, deptId: mn.meta.zoneId };
          cm.freezeWorldMatrix();
        });
      });
    }
  }

  scene.materials.forEach((m) => { if (m && !m.name.startsWith('dept-pad-')) m.freeze(); });
  const updateMouldOpen = () => {
    upperHalfNodes.forEach((u) => {
      u.node.position.y = state.mouldOpen ? u.baseY + 0.42 : u.baseY;
      u.node.position.z = state.mouldOpen ? u.baseZ - 0.18 : u.baseZ;
    });
    document.getElementById('btn-mould-open').classList.toggle('active', state.mouldOpen);
    document.getElementById('btn-insp-mould').classList.toggle('active', state.mouldOpen);
  };
  const isV28MouldContext = (deptId, machineId) => {
    if (machineId && /^(FRAME_MOULDING|FORK_MOULDING|FRAME_LAYUP|FORK_LAYUP)/.test(machineId)) return true;
    if (deptId && deptRecords.get(deptId)?.isReferenceDept) return true;
    return false;
  };
  const syncMouldButtonContext = () => {
    const inCtx = isV28MouldContext(state.selectedDeptId, state.selectedMachineId);
    const btnInsp = document.getElementById('btn-insp-mould');
    if (btnInsp) {
      btnInsp.style.display = inCtx ? '' : 'none';
      btnInsp.disabled = !inCtx;
    }
    const btnOpen = document.getElementById('btn-mould-open');
    if (btnOpen) {
      btnOpen.title = inCtx
        ? 'Toggle upper/lower V28 mould cavity halves'
        : 'Select Jigs & moulds or a V28 layup/moulding station to inspect cavity';
    }
  };

  // --- 4B. INTERACTIVE 3D PRODUCT TWIN & FIBER-ZONE / HARDWARE STUDIO (OPTION C 3-TIER + XS-XL) ---
  const productStudioGroup = new TransformNode('V28-3D-PRODUCT-STUDIO', scene);
  productStudioGroup.position.set(0.0, 1.55, 0.0);
  productStudioGroup.setEnabled(false);

  const mProdRingLat = mat('prod-ring-lat', '#22c55e', 0.35, 0.22, '#16a34a', 0.42, false);
  const mProdRingLon = mat('prod-ring-lon', '#38bdf8', 0.35, 0.22, '#0284c7', 0.42, false);
  const mProdRingAlt = mat('prod-ring-alt', '#f59e0b', 0.35, 0.22, '#dc2626', 0.48, false);
  const mPinPass = mat('prod-pin-pass', '#38bdf8', 0.2, 0.2, '#0ea5e9', 0.95, false);
  const mPinHold = mat('prod-pin-hold', '#ef4444', 0.2, 0.2, '#f87171', 0.95, false);
  const mPinM40j = mat('prod-pin-m40j', '#f59e0b', 0.2, 0.2, '#fbbf24', 0.95, false);

  const prodPedestal = CreateBox('PROD-STUDIO-PEDESTAL', { width: 4.4, height: 0.07, depth: 2.0 }, scene);
  prodPedestal.parent = productStudioGroup;
  prodPedestal.position.set(0, -0.78, 0);
  prodPedestal.material = mProdRingLat;
  prodPedestal.isPickable = false;

  let prodFrameNode = null;
  let prodBladderNode = null;
  let prodMouldNode = null;
  if (v28Containers.frameset) {
    const pSpawn = spawnV28Part('frameset', productStudioGroup, 'prod_studio_v28_frame', 0, -0.55, 0, { v28Studio: 'frameset' }, false);
    if (pSpawn) {
      prodFrameNode = pSpawn.node;
      prodFrameNode.scaling.setAll(2.65);
    }
  }
  if (v28Containers.bladder) {
    const bSpawn = spawnV28Part('bladder', productStudioGroup, 'prod_studio_v28_bladder', 0, -0.55, 0.55, { v28Studio: 'bladder' }, false);
    if (bSpawn) {
      prodBladderNode = bSpawn.node;
      prodBladderNode.scaling.setAll(2.65);
      prodBladderNode.setEnabled(false);
    }
  }
  if (v28Containers.mould) {
    const mSpawn = spawnV28Part('mould', productStudioGroup, 'prod_studio_v28_mould', 0, -0.55, -0.62, { v28Studio: 'mould' }, false);
    if (mSpawn) {
      prodMouldNode = mSpawn.node;
      prodMouldNode.scaling.setAll(2.65);
      prodMouldNode.setEnabled(false);
    }
  }

  // 3D Hardware & Hold Callout Beacons on the V28 Studio Frameset
  const mkStudioPin = (id, x, y, z, matRef) => {
    const p = CreateBox(id, { width: 0.11, height: 0.11, depth: 0.11 }, scene);
    p.parent = productStudioGroup;
    p.position.set(x, y, z);
    p.material = matRef;
    p.isPickable = false;
    return p;
  };
  const pinBbT47 = mkStudioPin('PIN-T47-BB', -0.18, -0.32, 0.0, mPinPass);
  const pinUdh = mkStudioPin('PIN-SRAM-UDH', -1.18, -0.28, 0.16, mPinPass);
  const pinHeadset = mkStudioPin('PIN-IS41-IS52', 0.96, 0.88, 0.0, mPinPass);
  const pinFk75 = mkStudioPin('PIN-FK75-CROWN', 1.04, 0.36, 0.0, mPinPass);
  const pinClampHold = mkStudioPin('PIN-ST-CLAMP-HOLD', -0.36, 0.86, 0.0, mPinHold);
  const pinAltSsHold = mkStudioPin('PIN-ALT-SS-M40J-HOLD', -0.78, 0.28, 0.12, mPinM40j);
  const pinAltTtHold = mkStudioPin('PIN-ALT-TT-M40J-HOLD', 0.28, 0.82, 0.0, mPinM40j);
  pinAltSsHold.setEnabled(false);
  pinAltTtHold.setEnabled(false);

  const SIZE_SCALE_MAP = { XS: 0.945, S: 0.972, M: 1.0, L: 1.042, XL: 1.088 };
  const updateProductStudioConfig = (opts = {}) => {
    if (opts.tier) state.productTier = opts.tier;
    if (opts.size) state.productSize = opts.size;
    if (typeof opts.exploded === 'boolean') state.productExploded = opts.exploded;

    const sc = 2.65 * (SIZE_SCALE_MAP[state.productSize] || 1.0);
    if (prodFrameNode) prodFrameNode.scaling.setAll(sc);
    if (prodBladderNode) { prodBladderNode.scaling.setAll(sc); prodBladderNode.setEnabled(state.productExploded); }
    if (prodMouldNode) { prodMouldNode.scaling.setAll(sc); prodMouldNode.setEnabled(state.productExploded); }

    const isAlt = state.productTier === 'Altitude';
    const isLon = state.productTier === 'Longitude';
    prodPedestal.material = isAlt ? mProdRingAlt : (isLon ? mProdRingLon : mProdRingLat);
    pinAltSsHold.setEnabled(isAlt);
    pinAltTtHold.setEnabled(isAlt);
    syncModeBanner();
    scene.render();
  };

  const btnProdStudio = document.getElementById('btn-product-studio');
  const prodHudEl = document.getElementById('product-studio-hud');
  function toggleProductStudio(forceVal = null, silent = false) {
    const next = (forceVal !== null) ? Boolean(forceVal) : !state.productStudioActive;
    if (next && state.ansysActive) toggleAnsysFea(false);
    state.productStudioActive = next;
    productStudioGroup.setEnabled(next);
    btnProdStudio?.classList.toggle('active', next);
    prodHudEl?.classList.toggle('hidden', !next);
    if (!silent) {
      if (next) {
        contextInspector.classList.add('hidden');
        setFactorySceneVisible(false);
        scene.clearColor = STUDIO_BG.clone();
        updateProductStudioConfig();
        camera.setTarget(new Vector3(0.0, 1.75, 0.0));
        camera.alpha = 1.32;
        camera.beta = 1.16;
        camera.radius = 5.6;
      } else {
        scene.clearColor = FACTORY_BG.clone();
        setFactorySceneVisible(true);
        if (typeof evaluateDES === 'function') evaluateDES(state.simTimeMin, true);
        camera.setTarget(new Vector3(0.0, 0.8, 0.0));
        camera.alpha = 1.29;
        camera.beta = 0.92;
        camera.radius = 44.0;
      }
      syncModeBanner();
      updateDynamicCutaway(true);
      scene.render();
      updateSignage(true);
    }
  }
  btnProdStudio?.addEventListener('click', () => toggleProductStudio());

  // --- 5. OPTIONAL MATERIAL FLOW LINES (OFF BY DEFAULT), AISLE-ROUTED WIP CARRIERS & OPERATORS ---
  const buildUFlowWaypoints = (src, dst) => {
    if (!src || !dst) return dst ? [dst] : [];
    const crossWing = (src.z < -1.5 && dst.z > 1.5) || (src.z > 1.5 && dst.z < -1.5);
    const longSpan = Math.abs(src.x - dst.x) > 5.2;
    if (!crossWing && !longSpan) return [src, dst];
    const laneSrcZ = src.z < 0 ? -0.75 : 0.75;
    const laneDstZ = dst.z < 0 ? -0.75 : 0.75;
    if (crossWing) {
      return [
        src,
        new Vector3(src.x, 0, laneSrcZ),
        new Vector3(20.2, 0, laneSrcZ),
        new Vector3(20.2, 0, laneDstZ),
        new Vector3(dst.x, 0, laneDstZ),
        dst,
      ];
    }
    return [
      src,
      new Vector3(src.x, 0, laneSrcZ),
      new Vector3(dst.x, 0, laneDstZ),
      dst,
    ];
  };

  const samplePolyline = (pts, frac, yVal) => {
    if (!pts.length) return { pos: new Vector3(0, yVal, 0), yaw: 0 };
    if (pts.length === 1) return { pos: new Vector3(pts[0].x, yVal, pts[0].z), yaw: 0 };
    let total = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
      segs.push(len);
      total += len;
    }
    if (total < 1e-4) return { pos: new Vector3(pts[0].x, yVal, pts[0].z), yaw: 0 };
    let target = Math.min(1, Math.max(0, frac)) * total;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i] || i === segs.length - 1) {
        const t = segs[i] > 1e-4 ? Math.min(1, target / segs[i]) : 1;
        const x = pts[i].x + (pts[i + 1].x - pts[i].x) * t;
        const z = pts[i].z + (pts[i + 1].z - pts[i].z) * t;
        const yaw = Math.atan2(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
        return { pos: new Vector3(x, yVal, z), yaw };
      }
      target -= segs[i];
    }
    const last = pts[pts.length - 1];
    return { pos: new Vector3(last.x, yVal, last.z), yaw: 0 };
  };
  const flowLines = [];
  const flowColors = { inbound: '#38bdf8', frame: '#22c55e', fork: '#eab308', finishing: '#c084fc' };
    for (const [grp, paths] of Object.entries(factoryData.flow_paths || {})) {
    const col = hex(flowColors[grp] || '#38bdf8');
    paths.forEach((path, pi) => {
      const rawNodes = path.map((id) => machinePosById.get(id)).filter(Boolean);
      const pts = [];
      for (let k = 0; k < rawNodes.length - 1; k++) {
        const seg = buildUFlowWaypoints(rawNodes[k], rawNodes[k + 1]);
        seg.forEach((v, idx) => {
          if (k > 0 && idx === 0) return;
          pts.push(new Vector3(v.x, 0.16, v.z));
        });
      }
      if (pts.length >= 2) {
        const ls = CreateLineSystem(`flow_${grp}_${pi}`, { lines: [pts] }, scene);
        ls.color = col;
        ls.alpha = 0.72;
        ls.isPickable = false;
        ls.isVisible = state.showFlow; // P1: OFF by default
        flowLines.push(ls);
      }
    });
  }
  document.getElementById('btn-flow').classList.toggle('active', state.showFlow);

  // 48-carrier WIP pool (4 LOD 350 wheeled trolleys + 44 lightweight totes -> sustained >=30 FPS)
  const mWip = mat('wip-token', '#22d3ee', 0.25, 0.22, '#06b6d4');
  const wipPool = Array.from({ length: 48 }, (_, i) => {
    if (trolleyContainer && i < 4) {
      const tr = new TransformNode(`wip_trolley_${i}`, scene);
      const inst = trolleyContainer.instantiateModelsToScene((n) => `wip_${i}_${n}`, false);
      inst.rootNodes.forEach((rn) => {
        rn.parent = tr;
        rn.getChildMeshes().forEach((cm) => { cm.isPickable = false; });
      });
      tr.scaling.setAll(0.78);
      tr.setEnabled(false);
      return { node: tr, isNode: true };
    }
    const t = CreateBox(`wip_${i}`, { width: 0.55, height: 0.26, depth: 0.35 }, scene);
    t.material = mWip;
    t.isVisible = false;
    t.isPickable = false;
    return { node: t, isNode: false };
  });

  // 16 Operators: instantiate LOD 350 articulated technicians for all 16 slots when GLB is available
  const opContainer = assetContainers.get('OPERATOR_LOD350');
  const mCoverall = mat('op-coverall', '#2563eb', 0.08, 0.58);
  const mVisor = mat('op-visor', '#e2e8f0', 0.15, 0.25);
  const operatorPool = Array.from({ length: 16 }, (_, i) => {
    const root = new TransformNode(`operator_${i}`, scene);
    if (opContainer) {
      const inst = opContainer.instantiateModelsToScene((n) => `op_${i}_${n}`, false);
      inst.rootNodes.forEach((rn) => {
        rn.parent = root;
        rn.getChildMeshes().forEach((cm) => { cm.isPickable = false; });
      });
    } else {
      const body = CreateBox(`op_body_${i}`, { width: 0.36, height: 1.24, depth: 0.24 }, scene);
      body.parent = root; body.position.y = 0.72; body.material = mCoverall; body.isPickable = false;
      const head = CreateBox(`op_head_${i}`, { width: 0.22, height: 0.22, depth: 0.22 }, scene);
      head.parent = root; head.position.y = 1.50; head.material = mVisor; head.isPickable = false;
    }
    root.setEnabled(false);
    return root;
  });

  // --- 5B. RESTRAINED, COLLISION-FREE DEPARTMENT SIGNAGE & MACHINE-LINKED SIM OVERLAYS ---
  const signageEntries = [];
  deptRecords.forEach((rec) => {
    const el = document.createElement('div');
    el.className = `sign-tag sign-dept zone-${rec.zone}${rec.isReferenceDept ? ' ref-dept' : ''}`;
    el.textContent = rec.isReferenceDept ? `${rec.label} ★` : rec.label;
    signageLayer.appendChild(el);
    signageEntries.push({ el, x: rec.cx, y: 2.85, z: rec.cz, kind: 'dept', id: rec.id, isRef: rec.isReferenceDept, labelLen: rec.label.length });
  });
  machineNodes.forEach((mn, mid) => {
    const el = document.createElement('div');
    el.className = 'sign-tag mach-tag sign-mach';
    const dot = document.createElement('span');
    dot.className = 'st-dot';
    const lbl = document.createElement('span');
    lbl.textContent = mid;
    el.appendChild(dot);
    el.appendChild(lbl);
    signageLayer.appendChild(el);
    const isRef = mn.meta.zoneId === 'frame-layup' || mn.meta.zoneId === 'jigs-moulds';
    signageEntries.push({ el, dot, lbl, mn, x: mn.meta.x, y: Math.min(3.7, mn.maxY + 0.52), z: mn.meta.z, kind: 'mach', id: mid, deptId: mn.meta.zoneId, isRef, labelLen: mid.length });
  });

  let lastSignageMs = 0;
  let lastCamSig = '';
  function updateSignage(force = false) {
    if (!state.showSignage || state.ansysActive || state.productStudioActive) {
      signageLayer.style.display = 'none';
      return;
    }
    signageLayer.style.display = 'block';
    const faultKey = state.faultViewActive ? state.faultMachines.join(',') : '';
    const camSig = `${camera.alpha.toFixed(3)},${camera.beta.toFixed(3)},${camera.radius.toFixed(2)},${camera.target.x.toFixed(2)},${camera.target.z.toFixed(2)},${state.selectedMachineId || ''},${state.selectedDeptId || ''},${state.isolated ? 1 : 0},${faultKey}`;
    if (!force && camSig === lastCamSig) return;
    const now = performance.now();
    if (!force && now - lastSignageMs < 110) return;
    lastSignageMs = now;
    lastCamSig = camSig;

    camera.getViewMatrix(true);
    const pm = camera.getProjectionMatrix(true);
    const vm = camera.getViewMatrix();
    const tp = vm.multiply(pm);
    const m = tp.m;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    const faultSet = new Set(state.faultViewActive ? state.faultMachines : []);
    const nearMachMode = camera.radius < 12.0;
    const deptMachMode = camera.radius < 20.0;
    const candidates = [];

    for (let i = 0; i < signageEntries.length; i++) {
      const s = signageEntries[i];
      let priority = 3;
      if (s.kind === 'mach') {
        const isSel = s.id === state.selectedMachineId;
        const isFault = faultSet.has(s.id);
        const inSelDept = Boolean(state.selectedDeptId) && s.deptId === state.selectedDeptId;
        const nearCam = nearMachMode && Math.hypot(s.x - camera.target.x, s.z - camera.target.z) < 10.5;
        const allow = state.isolated
          ? (isSel || isFault)
          : (isSel || isFault || (deptMachMode && inSelDept) || nearCam);
        if (!allow) { s.el.style.display = 'none'; continue; }
        priority = (isSel || isFault) ? 0 : 3;
        const st = s.mn.currentStatus || 'IDLE';
        s.dot.className = `st-dot${isFault ? ' fault' : (st === 'CURING' ? ' cure' : (st === 'RUNNING' ? ' run' : ''))}`;
        s.el.classList.toggle('is-fault', isFault);
        const kitHint = (isSel && s.mn.currentKits?.length) ? ` · ${s.mn.currentKits[0]}` : '';
        const utilHint = isSel ? ` · ${s.mn.utilPct}%` : '';
        s.lbl.textContent = isFault
          ? `${s.id} · SIM FAULT`
          : (isSel ? `${s.id} · SIM ${st}${utilHint}${kitHint}` : s.id);
      } else {
        if (state.isolated && s.id !== state.selectedDeptId) { s.el.style.display = 'none'; continue; }
        priority = (s.id === state.selectedDeptId) ? 1 : 2;
      }
      const x = s.x, y = s.y, z = s.z;
      const cw = x * m[3] + y * m[7] + z * m[11] + m[15];
      if (cw <= 0.1) { s.el.style.display = 'none'; continue; }
      const ndcX = (x * m[0] + y * m[4] + z * m[8] + m[12]) / cw;
      const ndcY = (x * m[1] + y * m[5] + z * m[9] + m[13]) / cw;
      if (ndcX < -0.98 || ndcX > 0.98 || ndcY < -0.96 || ndcY > 0.96) {
        s.el.style.display = 'none';
        continue;
      }
      const sx = (ndcX * 0.5 + 0.5) * w;
      const sy = (-ndcY * 0.5 + 0.5) * h;
      const textLen = s.kind === 'mach' ? s.lbl.textContent.length : s.labelLen;
      const pw = Math.min(220, Math.max(66, textLen * 6.3 + 22));
      const ph = 22;
      candidates.push({ s, priority, sx, sy, pw, ph });
    }

    candidates.sort((a, b) => a.priority - b.priority);
    const placed = [];
    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      let overlaps = false;
      if (c.priority > 0) {
        for (let j = 0; j < placed.length; j++) {
          const p = placed[j];
          if (Math.abs(c.sx - p.sx) < (c.pw + p.pw) * 0.5 + 4 && Math.abs(c.sy - p.sy) < (c.ph + p.ph) * 0.5 + 3) {
            overlaps = true;
            break;
          }
        }
      }
      if (overlaps) {
        c.s.el.style.display = 'none';
        continue;
      }
      placed.push(c);
      c.s.el.style.display = c.s.kind === 'mach' ? 'inline-flex' : 'block';
      c.s.el.style.transform = `translate(-50%, -50%) translate3d(${c.sx.toFixed(0)}px, ${c.sy.toFixed(0)}px, 0)`;
    }
  }

  // --- 5C. OPTIONAL ILLUSTRATIVE WIREFRAME-TO-3D CAD/GLB REVEAL (OFF BY DEFAULT, NOT A LIDAR SCAN) ---
  const mWireReveal = new PBRMaterial('mWireReveal', scene);
  mWireReveal.albedoColor = hex('#0ea5e9');
  mWireReveal.emissiveColor = hex('#22d3ee');
  mWireReveal.metallic = 0.2;
  mWireReveal.roughness = 0.4;
  mWireReveal.unlit = true;
  mWireReveal.wireframe = true;

  const mRevealPlane = new PBRMaterial('mRevealPlane', scene);
  mRevealPlane.albedoColor = hex('#22d3ee');
  mRevealPlane.emissiveColor = hex('#38bdf8');
  mRevealPlane.metallic = 0.0;
  mRevealPlane.roughness = 0.2;
  mRevealPlane.alpha = 0.20;
  mRevealPlane.unlit = true;
  mRevealPlane.backFaceCulling = false;

  const revealPlane = CreateBox('twin-reveal-plane', { width: 0.14, height: 4.8, depth: 28.0 }, scene);
  revealPlane.position.set(-22.5, 2.4, 0);
  revealPlane.material = mRevealPlane;
  revealPlane.isPickable = false;
  revealPlane.isVisible = false;

  const restoreAllRevealMaterials = () => {
    machineNodes.forEach((mn) => {
      if (mn.origMats) {
        mn.meshes.forEach((mesh, idx) => {
          if (mn.origMats[idx] !== undefined) mesh.material = mn.origMats[idx];
        });
      }
    });
  };

  const toggleTwinReveal = (forceVal = null) => {
    const next = (forceVal !== null) ? Boolean(forceVal) : !state.twinRevealActive;
    if (next && state.ansysActive) toggleAnsysFea(false);
    state.twinRevealActive = next;
    document.getElementById('btn-twin-reveal')?.classList.toggle('active', next);
    if (next) {
      state.twinRevealX = -22.5;
      revealPlane.position.x = state.twinRevealX;
      revealPlane.isVisible = true;
      machineNodes.forEach((mn) => {
        if (!mn.origMats) mn.origMats = mn.meshes.map((mesh) => mesh.material);
        mn.meshes.forEach((mesh) => { mesh.material = mWireReveal; });
      });
    } else {
      revealPlane.isVisible = false;
      restoreAllRevealMaterials();
    }
    syncModeBanner();
    scene.render();
  };

  const updateTwinReveal = (dt) => {
    if (!state.twinRevealActive || state.ansysActive) {
      revealPlane.isVisible = false;
      return;
    }
    state.twinRevealX += dt * 9.0;
    revealPlane.position.x = state.twinRevealX;
    machineNodes.forEach((mn) => {
      const revealed = mn.meta.x <= state.twinRevealX;
      mn.meshes.forEach((mesh, idx) => {
        const targetMat = revealed ? (mn.origMats?.[idx] ?? mesh.material) : mWireReveal;
        if (mesh.material !== targetMat) mesh.material = targetMat;
      });
    });
    if (state.twinRevealX > 22.5) {
      toggleTwinReveal(false);
    }
  };

  // --- 5D. OPTIONAL SIMULATED FAULT / HOLD HIGHLIGHT VIEW (OFF BY DEFAULT, NOT LIVE SENSING) ---
  const FAULT_SCENARIOS = {
    autoclave_drop: ['AUTOCLAVE-1', 'DEMOULDING-1', 'INSPECTION-1'],
    cold_room: ['COLD_STORAGE-1', 'PLY_CUTTING-1', 'FRAME_LAYUP-1'],
    clamp_torque: ['FRAME_MOULDING-1', 'INSPECTION-1', 'TEST-01'],
  };
  const mFaultRing = new PBRMaterial('mFaultRing', scene);
  mFaultRing.albedoColor = hex('#ef4444');
  mFaultRing.emissiveColor = hex('#f87171');
  mFaultRing.metallic = 0.0;
  mFaultRing.roughness = 0.3;
  mFaultRing.unlit = true;

  const faultRingGroup = new TransformNode('fault-ring-group', scene);
  const fBarN = CreateBox('fault-bar-n', { width: 1, height: 0.08, depth: 0.10 }, scene);
  const fBarS = CreateBox('fault-bar-s', { width: 1, height: 0.08, depth: 0.10 }, scene);
  const fBarW = CreateBox('fault-bar-w', { width: 0.10, height: 0.08, depth: 1 }, scene);
  const fBarE = CreateBox('fault-bar-e', { width: 0.10, height: 0.08, depth: 1 }, scene);
  [fBarN, fBarS, fBarW, fBarE].forEach((b) => {
    b.parent = faultRingGroup;
    b.material = mFaultRing;
    b.isPickable = false;
  });
  faultRingGroup.setEnabled(false);
  let faultCascadeLine = null;

  const clearFaultVisuals = () => {
    faultRingGroup.setEnabled(false);
    if (faultCascadeLine) {
      faultCascadeLine.dispose();
      faultCascadeLine = null;
    }
  };

  const toggleFaultView = (forceVal = null, scenarioId = null) => {
    const next = (forceVal !== null) ? Boolean(forceVal) : !state.faultViewActive;
    if (next && state.ansysActive) toggleAnsysFea(false);
    state.faultViewActive = next;
    document.getElementById('btn-fault-view')?.classList.toggle('active', next);
    clearFaultVisuals();
    if (next) {
      const key = (scenarioId && FAULT_SCENARIOS[scenarioId]) ? scenarioId : (FAULT_SCENARIOS[state.activeFault] ? state.activeFault : 'autoclave_drop');
      state.activeFault = key;
      const ids = FAULT_SCENARIOS[key];
      state.faultMachines = ids.filter((id) => machineNodes.has(id));
      const primary = machineNodes.get(state.faultMachines[0]);
      if (primary) {
        const rw = primary.bw + 0.55;
        const rd = primary.bd + 0.55;
        faultRingGroup.position.set(primary.meta.x, 0.08, primary.meta.z);
        fBarN.scaling.x = rw; fBarN.position.set(0, 0, -rd / 2);
        fBarS.scaling.x = rw; fBarS.position.set(0, 0, rd / 2);
        fBarW.scaling.z = rd; fBarW.position.set(-rw / 2, 0, 0);
        fBarE.scaling.z = rd; fBarE.position.set(rw / 2, 0, 0);
        faultRingGroup.setEnabled(true);
      }
      const pts = state.faultMachines.map((id) => {
        const mn = machineNodes.get(id);
        return new Vector3(mn.meta.x, 2.35, mn.meta.z);
      });
      if (pts.length >= 2) {
        faultCascadeLine = CreateLineSystem('fault-cascade-line', { lines: [pts] }, scene);
        faultCascadeLine.color = hex('#ef4444');
        faultCascadeLine.alpha = 0.92;
        faultCascadeLine.isPickable = false;
      }
    } else {
      state.faultMachines = [];
    }
    syncModeBanner();
    updateSignage(true);
    scene.render();
  };

  const updateFaultPulse = (now) => {
    if (!state.faultViewActive || state.ansysActive) {
      if (faultRingGroup.isEnabled()) faultRingGroup.setEnabled(false);
      if (faultCascadeLine) faultCascadeLine.isVisible = false;
      return;
    }
    if (state.faultMachines.length && !faultRingGroup.isEnabled()) faultRingGroup.setEnabled(true);
    if (faultCascadeLine) faultCascadeLine.isVisible = true;
    const pulse = 0.55 + 0.45 * Math.sin(now * 0.006);
    mFaultRing.emissiveColor = new Color3(0.95 * pulse, 0.22 * pulse, 0.22 * pulse);
  };

  const prevStageMap = {
    PLY_CUTTING: 'COLD_STORAGE-1', KITTING: 'PLY_CUTTING-1',
    FRAME_LAYUP: 'KITTING-1', FORK_LAYUP: 'KITTING-1',
    FRAME_MOULDING: 'FRAME_LAYUP-1', FORK_MOULDING: 'FORK_LAYUP-1',
    AUTOCLAVE: 'FRAME_MOULDING-1', DEMOULDING: 'AUTOCLAVE-1',
    MACHINING: 'DEMOULDING-1', SURFACE_PREP: 'MACHINING-1',
    PAINTING: 'SURFACE_PREP-1', DRYING: 'PAINTING-1',
    ASSEMBLY: 'DRYING-1', INSPECTION: 'ASSEMBLY-1',
  };

  const kitOpsMap = new Map();
  for (let i = 0; i < ops.length; i++) {
    const op = ops[i];
    for (const k of (op.kitIds || [])) {
      let arr = kitOpsMap.get(k);
      if (!arr) { arr = []; kitOpsMap.set(k, arr); }
      arr.push(op);
    }
  }
  kitOpsMap.forEach((arr) => arr.sort((a, b) => a.startMin - b.startMin));

  // --- 6. LIVE 3,899-OP DES ENGINE WITH EXPLICIT WIP RECONCILIATION ---
  let lastActiveOps = [];
  let lastQueuedCount = 0;
  let lastVisibleWip = 0;
  let lastActiveKitCount = 0;
  let lastBatchOpsCount = 0;
  let lastBatchedKitsCount = 0;
  let lastOperatorsReq = 0;
  let lastVisibleOperators = 0;
  let lastCompletedUnits = 0;

  function evaluateDES(tMin, force = false) {
    const intMin = Math.floor(tMin);
    if (!force && intMin === state.lastEvaluatedMin) return;
    state.lastEvaluatedMin = intMin;

    const active = [];
    let completedOps = 0;
    const activeKitSet = new Set();
    let totalOperators = 0;
    let batchOpsCount = 0;
    let batchedKitsCount = 0;

    machineNodes.forEach((mn) => {
      mn.currentStatus = 'IDLE';
      mn.currentStage = 'IDLE';
      mn.currentKits = [];
      mn.currentOpsAllocated = 0;
      mn.queuedKits = 0;
    });

    for (let i = 0; i < ops.length; i++) {
      const op = ops[i];
      if (op.endMin <= tMin) {
        if (op.stage === 'INSPECTION') completedOps += (op.kitIds?.length || 1);
        continue;
      }
      if (op.startMin <= tMin && tMin < op.endMin) {
        active.push(op);
        totalOperators += (op.operatorsRequired || 0);
        const kList = op.kitIds || [];
        kList.forEach((k) => activeKitSet.add(k));
        if (kList.length > 1) {
          batchOpsCount++;
          batchedKitsCount += kList.length;
        }
        const mn = machineNodes.get(op.machineId);
        if (mn) {
          mn.currentStatus = (op.stage === 'AUTOCLAVE' || op.stage === 'DRYING') ? 'CURING' : 'RUNNING';
          mn.currentStage = op.stage;
          mn.currentKits = kList;
          mn.currentOpsAllocated = op.operatorsRequired || 0;
        }
      }
    }

    let queuedTotal = 0;
    kitOpsMap.forEach((arr) => {
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i].endMin <= tMin && tMin < arr[i + 1].startMin) {
          queuedTotal++;
          const nextMn = machineNodes.get(arr[i + 1].machineId);
          if (nextMn) nextMn.queuedKits++;
          break;
        }
      }
    });

    lastActiveOps = active;
    lastQueuedCount = queuedTotal;
    lastActiveKitCount = activeKitSet.size;
    lastBatchOpsCount = batchOpsCount;
    lastBatchedKitsCount = batchedKitsCount;
    lastOperatorsReq = totalOperators;
    lastCompletedUnits = Math.min(316, completedOps);

    machineNodes.forEach((mn) => {
      if (state.heatmap) {
        mn.beacon.material = mn.utilPct >= 65 ? mHotBeacon : mn.utilPct >= 25 ? mCureBeacon : mRunBeacon;
      } else if (mn.archHighlight) {
        mn.beacon.material = mArchBeacon;
      } else {
        mn.beacon.material = mn.currentStatus === 'CURING' ? mCureBeacon : mn.currentStatus === 'RUNNING' ? mRunBeacon : mIdleBeacon;
      }
    });

    const studioOpen = state.ansysActive || state.productStudioActive;
    let visWip = 0;
    wipPool.forEach((tok, idx) => {
      const op = active[idx];
      if (!op || studioOpen) {
        if (tok.isNode) tok.node.setEnabled(false); else tok.node.isVisible = false;
        if (!op) return;
      }
      const dst = machinePosById.get(op.machineId);
      const src = machinePosById.get(prevStageMap[op.stage]) || dst;
      if (!dst) {
        if (tok.isNode) tok.node.setEnabled(false); else tok.node.isVisible = false;
        return;
      }
      if (!studioOpen) {
        const frac = Math.min(1, Math.max(0, (tMin - op.startMin) / Math.max(1, op.durationMin)));
        const moveFrac = Math.min(1, frac * 2.5);
        const yPos = tok.isNode ? 0.0 : 0.55;
        const routePts = buildUFlowWaypoints(src, dst);
        const sampled = samplePolyline(routePts, moveFrac, yPos);
        tok.node.position.copyFrom(sampled.pos);
        tok.node.rotation.y = sampled.yaw;
        if (tok.isNode) tok.node.setEnabled(true); else tok.node.isVisible = true;
      }
      visWip++;
    });
    lastVisibleWip = visWip;

    let opIdx = 0;
    for (const op of active) {
      const req = Math.max(0, op.operatorsRequired || 0);
      const mn = machineNodes.get(op.machineId);
      if (!mn) continue;
      for (let k = 0; k < req && opIdx < operatorPool.length; k++) {
        const marker = operatorPool[opIdx++];
        if (!studioOpen) {
          marker.position.set(mn.meta.x + (k % 2 === 0 ? 1.12 : -1.12), 0, mn.meta.z + (mn.bd * 0.5 + 0.42));
          marker.setEnabled(true);
        } else {
          marker.setEnabled(false);
        }
      }
    }
    lastVisibleOperators = opIdx;
    for (let j = opIdx; j < operatorPool.length; j++) operatorPool[j].setEnabled(false);

    const day = Math.floor(tMin / 1440) + 1;
    const hh = String(Math.floor((tMin % 1440) / 60)).padStart(2, '0');
    const mm = String(Math.floor(tMin % 60)).padStart(2, '0');
    simClock.textContent = `Day ${day} · ${hh}:${mm}`;
    const opWarn = totalOperators > 16 ? ' [OVER]' : '';
    const batchStr = batchOpsCount > 0 ? ` · Batch ${batchOpsCount} (${batchedKitsCount}k)` : '';
    dockTelemetry.textContent = `Ops ${active.length} · Floor Carriers ${visWip} (${activeKitSet.size} active kits)${batchStr} · Tech ${totalOperators}/16${opWarn} · Q ${queuedTotal} · Done ${lastCompletedUnits}`;
    dockTelemetry.title = 'Floor Carriers are visible moving totes/trolleys (pool cap 48); Active Kits count all kits in flight (including batched curing/autoclave kits). Tech shows exact DES operator demand vs 16-operator roster.';

    document.getElementById('kpi-active-ops').textContent = String(active.length);
    document.getElementById('kpi-wip').textContent = String(activeKitSet.size);
    document.getElementById('kpi-queue').textContent = String(queuedTotal);
    const kpiOpsEl = document.getElementById('kpi-ops');
    kpiOpsEl.textContent = `${totalOperators} / 16${opWarn}`;
    kpiOpsEl.style.color = totalOperators > 16 ? '#f87171' : '';
    document.getElementById('kpi-done').textContent = `${lastCompletedUnits} / 316`;
    document.getElementById('kpi-parity').textContent = `${visWip} : ${activeKitSet.size}`;

    if (wipReconcileNote) {
      const batchDelta = Math.max(0, activeKitSet.size - visWip);
      const opDelta = totalOperators > 16 ? ` · <strong>Alert:</strong> ${totalOperators} operators demanded vs 16 roster (${totalOperators - opIdx} unrendered).` : '';
      wipReconcileNote.innerHTML = batchDelta > 0
        ? `<strong>WIP Carrier Reconciliation:</strong> ${visWip} visible floor carriers represent ${active.length} active ops (${batchOpsCount} batch op(s), ${activeKitSet.size} active kits; ${batchDelta} batched kits aggregated inside curing/autoclave carriers).${opDelta}`
        : `<strong>WIP Carrier Reconciliation:</strong> 1:1 parity — ${visWip} visible floor carriers cover ${active.length} active ops (${activeKitSet.size} active kits, pool cap 48).${opDelta}`;
    }

    activeOpsList.innerHTML = active.slice(0, 8).map((op) => `
      <div class="op-row ${op.stage === 'AUTOCLAVE' ? 'curing' : ''}">
        <span><strong>${op.machineId}</strong> · ${op.stage}</span>
        <span>${(op.kitIds || []).length > 1 ? `${op.kitIds.length} kits` : (op.kitIds?.[0] || '')}</span>
      </div>`).join('') || '<div class="inspector-body">Off-shift window — scrub to 08:00–17:00 shift hours.</div>';

    if (force && state.selectedMachineId && !contextInspector.classList.contains('hidden')) {
      renderMachineInspector(state.selectedMachineId);
    }
  }

  // --- 7. CONSOLIDATED MULTI-TWIN DRAWER MANAGEMENT, INTERACTIVE FINANCE STRESS & INSPECTOR ---
  const setDrawer = (drawerId) => {
    const allDrawers = [
      'drawer-depts', 'drawer-arch', 'drawer-des',
      'drawer-product', 'drawer-finance', 'drawer-process', 'drawer-holds', 'drawer-predictive'
    ];
    const target = (state.openDrawer === drawerId) ? null : drawerId;
    state.openDrawer = target;
    allDrawers.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', id !== target);
    });
    document.querySelectorAll('.tab-btn[data-drawer]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.drawer === target);
    });
  };
  document.querySelectorAll('.tab-btn[data-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => setDrawer(btn.dataset.drawer));
  });
  document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => setDrawer(null));
  });
  if (btnAnsys) {
    btnAnsys.addEventListener('click', () => toggleAnsysFea());
  }
  document.querySelectorAll('.fea-case-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectFeaCase(btn.dataset.feaCase));
  });

  // --- 7B. PREDICTIVE ENGINEERING SURROGATE + COUPLED WP32 DES + AI FAULT TRACER ---
  const updatePredictiveEngine = () => {
    const T = Number(document.getElementById('pred-cure-temp')?.value || 135);
    const dwell = Number(document.getElementById('pred-cure-dwell')?.value || 90);
    const wall = Number(document.getElementById('pred-clamp-wall')?.value || 2.2);
    const bondT = Number(document.getElementById('pred-bond-temp')?.value || 45);
    const vol = Number(document.getElementById('pred-vol')?.value || 14);

    const setT = (id, txt) => { const e = document.getElementById(id); if (e) e.textContent = txt; };
    setT('pred-cure-temp-val', `${T} °C`);
    setT('pred-cure-dwell-val', `${dwell} min`);
    setT('pred-clamp-wall-val', `${wall.toFixed(1)} mm`);
    setT('pred-bond-temp-val', `${bondT} °C`);
    setT('pred-vol-val', `${vol} /mo`);

    // Kamal-Sourour cure model anchored to SPARK-10 (135°C / 90min -> alpha=0.99974, Tg=147.91°C)
    const kRate = Math.exp(-5200 * (1 / (T + 273.15) - 1 / 408.15));
    const alpha = Math.min(0.9999, 1 - Math.exp(-8.25 * kRate * (dwell / 90)));
    const tg = 52 + 95.94 * alpha;
    const cureEl = document.getElementById('pred-out-cure');
    if (cureEl) {
      cureEl.textContent = `${alpha.toFixed(4)} / ${tg.toFixed(1)}°C`;
      cureEl.className = `v ${alpha >= 0.985 && tg >= 140 ? 'v-pass' : (alpha >= 0.95 ? 'v-warn' : 'v-hold')}`;
    }

    // Seat-tube clamp RF anchored to SPARK-09 (1.5mm -> RF 0.54 HOLD; 2.2mm -> RF 1.12 PASS)
    const rf = 0.54 * Math.pow(wall / 1.5, 1.90);
    const rfEl = document.getElementById('pred-out-rf');
    if (rfEl) {
      rfEl.textContent = `${rf.toFixed(2)} ${rf >= 1.0 ? 'PASS' : 'HOLD'}`;
      rfEl.className = `v ${rf >= 1.0 ? 'v-pass' : 'v-hold'}`;
    }

    // DP490 bondline fatigue & mass delta anchored to SPARK-11/12 (45°C -> 6.23M cyc)
    const dpM = bondT >= 45 ? 6.23 + (bondT - 45) * 0.04 : Math.max(0.85, 6.23 * Math.exp(-0.08 * (45 - bondT)));
    const massDelta = Math.round((wall - 1.5) * 37);
    setT('pred-out-dp', `${dpM.toFixed(2)}M / ${massDelta >= 0 ? '+' : ''}${massDelta}g`);

    // Coupled WP32 SimPy Volume Sweep interpolation + WP36 Utilities
    const mouldUtil = Math.min(98, (vol / 600) * 32.17);
    const cureUtil = Math.min(99, vol <= 50 ? (vol / 50) * 20.24 : 20.24 + ((vol - 50) / 550) * 18.5);
    const kwDemand = 115 + (vol / 600) * 74.8;
    const hvacTr = 43.1;
    const flowHr = vol <= 50 ? 10.75 : (vol <= 300 ? 10.34 : 15.31);
    const cashPass = state.financeGst === 5 && state.financeDays === 30;
    setT('pred-out-util', `${mouldUtil.toFixed(1)}% / ${cureUtil.toFixed(1)}%`);
    setT('pred-out-kw', `${kwDemand.toFixed(1)} kW / ${hvacTr} TR`);
    const flowEl = document.getElementById('pred-out-flow');
    if (flowEl) {
      flowEl.textContent = `${flowHr.toFixed(1)}h · ${cashPass ? 'PASS' : 'BREACH'}`;
      flowEl.className = `v ${cashPass ? 'v-pass' : 'v-hold'}`;
    }
    state.predictiveState = { T, dwell, wall, bondT, vol, alpha: Number(alpha.toFixed(4)), rf: Number(rf.toFixed(2)), mouldUtil: Number(mouldUtil.toFixed(1)) };
  };
  ['pred-cure-temp', 'pred-cure-dwell', 'pred-clamp-wall', 'pred-bond-temp', 'pred-vol'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updatePredictiveEngine);
  });
  updatePredictiveEngine();

  const FAULT_TRACES = {
    autoclave_drop: {
      msg: '<strong>CASCADE (SIM) — AUTOCLAVE-1 Pressure Drop (6.0 → 4.2 bar):</strong> Void fraction rises &gt;2.5% → PAUT 5 MHz ultrasonic reject on BB/HT joints → +14% batch scrap → DES queue +11.4 hr at Curing → −₹6.4 L cash hit. <strong>Action:</strong> Hold batch for PAUT 5 MHz scan &amp; inspect N2 seal.',
      run: () => { toggleAnsysFea(false); selectMachine('AUTOCLAVE-1', true); toggleFaultView(true, 'autoclave_drop'); }
    },
    cold_room: {
      msg: '<strong>CASCADE (SIM) — COLD_STORAGE-1 Excursion (−18 → +4 °C / 18h):</strong> T700S/T800H prepreg out-life penalty −4.5 days → tack degradation → void risk in EL_BB_GUSSET (870.2 µε) → WP34 prepreg reorder triggered. <strong>Action:</strong> Quarantine Lot &amp; run DSC Tg coupon check.',
      run: () => { toggleAnsysFea(false); selectMachine('COLD_STORAGE-1', true); toggleFaultView(true, 'cold_room'); }
    },
    clamp_torque: {
      msg: '<strong>CASCADE (SIM) — ST Clamp Over-Torque (6 → 8 Nm):</strong> Real CalculiX C3D20R stress in EL_CFRP jumps 42.7 → 56.9 MPa → transverse matrix RF drops 0.54 → 0.40 (CRITICAL FAIL). <strong>Action:</strong> Enforce V29-D 2.2 mm local pad + 5 Nm torque limiter (V29-C6 rig).',
      run: () => { toggleFaultView(false); selectFeaCase('s09_clamp_nonlinear'); toggleAnsysFea(true); }
    },
    gst_cash: {
      msg: '<strong>CASCADE (SIM) — Supplier GST 18% + 60d Dealer Delay:</strong> Working capital locks up → ₹2.00 Cr Pilot Min Cash plunges from +₹6.59 L to <strong>−₹11.64 L</strong> (₹17.64 L below ₹6 L reserve). <strong>Action:</strong> Lock 5% GST HSN confirmation &amp; 30-day direct D2C terms.',
      run: () => { state.financeGst = 18; state.financeDays = 60; updateFinanceStress(); updatePredictiveEngine(); setDrawer('drawer-finance'); }
    }
  };
  document.querySelectorAll('.fault-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fid = btn.dataset.fault;
      state.activeFault = fid;
      document.querySelectorAll('.fault-btn').forEach((b) => b.classList.toggle('active', b.dataset.fault === fid));
      const tr = FAULT_TRACES[fid];
      const out = document.getElementById('fault-trace-out');
      if (tr && out) out.innerHTML = tr.msg;
      if (tr && tr.run) tr.run();
    });
  });

  // Tier 1.2 Live scipy RBF Multi-Physics Surrogate Trigger (POST /api/predict-physics)
  const yawSlider = document.getElementById('pred-yaw');
  if (yawSlider) {
    yawSlider.addEventListener('input', () => {
      const yv = document.getElementById('pred-yaw-val');
      if (yv) yv.textContent = `${Number(yawSlider.value).toFixed(1)}°`;
      syncAeroYaw(Number(yawSlider.value));
    });
  }
  document.getElementById('btn-run-rbf-physics')?.addEventListener('click', async () => {
    const out = document.getElementById('rbf-physics-out');
    if (out) out.textContent = 'Running scipy RBFInterpolator multi-physics surrogate...';
    try {
      const r = await fetch('/api/predict-physics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clamp_wall_mm: Number(document.getElementById('pred-clamp-wall')?.value || 2.2),
          cure_temp_c: Number(document.getElementById('pred-cure-temp')?.value || 135),
          cure_dwell_min: Number(document.getElementById('pred-cure-dwell')?.value || 90),
          yaw_deg: Number(document.getElementById('pred-yaw')?.value || 0),
          speed_kmh: 40.0
        })
      });
      if (r.ok) {
        const d = await r.json();
        state.lastRbfPhysics = d;
        if (out) {
          out.innerHTML = `<strong>scipy RBF (±${d.loocv_uncertainty_pct}% LOOCV):</strong> BB Gusset <strong>${d.structural.bb_gusset_ue} µε</strong> · Fatigue <strong>${d.structural.pred_fatigue_cycles.toLocaleString()} cyc (${d.structural.fatigue_gate})</strong> · Aero (${d.aerodynamics_spark07.yaw_deg}° yaw): <strong>CdA ${d.aerodynamics_spark07.cda_m2} m² (${d.aerodynamics_spark07.aero_power_w} W)</strong>.`;
        }
      }
    } catch (err) {
      if (out) out.textContent = `RBF error: ${err.message}`;
    }
  });

  // Tier 1.1 Live On-Demand Python DES Trigger (POST /api/run-des)
  const shiftsSlider = document.getElementById('pred-shifts');
  if (shiftsSlider) {
    shiftsSlider.addEventListener('input', () => {
      const sv = document.getElementById('pred-shifts-val');
      if (sv) sv.textContent = `${shiftsSlider.value} shift${shiftsSlider.value === '1' ? '' : 's'}`;
    });
  }
  const runLiveDesFromUi = async () => {
    const vol = Number(document.getElementById('pred-vol')?.value || 14);
    const shifts = Number(document.getElementById('pred-shifts')?.value || 1);
    const resEl = document.getElementById('live-des-result');
    if (resEl) resEl.textContent = 'Running live 30-day event-driven Python DES...';
    try {
      const r = await fetch('/api/run-des', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_vol_mo: vol,
          shifts,
          gst_pct: state.financeGst,
          collection_days: state.financeDays,
          arch_id: factoryData.wp17_architectures[state.archIndex]?.arch_id || 'ARCH-D'
        })
      });
      if (r.ok) {
        const d = await r.json();
        const o = d.outputs;
        state.lastLiveDes = o;
        const utilEl = document.getElementById('pred-out-util');
        const kwEl = document.getElementById('pred-out-kw');
        const flowEl = document.getElementById('pred-out-flow');
        if (utilEl) utilEl.textContent = `${o.util_by_stage.MOULD_PREP}% / ${o.util_by_stage.AUTOCLAVE}%`;
        if (kwEl) kwEl.textContent = `${o.kw_demand} kW / ${o.hvac_tr} TR`;
        if (flowEl) {
          flowEl.textContent = `${o.avg_flow_time_hr}h · ${o.cash_gate}`;
          flowEl.className = `v ${o.cash_gate === 'PASS' ? 'v-pass' : 'v-hold'}`;
        }
        if (resEl) {
          resEl.innerHTML = `<strong>Live DES Complete:</strong> Saleable <strong>${o.projected_saleable_30d}/mo</strong> (${o.meets_target ? 'MEETS TARGET' : `SHORTFALL ${o.shortfall_vs_target}`}) · Bottleneck: <strong>${o.bottleneck_stage} (${o.bottleneck_util_pct}%)</strong> · Tech Util: ${o.tech_util_pct}% · Min Cash: <strong>₹${o.min_cash_inr.toLocaleString('en-IN')} (${o.cash_gate})</strong>.`;
        }
      }
    } catch (err) {
      if (resEl) resEl.textContent = `Live DES error: ${err.message}`;
    }
  };
  document.getElementById('btn-run-live-des')?.addEventListener('click', runLiveDesFromUi);

  // Tier 1.3 VAOS / Voice Copilot Command Bridge (POST /api/copilot-command)
  const runCopilotCommand = async () => {
    const inp = document.getElementById('copilot-cmd-input');
    const out = document.getElementById('fault-trace-out');
    const cmd = (inp?.value || '').trim();
    if (!cmd) return;
    try {
      const r = await fetch('/api/copilot-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd })
      });
      if (r.ok) {
        const d = await r.json();
        state.lastCopilotIntent = d.intent;
        if (out) out.innerHTML = `<strong>AI Copilot (${d.intent}):</strong> ${d.reply}`;
        if (d.intent === 'OPEN_FEA_CASE' && d.fea_case) {
          selectFeaCase(d.fea_case);
          toggleAnsysFea(true);
        } else if (d.intent === 'RUN_FAULT' && d.fault_id && FAULT_TRACES[d.fault_id]) {
          FAULT_TRACES[d.fault_id].run();
        } else if (d.intent === 'OPEN_DRAWER' && d.drawer_id) {
          setDrawer(d.drawer_id);
        } else if (d.intent === 'LIVE_DES_RESULT' && d.des?.outputs) {
          state.lastLiveDes = d.des.outputs;
        }
      }
    } catch (err) {
      if (out) out.textContent = `Copilot error: ${err.message}`;
    }
  };
  document.getElementById('btn-copilot-send')?.addEventListener('click', runCopilotCommand);
  document.getElementById('copilot-cmd-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') runCopilotCommand();
  });

  // Interactive ₹2.00 Cr GST & Collection Stress Calculator (Verified India-Pilot-Liquidity.xlsx)
  const FIN_MATRIX = {
    '5_30':  { min: '₹6,58,824',   end: '₹74,11,305', gate: 'PASS (+₹58.8k)',     cls: 'v-pass', note: 'Passes ₹6.00 L reserve floor ONLY at 5% input GST with 30-day collections (Min Cash ₹6,58,824).' },
    '12_30': { min: '₹5,28,000',   end: '₹72,80,481', gate: 'BREACH (−₹72.0k)',   cls: 'v-warn', note: '12% input GST drops Min Cash to ₹5.28 L — breaches ₹6.00 L reserve floor by ₹72,000.' },
    '18_30': { min: '₹2,24,000',   end: '₹69,76,481', gate: 'BREACH (−₹3.76 L)',  cls: 'v-hold', note: '18% input GST compresses Min Cash to ₹2.24 L — severe ₹3.76 L breach of ₹6.00 L reserve.' },
    '5_60':  { min: '−₹5,12,000',  end: '₹62,40,481', gate: 'DEFICIT (−₹11.12 L)',cls: 'v-hold', note: '60-day collections push working capital negative (−₹5.12 L) even at 5% input GST.' },
    '12_60': { min: '−₹7,98,000',  end: '₹59,54,481', gate: 'DEFICIT (−₹13.98 L)',cls: 'v-hold', note: '60-day collections + 12% input GST causes −₹7.98 L peak cash deficit.' },
    '18_60': { min: '−₹11,64,000', end: '₹55,88,481', gate: 'DEFICIT (−₹17.64 L)',cls: 'v-hold', note: 'Worst-case 60-day collections + 18% input GST creates −₹11.64 L peak deficit.' },
  };
  const updateFinanceStress = () => {
    const key = `${state.financeGst}_${state.financeDays}`;
    const row = FIN_MATRIX[key] || FIN_MATRIX['5_30'];
    const elMin = document.getElementById('fin-min-cash');
    const elEnd = document.getElementById('fin-end-cash');
    const elGate = document.getElementById('fin-gate');
    const elNote = document.getElementById('fin-stress-note');
    if (elMin) { elMin.textContent = row.min; elMin.className = `v ${row.cls}`; }
    if (elEnd) { elEnd.textContent = row.end; }
    if (elGate) { elGate.textContent = row.gate; elGate.className = `v ${row.cls}`; }
    if (elNote) { elNote.innerHTML = `<strong>Liquidity Verdict (${state.financeGst}% GST · ${state.financeDays}-Day):</strong> ${row.note}`; }
    document.querySelectorAll('.stress-btn[data-gst]').forEach((b) => b.classList.toggle('active', Number(b.dataset.gst) === state.financeGst));
    document.querySelectorAll('.stress-btn[data-days]').forEach((b) => b.classList.toggle('active', Number(b.dataset.days) === state.financeDays));
  };
  document.querySelectorAll('.stress-btn[data-gst]').forEach((b) => {
    b.addEventListener('click', () => { state.financeGst = Number(b.dataset.gst); updateFinanceStress(); });
  });
  document.querySelectorAll('.stress-btn[data-days]').forEach((b) => {
    b.addEventListener('click', () => { state.financeDays = Number(b.dataset.days); updateFinanceStress(); });
  });
  document.getElementById('btn-close-inspector').addEventListener('click', () => {
    contextInspector.classList.add('hidden');
  });

  // Blender PBR Presentation Modal
  const openPresModal = (show) => {
    presModal.classList.toggle('hidden', !show);
    document.getElementById('btn-mode-pres').classList.toggle('active', show);
  };
  document.getElementById('btn-mode-pres').addEventListener('click', () => openPresModal(true));
  document.getElementById('btn-close-pres').addEventListener('click', () => openPresModal(false));
  document.querySelectorAll('#pres-img-tabs button[data-pres-img]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#pres-img-tabs button').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      presImg.src = btn.dataset.presImg;
    });
  });

  const setCam = (alpha, beta, radius, tx, ty, tz) => {
    camera.setTarget(new Vector3(tx, ty, tz));
    camera.alpha = alpha;
    camera.beta = beta;
    camera.radius = radius;
    updateDynamicCutaway();
    scene.render();
    updateSignage(true);
  };

  const PRESETS = {
    overview: () => setCam(1.29, 0.92, 44.0, 0.0, 0.8, 0.0),
    top:      () => setCam(Math.PI / 2, 0.08, 50.0, 0.0, 0.0, 0.0),
    walk:     () => setCam(0.08, 1.48, 7.5, -8.0, 1.75, 0.0),
    layup:    () => setCam(1.18, 0.96, 10.5, -3.35, 0.95, -7.0),
    moulding: () => setCam(1.22, 0.96, 8.5, 6.35, 1.05, -9.8),
    v28:      () => {
      state.mouldOpen = true;
      updateMouldOpen();
      setCam(1.12, 0.98, 2.25, mouldStationPos.x, 1.02, mouldStationPos.z + 1.25);
    },
  };

  window.addEventListener('keydown', (ev) => {
    const step = 1.2;
    if (ev.key === 'w' || ev.key === 'W' || ev.key === 'ArrowUp') camera.target.z -= step;
    else if (ev.key === 's' || ev.key === 'S' || ev.key === 'ArrowDown') camera.target.z += step;
    else if (ev.key === 'a' || ev.key === 'A' || ev.key === 'ArrowLeft') camera.target.x -= step;
    else if (ev.key === 'd' || ev.key === 'D' || ev.key === 'ArrowRight') camera.target.x += step;
    else if (ev.key === 'Escape') { contextInspector.classList.add('hidden'); setDrawer(null); openPresModal(false); }
  });

  function renderMachineInspector(mid) {
    const mn = machineNodes.get(mid);
    if (!mn) return;
    const reg = registryMachines[mid] || {};
    const spec = reg.equipment_spec || {};
    const cap = reg.capacity_and_cycle || {};
    const util = reg.utilisation_and_bottleneck || {};
    const src = reg.engineering_source_and_qualification || {};
    const rep = reg.representation || {};

    const statusCls = mn.currentStatus === 'CURING' ? 'tag-cure' : mn.currentStatus === 'RUNNING' ? 'tag-run' : 'tag-idle';
    const lodTag = mn.isLod350 ? '<span class="tag-lod">LOD 350 REF</span>' : '';
    const oemRaw = String(spec.oem_make_model || '');
    const isTier2Ref = /TIER-2 OEM REF/i.test(oemRaw);
    const isSupplierVerified = !isTier2Ref && oemRaw && !/concept|unavail|unknown|generic|placeholder/i.test(oemRaw);
    const provTag = isTier2Ref
      ? '<span class="tag-lod">TIER-2 OEM REF · PO HOLD</span>'
      : isSupplierVerified
        ? '<span class="tag-run">SUPPLIER-VERIFIED</span>'
        : '<span class="tag-cure">CONCEPTUAL (NOT OEM CAD)</span>';
    const kitStr = mn.currentKits.length ? `${mn.currentStage} (${mn.currentKits.slice(0, 3).join(', ')})` : 'Idle (no active op)';
    inspectorTitle.textContent = `P2 Inspector · ${mn.meta.id}`;
    machineInspector.innerHTML = `
      <div style="margin-bottom:5px;"><strong>${mn.meta.id}</strong> · ${mn.meta.assetId} (${mn.meta.zoneId})${lodTag} ${provTag}</div>
      <table class="spec-table">
        <tr><th>1. Spec &amp; Footprint</th><td>${spec.oem_make_model || 'Conceptual placeholder'} · ${spec.footprint_m || `${mn.bw.toFixed(2)}×${mn.bd.toFixed(2)} m`} · (${mn.meta.x}m, ${mn.meta.z}m)</td></tr>
        <tr><th>2. Capacity &amp; Cycle</th><td>Batch ${cap.max_batch_kits ?? 1} kit · Avg ${cap.avg_cycle_time_min ?? '—'} min · ${cap.total_des_ops ?? mn.opsCount} DES ops</td></tr>
        <tr><th>3. Tooling / Mould</th><td>${reg.tooling_allocation || 'Unavailable'}</td></tr>
        <tr><th>4. Energy (kW)</th><td>${reg.energy_consumption || 'Unavailable'}</td></tr>
        <tr><th>5. Current Sim Op</th><td><span class="${statusCls}">${mn.currentStatus}</span> · ${kitStr}</td></tr>
        <tr><th>6. Operator Alloc</th><td>Live ${mn.currentOpsAllocated} / Peak ${reg.operator_allocation?.peak_operators_required ?? 0} tech(s)</td></tr>
        <tr><th>7. WIP Queue</th><td><strong>${mn.queuedKits}</strong> kit(s) waiting</td></tr>
        <tr><th>8. Util &amp; Bottleneck</th><td><strong>${util.des_utilisation_pct ?? mn.utilPct}%</strong> · Rank #${util.bottleneck_rank ?? '—'}/41 (${util.bottleneck_tier || 'SIM'})</td></tr>
        <tr><th>9. Maintenance</th><td>${reg.maintenance_schedule || 'Unavailable (0.9 m clearance)'}</td></tr>
        <tr><th>10. Source &amp; Qual</th><td>${provTag} · ${src.qualification_status || 'SIMULATED — PROD: HOLD'} · <code>${mn.modelFile}</code>${rep.presentation_blend ? ' · <strong>Blender PBR (unapproved ref)</strong>' : ''}</td></tr>
      </table>
    `;
    contextInspector.classList.remove('hidden');
  }

  function restoreAllMachinesVisibility() {
    machineNodes.forEach((mn) => {
      mn.root.setEnabled(true);
      mn.meshes.forEach((cm) => { cm.isVisible = true; });
      mn.apron.isVisible = true;
      mn.bollards.forEach((b) => { b.isVisible = true; });
      mn.beacon.isVisible = true;
    });
    stagedTrolleys.forEach((tr) => tr.setEnabled(true));
    v28MouldRoot.setEnabled(true);
    updateSignage(true);
  }

  function highlightDepartmentPad(deptId) {
    document.querySelectorAll('.dept-btn').forEach((b) => b.classList.toggle('active', b.dataset.deptId === deptId));
    deptRecords.forEach((rec, id) => {
      const sel = id === deptId;
      rec.zMat.alpha = sel ? 0.36 : 0.14;
      rec.borders.forEach((br) => { br.alpha = sel ? 1.0 : 0.65; });
    });
  }

  function selectDepartment(deptId, focusCam = true) {
    state.selectedDeptId = deptId;
    state.selectedMachineId = null;
    state.isolated = false;
    document.getElementById('btn-isolate').classList.remove('active');
    document.getElementById('btn-insp-isolate').classList.remove('active');
    selMachine.value = '';
    machineNodes.forEach((mn) => { mn.envBox.isVisible = false; });
    restoreAllMachinesVisibility();
    highlightDepartmentPad(deptId);

    const rec = deptRecords.get(deptId);
    if (!rec) return;
    inspectorTitle.textContent = `Department · ${rec.label}`;
    const refTag = rec.isReferenceDept ? '<span class="tag-lod">REFERENCE DEPT</span>' : '';
    machineInspector.innerHTML = `
      <div><strong>${rec.name}</strong> (${rec.wing} wing${rec.enclosed ? ' · Enclosed' : ''})${refTag}</div>
      <div>${rec.detail}</div>
      <div>Bays: <strong>${rec.bayCount}</strong> (0 aisle intrusion) · Center: (${rec.cx.toFixed(1)} m, ${rec.cz.toFixed(1)} m)</div>
      <div>Machines (${rec.machineIds.length}): <strong>${rec.machineIds.join(', ') || 'Support / Staging'}</strong></div>
    `;
    contextInspector.classList.remove('hidden');
    syncMouldButtonContext();
    if (focusCam) {
      const rad = Math.max(9.5, Math.min(24.0, Math.hypot(rec.w, rec.d) * 1.05));
      setCam(1.28, 0.94, rad, rec.cx, 0.9, rec.cz);
    }
  }

  function selectMachine(mid, focusCam = true) {
    state.selectedMachineId = mid;
    selMachine.value = mid || '';
    if (!mid) {
      state.isolated = false;
      document.getElementById('btn-isolate').classList.remove('active');
      document.getElementById('btn-insp-isolate').classList.remove('active');
    }
    machineNodes.forEach((mn, id) => {
      mn.envBox.isVisible = (id === mid);
      const vis = !state.isolated || !mid || (id === mid);
      mn.root.setEnabled(vis);
      mn.meshes.forEach((cm) => { cm.isVisible = vis; });
      mn.apron.isVisible = vis;
      mn.bollards.forEach((b) => { b.isVisible = vis; });
      mn.beacon.isVisible = vis;
    });
    stagedTrolleys.forEach((tr, sid) => {
      tr.setEnabled(!state.isolated || !mid || sid === mid);
    });
    v28MouldRoot.setEnabled(!state.isolated || !mid || mid === 'FRAME_MOULDING-1');
    updateSignage(true);
    if (mid && machineNodes.has(mid)) {
      const mn = machineNodes.get(mid);
      state.selectedDeptId = mn.meta.zoneId;
      highlightDepartmentPad(mn.meta.zoneId);
      renderMachineInspector(mid);
      syncMouldButtonContext();
      if (focusCam) setCam(1.24, 1.02, 6.2, mn.meta.x, 1.05, mn.meta.z);
    } else {
      contextInspector.classList.add('hidden');
      syncMouldButtonContext();
    }
  }

  // Populate 17-Department Directory
  deptDirectory.innerHTML = '';
  facilitiesMeta.forEach((fac) => {
    const rec = deptRecords.get(fac.id);
    const btn = document.createElement('button');
    btn.className = `dept-btn wing-${fac.wing}`;
    btn.dataset.deptId = fac.id;
    btn.innerHTML = `<span>${fac.label}</span><span class="dept-cnt">${rec.machineIds.length}</span>`;
    btn.addEventListener('click', () => selectDepartment(fac.id, true));
    deptDirectory.appendChild(btn);
  });

  selMachine.innerHTML = '<option value="">— Select Canonical Machine (41) —</option>' +
    machines.map((m) => `<option value="${m.id}">${m.id} [${m.assetId}]</option>`).join('');

  selArch.innerHTML = factoryData.wp17_architectures.map((a, i) =>
    `<option value="${i}">${a.arch_id} — ${a.config.frame_moulds} moulds ($${(a.economics_usd.total_capex_usd/1000).toFixed(0)}k)</option>`
  ).join('');
  selArch.value = String(state.archIndex);

  const ARCH_ACTIVE_MACHINES = {
    'ARCH-A': ['AUTOCLAVE-1'],
    'ARCH-B': ['FRAME_MOULDING-1', 'FRAME_MOULDING-2', 'FORK_MOULDING-1'],
    'ARCH-C': ['AUTOCLAVE-1'],
    'ARCH-D': ['AUTOCLAVE-1'],
    'ARCH-E': ['FRAME_MOULDING-1', 'FRAME_MOULDING-2'],
  };

  function applyArchitectureScenario(idx) {
    state.archIndex = idx;
    selArch.value = String(idx);
    const a = factoryData.wp17_architectures[idx];
    const activeIds = ARCH_ACTIVE_MACHINES[a.arch_id] || [];
    const activeSet = new Set(activeIds);

    machineNodes.forEach((mn, id) => {
      mn.archHighlight = activeSet.has(id);
    });
    evaluateDES(state.simTimeMin, true);

    archKpis.innerHTML = `
      <div class="kpi"><span class="k">Saleable/mo</span><span class="v">${a.throughput.saleable_units}</span></div>
      <div class="kpi"><span class="k">CAPEX</span><span class="v">$${(a.economics_usd.total_capex_usd/1000).toFixed(0)}k</span></div>
      <div class="kpi"><span class="k">kWh / unit</span><span class="v">${a.energy.kwh_per_saleable_frameset}</span></div>
      <div class="kpi"><span class="k">Loaded $/u</span><span class="v">$${a.economics_usd.unit_fully_loaded_usd}</span></div>
    `;
    const mandrelsNote = a.config.layup_mandrels ? ` · ${a.config.layup_mandrels} mandrels` : '';
    archBehaviourNote.innerHTML = `
      <strong>${a.arch_id} Active Config:</strong> ${a.config.frame_moulds} frame moulds${mandrelsNote} · ${a.config.cure_machines} cure station(s) · batch ${a.config.cure_batch_size} · ${a.config.cure_cycle_min} min · ${a.config.operators} operators.<br/>
      Highlighted floor stations: <strong>${activeIds.join(', ')}</strong> (baseline 3,899-op DES schedule preserved).
    `;
    updateHudStatus();
  }

  const stVf = factoryData.wp18_cpt_fea.VOID_FREE_1p53_GCM3.ST_vertical_saddle;
  const stBkl = factoryData.wp21_st_buckle.VOID_FREE_1p53_GCM3;
  v28Kpis.innerHTML = `
    <div>Master STEP: <code>56a5e12b…eab151</code> (UNMODIFIED)</div>
    <div>Integrated at: <strong>${state.v28IntegratedStations.length} stations</strong> (True Boolean Cavity at Press)</div>
    <div>ST Wall (Void-Free): <strong>1.350 mm</strong> vs Rev-1 <strong>2.016 mm</strong></div>
    <div>ST Tsai-Wu RF: <strong>${stVf.tsai_wu_rf}</strong> · *BUCKLE &lambda;1: <strong>${stBkl.governing_buckling_load_factor}</strong></div>
    <div>ST Clamp RF (6 N·m): <strong style="color:#f87171">${factoryData.wp21_clamping.clamping_rf_voidfree} (REINFORCE)</strong></div>
    <div>100k Fatigue RF: <strong>${factoryData.wp21_fatigue.st_fatigue_reserve_factor}</strong> (G5 physical pending)</div>
  `;

  function updateHudStatus() {
    const archId = factoryData.wp17_architectures[state.archIndex]?.arch_id || 'ARCH-B';
    const modeLbl = state.renderMode === 'performance' ? 'Operational Performance' : 'Operational High-Detail';
    hudStatus.textContent = `${modeLbl} · ${archId} · 17 Depts · ${state.loadedMachines} Machines · Unified Registry`;
  }

  // Event Bindings
  document.getElementById('btn-mode-perf').addEventListener('click', () => setRenderMode('performance'));
  document.getElementById('btn-mode-high').addEventListener('click', () => setRenderMode('high-detail'));

  const bindPreset = (id, key) => {
    document.getElementById(id).addEventListener('click', () => {
      document.querySelectorAll('.cam-strip .dock-btn').forEach((b) => b.classList.remove('active'));
      document.getElementById(id).classList.add('active');
      PRESETS[key]();
    });
  };
  bindPreset('btn-view-overview', 'overview');
  bindPreset('btn-view-top', 'top');
  bindPreset('btn-view-walk', 'walk');
  bindPreset('btn-view-layup', 'layup');
  bindPreset('btn-view-moulding', 'moulding');
  bindPreset('btn-view-v28', 'v28');

  selMachine.addEventListener('change', () => selectMachine(selMachine.value || null, true));

  const toggleIsolate = () => {
    const targetId = state.selectedMachineId || 'FRAME_MOULDING-1';
    const shouldFocus = !state.selectedMachineId;
    state.isolated = !state.isolated;
    document.getElementById('btn-isolate').classList.toggle('active', state.isolated);
    document.getElementById('btn-insp-isolate').classList.toggle('active', state.isolated);
    selectMachine(targetId, shouldFocus);
  };
  document.getElementById('btn-isolate').addEventListener('click', toggleIsolate);
  document.getElementById('btn-insp-isolate').addEventListener('click', toggleIsolate);

  document.getElementById('btn-cutaway').addEventListener('click', () => {
    state.cutaway = !state.cutaway;
    updateDynamicCutaway();
  });
  document.getElementById('btn-signage').addEventListener('click', () => {
    state.showSignage = !state.showSignage;
    document.getElementById('btn-signage').classList.toggle('active', state.showSignage);
    updateSignage(true);
  });
  document.getElementById('btn-flow').addEventListener('click', () => {
    state.showFlow = !state.showFlow;
    flowLines.forEach((l) => { l.isVisible = state.showFlow; });
    document.getElementById('btn-flow').classList.toggle('active', state.showFlow);
  });
  document.getElementById('btn-heatmap').addEventListener('click', () => {
    state.heatmap = !state.heatmap;
    document.getElementById('btn-heatmap').classList.toggle('active', state.heatmap);
    evaluateDES(state.simTimeMin, true);
  });
  document.getElementById('btn-twin-reveal')?.addEventListener('click', () => toggleTwinReveal());
  document.getElementById('btn-fault-view')?.addEventListener('click', () => toggleFaultView());

  // Track A: Day-1 Pilot Capex (₹2.00 Cr, 14-19/mo) vs Full Scale (300-600/mo) 3D Floorplan Toggle
  const PHASE2_EXPANSION_IDS = new Set(['FRAME_LAYUP-3', 'FRAME_LAYUP-4', 'FORK_LAYUP-2', 'FRAME_MOULDING-2', 'DEMOULDING-2', 'ASSEMBLY-3', 'ASSEMBLY-4', 'TEST-03', 'TEST-04']);
  state.pilotMode = false;
  const togglePilotScale = (forceVal = null) => {
    const next = (forceVal !== null) ? Boolean(forceVal) : !state.pilotMode;
    if (next && state.ansysActive) toggleAnsysFea(false);
    if (next && state.productStudioActive) toggleProductStudio(false);
    state.pilotMode = next;
    document.getElementById('btn-pilot-scale')?.classList.toggle('active', next);
    machineNodes.forEach((mn, mid) => {
      const vis = (next && PHASE2_EXPANSION_IDS.has(mid)) ? 0.24 : 1.0;
      mn.meshes.forEach((mesh) => { mesh.visibility = vis; });
    });
    if (modeBanner) {
      if (next) {
        modeBanner.classList.remove('hidden', 'mode-studio', 'mode-fault');
        modeBanner.classList.add('mode-reveal');
        modeBanner.textContent = 'PILOT CAPEX VIEW (₹2.00 CR · 14–19 BIKES/MO) — PHASE-2 EXPANSION SLOTS GHOSTED (SIMULATED)';
      } else {
        syncModeBanner();
      }
    }
    scene.render();
  };
  document.getElementById('btn-pilot-scale')?.addEventListener('click', () => togglePilotScale());

  // Track B: Hands-Free Guided U-Flow Executive Plant Tour (Optional Synchronized Captions + Audio)
  const TOUR_STOPS = [
    { cam: [1.29, 0.92, 44.0, 0.0, 0.8, 0.0], caption: 'TOUR 1/6 · VAYUSHASTR 44×28m FACTORY TWIN — 17 DEPTS, 41 STATIONS, 8/8 HOLDS ACTIVE (SIMULATED)', action: () => toggleTwinReveal(true) },
    { cam: [1.18, 0.96, 11.5, -14.8, 1.0, -8.5], caption: 'TOUR 2/6 · ZONE 1 CLEAN — −18 °C PREPREG COLD STORAGE & ZÜND LASER PLY CUTTING (SIMULATED)', action: () => toggleTwinReveal(false) },
    { cam: [1.18, 0.96, 10.5, -3.35, 0.95, -7.0], caption: 'TOUR 3/6 · ZONE 1/2 — COMPOSITE LAYUP WORKCELLS & HEATED MOULDING PRESSES (SIMULATED)', action: null },
    { cam: [1.22, 0.96, 9.5, 13.5, 1.1, -9.8], caption: 'TOUR 4/6 · ZONE 2 HOT CURE — AUTOCLAVE 135 °C / 6 BAR + SIMULATED FAULT CASCADE (NOT LIVE SENSING)', action: () => toggleFaultView(true, 'autoclave_drop') },
    { cam: [1.35, 0.98, 12.0, 15.8, 1.1, 6.2], caption: 'TOUR 5/6 · ZONE 3 (−P DUST / VOC) — 5-AXIS CNC TRIMMING & DOWNDRAFT PAINT BOOTH (SIMULATED)', action: () => toggleFaultView(false) },
    { cam: [1.25, 0.95, 14.0, -2.5, 1.0, 8.2], caption: 'TOUR 6/6 · ZONE 4 QA/ASSY — PAUT 5 MHz NDT, ISO 4210 LAB & SW DISPATCH (8/8 HOLDS ACTIVE)', action: null },
  ];
  state.guidedTourActive = false;
  state.guidedTourStep = 0;
  let tourTimer = null;
  const applyTourStop = (idx) => {
    const st = TOUR_STOPS[idx % TOUR_STOPS.length];
    state.guidedTourStep = idx % TOUR_STOPS.length;
    setCam(...st.cam);
    if (st.action) st.action();
    if (modeBanner) {
      modeBanner.classList.remove('hidden', 'mode-studio', 'mode-fault');
      modeBanner.classList.add('mode-reveal');
      modeBanner.textContent = st.caption;
    }
  };
  const toggleGuidedTour = (forceVal = null) => {
    const next = (forceVal !== null) ? Boolean(forceVal) : !state.guidedTourActive;
    if (tourTimer) { clearInterval(tourTimer); tourTimer = null; }
    const audioEl = document.getElementById('tour-audio');
    if (next) {
      if (state.ansysActive) toggleAnsysFea(false);
      if (state.productStudioActive) toggleProductStudio(false);
      state.guidedTourActive = true;
      document.getElementById('btn-guided-tour')?.classList.add('active');
      applyTourStop(0);
      let step = 1;
      tourTimer = setInterval(() => {
        if (!state.guidedTourActive) { clearInterval(tourTimer); tourTimer = null; return; }
        if (step >= TOUR_STOPS.length) { toggleGuidedTour(false); return; }
        applyTourStop(step++);
      }, 11000);
      if (audioEl && audioEl.getAttribute('src')) {
        audioEl.currentTime = 0;
        audioEl.play().catch(() => {});
      }
    } else {
      state.guidedTourActive = false;
      document.getElementById('btn-guided-tour')?.classList.remove('active');
      if (audioEl) { try { audioEl.pause(); audioEl.currentTime = 0; } catch (_) {} }
      toggleTwinReveal(false);
      toggleFaultView(false);
      syncModeBanner();
    }
  };
  document.getElementById('btn-guided-tour')?.addEventListener('click', () => toggleGuidedTour());

  const toggleMouldOpen = () => { state.mouldOpen = !state.mouldOpen; updateMouldOpen(); };
  document.getElementById('btn-mould-open').addEventListener('click', toggleMouldOpen);
  document.getElementById('btn-insp-mould').addEventListener('click', toggleMouldOpen);

  document.getElementById('btn-reset').addEventListener('click', () => {
    if (state.ansysActive) toggleAnsysFea(false);
    if (state.productStudioActive) toggleProductStudio(false);
    toggleGuidedTour(false);
    togglePilotScale(false);
    toggleTwinReveal(false);
    toggleFaultView(false);
    state.isolated = false;
    state.heatmap = false;
    state.selectedDeptId = null;
    document.getElementById('btn-isolate').classList.remove('active');
    document.getElementById('btn-insp-isolate').classList.remove('active');
    document.getElementById('btn-heatmap').classList.remove('active');
    document.querySelectorAll('.dept-btn').forEach((b) => b.classList.remove('active'));
    deptRecords.forEach((r) => {
      r.zMat.alpha = 0.14;
      r.borders.forEach((br) => { br.alpha = 0.90; });
    });
    selectMachine(null, false);
    setDrawer(null);
    openPresModal(false);
    PRESETS.overview();
  });

  selArch.addEventListener('change', () => applyArchitectureScenario(Number(selArch.value)));
  btnPlay.addEventListener('click', () => { state.playing = !state.playing; btnPlay.textContent = state.playing ? 'Pause' : 'Play'; });
  selSpeed.addEventListener('change', () => { state.speed = Number(selSpeed.value); });
  simSlider.addEventListener('input', () => { state.simTimeMin = Number(simSlider.value); evaluateDES(state.simTimeMin, true); });

  scene.onPointerObservable.add((pi) => {
    if (pi.type !== PointerEventTypes.POINTERTAP || !pi.pickInfo?.hit) return;
    const md = pi.pickInfo.pickedMesh?.metadata;
    if (!md) return;
    if (md.machineId) selectMachine(md.machineId, true);
    else if (md.deptId) selectDepartment(md.deptId, true);
  });

  // Apply default Performance Mode & initial ARCH-B scenario
  setRenderMode('high-detail');
  applyArchitectureScenario(state.archIndex);
  evaluateDES(state.simTimeMin, true);
  state.startupMs = Math.round(performance.now() - T_INIT_START);

  let lastFrame = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    if (state.playing) {
      state.simTimeMin += dt * (state.speed / 10.0);
      if (state.simTimeMin > 31680) state.simTimeMin = 480;
      simSlider.value = String(Math.floor(state.simTimeMin));
      evaluateDES(state.simTimeMin, false);
    }
    if (state.ansysActive) {
      ansysGroup.rotation.y += dt * 0.45;
      if (state.feaCase === 'spark07_aero_cp') {
        const flowPulse = 0.55 + 0.35 * Math.sin(now * 0.008);
        aeroStreamLines.forEach((ls, idx) => { ls.alpha = 0.45 + 0.45 * Math.abs(Math.sin(now * 0.006 + idx * 0.4)); });
        mFeaPed.alpha = 0.24 + 0.10 * flowPulse;
      }
    }
    if (state.productStudioActive) {
      productStudioGroup.rotation.y += dt * 0.38;
      const holdPulse = 0.55 + 0.45 * Math.sin(now * 0.008);
      mPinHold.emissiveColor = new Color3(0.98 * holdPulse, 0.22 * holdPulse, 0.22 * holdPulse);
    }
    if (state.twinRevealActive) updateTwinReveal(dt);
    if (state.faultViewActive) updateFaultPulse(now);
    // Subtle simulated DES activity pulse on active RUNNING / CURING machine beacons (respecting base scale)
    const desPulse = 1.0 + 0.18 * Math.sin(now * 0.005);
    machineNodes.forEach((mn) => {
      const baseS = mn.beaconBaseScale || (mn.beaconBaseScale = mn.beacon.scaling.x);
      if (mn.currentStatus === 'RUNNING' || mn.currentStatus === 'CURING') {
        mn.beacon.scaling.set(baseS * desPulse, baseS, baseS * desPulse);
      } else if (mn.beacon.scaling.x !== baseS) {
        mn.beacon.scaling.set(baseS, baseS, baseS);
      }
    });
    updateDynamicCutaway();
    scene.render();
    updateSignage(false);
  });
  window.addEventListener('resize', () => engine.resize());

  window.__FACTORY_TWIN__ = {
    getState: () => ({
      ready: true,
      startupMs: state.startupMs,
      renderMode: state.renderMode,
      registryLoaded: state.registryLoaded,
      loadedMachines: state.loadedMachines,
      loadedV28Assets: state.loadedV28Assets,
      lod350AssetsLoaded: state.lod350AssetsLoaded,
      v28IntegratedStations: state.v28IntegratedStations,
      spineAssetsLoaded: state.spineAssetsLoaded,
      deptCount: deptRecords.size,
      simTimeMin: Math.floor(state.simTimeMin),
      activeOpsCount: lastActiveOps.length,
      batchOpsCount: lastBatchOpsCount,
      batchedKitsCount: lastBatchedKitsCount,
      activeKitCount: lastActiveKitCount,
      visibleWipCount: lastVisibleWip,
      operatorsReqCount: lastOperatorsReq,
      visibleOperatorsCount: lastVisibleOperators,
      queuedKitsCount: lastQueuedCount,
      completedUnits: lastCompletedUnits,
      visibleMachinesCount: [...machineNodes.values()].filter((mn) => mn.meshes.some((cm) => cm.isVisible)).length,
      highlightedArchMachines: [...machineNodes.entries()].filter(([, mn]) => mn.archHighlight).map(([id]) => id),
      selectedMachineId: state.selectedMachineId,
      selectedDeptId: state.selectedDeptId,
      inspectorVisible: !contextInspector.classList.contains('hidden'),
      presModalVisible: !presModal.classList.contains('hidden'),
      openDrawer: state.openDrawer,
      cutaway: state.cutaway,
      cutawayWallsHidden: state.cutawayWallsHidden,
      showSignage: state.showSignage,
      showFlow: state.showFlow,
      isolated: state.isolated,
      heatmap: state.heatmap,
      mouldOpen: state.mouldOpen,
      ansysActive: state.ansysActive,
      productStudioActive: state.productStudioActive,
      productTier: state.productTier,
      productSize: state.productSize,
      aeroYawDeg: state.aeroYawDeg,
      twinRevealActive: state.twinRevealActive,
      faultViewActive: state.faultViewActive,
      pilotMode: state.pilotMode,
      guidedTourActive: state.guidedTourActive,
      feaCase: state.feaCase,
      activeFault: state.activeFault,
      predictiveState: state.predictiveState,
      financeScenario: `${state.financeGst}_${state.financeDays}`,
      archId: factoryData.wp17_architectures[state.archIndex].arch_id,
      viewportPct: Number(((canvas.clientWidth * canvas.clientHeight) / (window.innerWidth * window.innerHeight) * 100).toFixed(1)),
      cameraAlpha: Number(camera.alpha.toFixed(3)),
      cameraBeta: Number(camera.beta.toFixed(3)),
      cameraTarget: [Number(camera.target.x.toFixed(2)), Number(camera.target.y.toFixed(2)), Number(camera.target.z.toFixed(2))],
      cameraRadius: Number(camera.radius.toFixed(2)),
      errors: state.errors,
    }),
    setRenderMode: (m) => { setRenderMode(m); scene.render(); },
    setDrawer: (d) => { setDrawer(d); scene.render(); },
    setArch: (idx) => { applyArchitectureScenario(idx); scene.render(); },
    setCam: (a, b, r, tx, ty, tz) => { setCam(a, b, r, tx, ty, tz); scene.render(); },
    openPresentation: (show) => { openPresModal(show); },
    toggleProductStudio: (show) => { toggleProductStudio(show); },
    setProductStudioConfig: (opts) => { updateProductStudioConfig(opts); },
    setAeroYaw: (deg) => { syncAeroYaw(deg); scene.render(); },
    setSimTime: (tMin) => {
      state.playing = false; btnPlay.textContent = 'Play';
      state.simTimeMin = tMin; simSlider.value = String(tMin);
      evaluateDES(tMin, true); scene.render();
    },
    selectDepartment: (did) => { selectDepartment(did, true); scene.render(); },
    selectMachine: (mid) => { selectMachine(mid, true); scene.render(); },
    clickPreset: (btnId) => { document.getElementById(btnId)?.click(); scene.render(); },
    renderNow: () => { updateDynamicCutaway(); scene.render(); updateSignage(true); },
    // P4 Mandatory 30-Second Active Benchmark: DES playback + smooth camera orbit + machine selection cycling
    measureActivePerf: (durationMs = 30000) => new Promise((resolve) => {
      state.playing = true;
      btnPlay.textContent = 'Pause';
      state.speed = 60;
      const cycleMachines = ['FRAME_LAYUP-1', 'FRAME_MOULDING-1', 'AUTOCLAVE-1', 'ASSEMBLY-1', 'INSPECTION-1'];
      let cycleIdx = 0;
      let lastCycleSwitch = performance.now();
      PRESETS.overview();

      const times = [];
      const start = performance.now();
      let prev = start;
      function tick(now) {
        times.push(now - prev);
        prev = now;
        // Continuous camera orbit during benchmark
        camera.alpha += 0.006;
        // Cycle machine selection every 6 seconds without hiding any objects
        if (now - lastCycleSwitch >= 6000) {
          lastCycleSwitch = now;
          selectMachine(cycleMachines[cycleIdx % cycleMachines.length], false);
          cycleIdx++;
        }
        if (now - start < durationMs) {
          requestAnimationFrame(tick);
        } else {
          const sorted = [...times].sort((a, b) => a - b);
          const avgMs = times.reduce((a, b) => a + b, 0) / Math.max(1, times.length);
          const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] || avgMs;
          const mem = performance.memory ? {
            usedJSHeapMB: Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)),
            totalJSHeapMB: Number((performance.memory.totalJSHeapSize / 1048576).toFixed(1)),
          } : null;
          resolve({
            frames: times.length,
            durationMs: Math.round(now - start),
            avgFps: Number((1000 / Math.max(1, avgMs)).toFixed(1)),
            p95FrameMs: Number(p95Ms.toFixed(1)),
            machinesCycled: cycleIdx,
            jsHeap: mem,
          });
        }
      }
      requestAnimationFrame(tick);
    }),
  };
}

init().catch((err) => {
  state.errors.push(String(err));
  hudStatus.textContent = `Init error: ${err.message}`;
  console.error(err);
});
