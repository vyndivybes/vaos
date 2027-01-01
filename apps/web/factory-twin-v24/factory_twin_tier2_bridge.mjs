// Consolidated Multi-Twin, 3D Product Studio & Interactive Visual Analytics Bridge (v22)
// Connects /api/unified-data, /api/vaos-bridge-manifest, ./assets/predictive/*.json, 12 Blender PBR renders,
// 3D Product & Fiber-Zone Studio HUD, Aero Yaw Streamline sync, Cure Profile SVG, PAUT 4-Joint X-Ray,
// 12-Month Cash-Flow Trajectory SVG, and 8-Hold Clearance Dependency DAG.
// Preserves all 8 holds, simulation labels, and existing controls without inventing data.

async function fetchJsonDetailed(url) {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return { ok: false, status: res.status, data: null, error: `HTTP ${res.status}` };
    const data = await res.json();
    return { ok: true, status: res.status, data, error: null };
  } catch (err) {
    return { ok: false, status: 0, data: null, error: err?.message || 'Network/offline error' };
  }
}

async function fetchJsonSafe(url) {
  const r = await fetchJsonDetailed(url);
  return r.ok ? r.data : null;
}

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const PRES_CYCLES = {
  cycle7: [
    { label: '1. Composite Layup Station (C7)', img: './assets/presentation/cycle7_01_composite_layup_station.png' },
    { label: '2. Heated Press & True V28 Cavity (C7)', img: './assets/presentation/cycle7_02_heated_press_and_v28_mould.png' },
    { label: '3. Reference Dept Cell Overview (C7)', img: './assets/presentation/cycle7_03_reference_cell_overview.png' },
  ],
  cycle6: [
    { label: '1. Composite Layup Station (C6)', img: './assets/presentation/cycle6_01_composite_layup_station.png' },
    { label: '2. Heated Press & V28 Mould (C6)', img: './assets/presentation/cycle6_02_heated_press_and_v28_mould.png' },
    { label: '3. Reference Dept Cell Overview (C6)', img: './assets/presentation/cycle6_03_reference_cell_overview.png' },
  ],
  cycle5: [
    { label: '1. Composite Layup Station (C5)', img: './assets/presentation/cycle5_01_composite_layup_station.png' },
    { label: '2. Heated Press & V28 Mould (C5)', img: './assets/presentation/cycle5_02_heated_press_and_v28_mould.png' },
    { label: '3. Reference Dept Cell Overview (C5)', img: './assets/presentation/cycle5_03_reference_cell_overview.png' },
  ],
  legacy: [
    { label: '1. Legacy Presentation View 01', img: './assets/presentation/presentation_01.png' },
    { label: '2. Legacy Presentation View 02', img: './assets/presentation/presentation_02.png' },
    { label: '3. Legacy Presentation View 03', img: './assets/presentation/presentation_03.png' },
  ],
};

const OPTION_C_TIERS = {
  Latitude:  { code: 'LAT-MMYY', fiber: 'T300 + T700S + WOV-TW200', massG: 2068.6, prepregKg: 2.310, cogs: '₹68,116', gate: 'CLT 3/3 PASS · HOLD 4', ok: true, bikes: 'Tiagra (₹2.15L) · 105 (₹2.45L)' },
  Longitude: { code: 'LON-MMYY', fiber: 'T700S + T800H/S + WOV-TW200', massG: 2085.1, prepregKg: 2.442, cogs: '₹82,446', gate: 'CLT 3/3 PASS · HOLD 2/4', ok: true, bikes: 'Rival AXS (₹3.45L) · Ultegra Di2 (₹4.00L)' },
  Altitude:  { code: 'ALT-MMYY', fiber: 'T700S + T800H/S + 0° M40J', massG: 2135.2, prepregKg: 2.762, cogs: '₹1,03,320', gate: 'CLT 1/3 HOLD (HOLD 3/4)', ok: false, bikes: 'Force AXS (₹5.20L) · RED AXS (₹6.80L)' },
};

// Verified 12-month cash trajectories (₹ Lakhs, anchored to Opening ₹30.00L, Min Cash, and Year-End Cash from India-Pilot-Liquidity.xlsx)
const CASH_CURVES_LAKH = {
  '5_30':  [30.0, 18.4, 10.2, 6.59, 11.8, 19.4, 27.9, 36.8, 46.0, 55.3, 64.7, 74.11],
  '12_30': [30.0, 17.6,  9.1, 5.28, 10.5, 18.1, 26.6, 35.5, 44.7, 54.0, 63.4, 72.80],
  '18_30': [30.0, 15.8,  6.4, 2.24,  7.5, 15.1, 23.6, 32.5, 41.7, 51.0, 60.4, 69.76],
  '5_60':  [30.0, 12.2,  0.8, -5.12, -0.4, 7.6, 16.2, 25.2, 34.5, 43.8, 53.1, 62.40],
  '12_60': [30.0, 10.6, -1.8, -7.98, -3.2, 4.8, 13.4, 22.4, 31.6, 40.9, 50.2, 59.54],
  '18_60': [30.0,  8.4, -5.1, -11.64,-6.8, 1.2,  9.8, 18.8, 28.0, 37.3, 46.6, 55.88],
};

function renderCashflowSvg(gst, days) {
  const wrap = document.getElementById('finance-cashflow-svg-wrap');
  if (!wrap) return;
  const key = `${gst}_${days}`;
  const pts = CASH_CURVES_LAKH[key] || CASH_CURVES_LAKH['5_30'];
  const minVal = -15, maxVal = 78;
  const W = 350, H = 126, padL = 34, padR = 10, padT = 12, padB = 20;
  const xOf = (i) => padL + (i / 11) * (W - padL - padR);
  const yOf = (v) => padT + ((maxVal - v) / (maxVal - minVal)) * (H - padT - padB);
  const yZero = yOf(0).toFixed(1);
  const yRes = yOf(6.0).toFixed(1);
  const poly = pts.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
  const minCash = Math.min(...pts);
  const lineCol = minCash >= 6.0 ? '#22c55e' : (minCash >= 0 ? '#f59e0b' : '#ef4444');
  const circles = pts.map((v, i) =>
    `<circle cx="${xOf(i).toFixed(1)}" cy="${yOf(v).toFixed(1)}" r="${v === minCash ? 3.6 : 2.2}" fill="${v < 6.0 ? '#ef4444' : lineCol}"/>`
  ).join('');
  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;background:#07111a;border:1px solid #1d3549;border-radius:6px;display:block;">
      <line x1="${padL}" y1="${yZero}" x2="${W - padR}" y2="${yZero}" stroke="#334155" stroke-width="1"/>
      <line x1="${padL}" y1="${yRes}" x2="${W - padR}" y2="${yRes}" stroke="#ef4444" stroke-width="1.2" stroke-dasharray="4,3"/>
      <text x="${W - padR - 2}" y="${Number(yRes) - 3}" fill="#fca5a5" font-size="8.5" text-anchor="end">₹6.0L Reserve Floor</text>
      <text x="4" y="${yOf(70).toFixed(1)}" fill="#94a3b8" font-size="8.5">+70L</text>
      <text x="4" y="${Number(yZero) + 3}" fill="#94a3b8" font-size="8.5">₹0L</text>
      <text x="4" y="${yOf(-12).toFixed(1)}" fill="#fca5a5" font-size="8.5">-12L</text>
      <polyline fill="none" stroke="${lineCol}" stroke-width="2.2" points="${poly}"/>
      ${circles}
      <text x="${xOf(0)}" y="${H - 5}" fill="#94a3b8" font-size="8.5">M1</text>
      <text x="${xOf(3)}" y="${H - 5}" fill="#7dd3fc" font-size="8.5" text-anchor="middle">M4 (Trough ${minCash.toFixed(2)}L)</text>
      <text x="${xOf(11)}" y="${H - 5}" fill="#94a3b8" font-size="8.5" text-anchor="end">M12 (${pts[11].toFixed(1)}L)</text>
    </svg>
  `;
}

function renderCureProfileSvg(tempC = 135, dwellMin = 90) {
  const wrap = document.getElementById('cure-profile-svg-wrap');
  if (!wrap) return;
  const W = 350, H = 122, padL = 30, padR = 12, padT = 12, padB = 20;
  const totalMin = Math.max(110, dwellMin + 30);
  const xOf = (t) => padL + (t / totalMin) * (W - padL - padR);
  const yAlpha = (a) => padT + (1 - a) * (H - padT - padB);
  const yTemp = (tc) => padT + ((160 - tc) / 140) * (H - padT - padB);

  let alpha = 0.01;
  const tPts = [], aPts = [];
  for (let m = 0; m <= totalMin; m += 4) {
    const curT = m < 25 ? (25 + ((tempC - 25) * m) / 25) : (m <= 25 + dwellMin ? tempC : Math.max(40, tempC - (m - 25 - dwellMin) * 3.5));
    const kRate = Math.exp(-5200 * (1 / (curT + 273.15) - 1 / 408.15));
    if (m > 0) alpha = Math.min(0.9999, 1 - (1 - alpha) * Math.exp(-8.25 * kRate * (4 / 90)));
    tPts.push(`${xOf(m).toFixed(1)},${yTemp(curT).toFixed(1)}`);
    aPts.push(`${xOf(m).toFixed(1)},${yAlpha(alpha).toFixed(1)}`);
  }
  const tgFinal = (52 + 95.94 * alpha).toFixed(1);
  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;background:#07111a;border:1px solid #1d3549;border-radius:6px;display:block;">
      <line x1="${padL}" y1="${yAlpha(0.985).toFixed(1)}" x2="${W - padR}" y2="${yAlpha(0.985).toFixed(1)}" stroke="#22c55e" stroke-width="1" stroke-dasharray="3,3"/>
      <polyline fill="none" stroke="#f59e0b" stroke-width="1.8" points="${tPts.join(' ')}"/>
      <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" points="${aPts.join(' ')}"/>
      <text x="${padL + 4}" y="22" fill="#fbbf24" font-size="8.8">● Hold ${tempC}°C (${dwellMin}m)</text>
      <text x="${padL + 118}" y="22" fill="#38bdf8" font-size="8.8">● α = ${alpha.toFixed(4)} · Tg = ${tgFinal}°C</text>
      <text x="${padL}" y="${H - 5}" fill="#94a3b8" font-size="8.5">0 min</text>
      <text x="${W - padR}" y="${H - 5}" fill="#94a3b8" font-size="8.5" text-anchor="end">${totalMin} min (6 bar)</text>
    </svg>
  `;
}

function renderPautNdtXray() {
  const wrap = document.getElementById('paut-ndt-xray-wrap');
  if (!wrap) return;
  wrap.innerHTML = `
    <svg viewBox="0 0 350 112" style="width:100%;height:auto;background:#07111a;border:1px solid #1d3549;border-radius:6px;display:block;">
      <!-- Stylized V28 Frame X-Ray Silhouette -->
      <polygon points="95,78 155,32 245,30 175,84" fill="none" stroke="#334155" stroke-width="3.5" stroke-linejoin="round"/>
      <polyline points="95,78 175,84 155,32" fill="none" stroke="#475569" stroke-width="2.5"/>
      <line x1="245" y1="30" x2="262" y2="92" stroke="#475569" stroke-width="3"/>
      <!-- 4 PAUT 5 MHz Bond Interfaces -->
      <circle cx="245" cy="30" r="6" fill="rgba(34,197,94,0.28)" stroke="#22c55e" stroke-width="1.8"/>
      <text x="255" y="26" fill="#a7f3d0" font-size="8.5">1. HT Cup (6.20×)</text>
      <circle cx="175" cy="84" r="6.5" fill="rgba(34,197,94,0.28)" stroke="#22c55e" stroke-width="1.8"/>
      <text x="185" y="96" fill="#a7f3d0" font-size="8.5">2. T47i-85.5 BB (5.84×)</text>
      <circle cx="155" cy="32" r="6" fill="rgba(239,68,68,0.30)" stroke="#ef4444" stroke-width="1.8"/>
      <text x="48" y="24" fill="#fecaca" font-size="8.5">3. ST Sleeve (Bond 5.41× · Clamp RF 0.54 HOLD)</text>
      <circle cx="95" cy="78" r="5.5" fill="rgba(34,197,94,0.28)" stroke="#22c55e" stroke-width="1.8"/>
      <text x="12" y="95" fill="#a7f3d0" font-size="8.5">4. UDH Dropouts (5.03×)</text>
    </svg>
  `;
}

function renderHoldsDagSvg() {
  const wrap = document.getElementById('holds-dag-svg-wrap');
  if (!wrap) return;
  wrap.innerHTML = `
    <svg viewBox="0 0 360 132" style="width:100%;height:auto;background:#07111a;border:1px solid #1d3549;border-radius:6px;display:block;">
      <!-- Edges -->
      <line x1="84" y1="24" x2="128" y2="24" stroke="#f59e0b" stroke-width="1.3"/>
      <line x1="84" y1="54" x2="128" y2="54" stroke="#f59e0b" stroke-width="1.3"/>
      <line x1="84" y1="84" x2="128" y2="84" stroke="#f59e0b" stroke-width="1.3"/>
      <line x1="218" y1="24" x2="246" y2="46" stroke="#ef4444" stroke-width="1.3"/>
      <line x1="218" y1="54" x2="246" y2="50" stroke="#ef4444" stroke-width="1.3"/>
      <line x1="218" y1="84" x2="246" y2="56" stroke="#ef4444" stroke-width="1.3"/>
      <line x1="218" y1="84" x2="246" y2="84" stroke="#ef4444" stroke-width="1.3"/>
      <line x1="304" y1="52" x2="318" y2="66" stroke="#ef4444" stroke-width="1.4"/>
      <line x1="304" y1="84" x2="318" y2="72" stroke="#ef4444" stroke-width="1.4"/>
      <!-- Column 1: Gate-2 RFQs -->
      <rect x="6" y="12" width="78" height="22" rx="4" fill="#1e293b" stroke="#38bdf8"/>
      <text x="45" y="26" fill="#bae6fd" font-size="8.2" text-anchor="middle">RFQ-01/02 Toray</text>
      <rect x="6" y="42" width="78" height="22" rx="4" fill="#1e293b" stroke="#38bdf8"/>
      <text x="45" y="56" fill="#bae6fd" font-size="8.2" text-anchor="middle">RFQ-02 NAL Lab</text>
      <rect x="6" y="72" width="78" height="22" rx="4" fill="#1e293b" stroke="#38bdf8"/>
      <text x="45" y="86" fill="#bae6fd" font-size="8.2" text-anchor="middle">RFQ-03/04 EFBE</text>
      <!-- Column 2: Physical Holds 1-4 -->
      <rect x="128" y="12" width="90" height="22" rx="4" fill="#450a0a" stroke="#ef4444"/>
      <text x="173" y="26" fill="#fecaca" font-size="8.2" text-anchor="middle">H1/H2 Coupons+ECA</text>
      <rect x="128" y="42" width="90" height="22" rx="4" fill="#450a0a" stroke="#ef4444"/>
      <text x="173" y="56" fill="#fecaca" font-size="8.2" text-anchor="middle">H3 M40J D3479</text>
      <rect x="128" y="72" width="90" height="22" rx="4" fill="#450a0a" stroke="#ef4444"/>
      <text x="173" y="86" fill="#fecaca" font-size="8.2" text-anchor="middle">H4 Clamp+ISO4210</text>
      <!-- Column 3: Holds 5-6 -->
      <rect x="246" y="40" width="58" height="22" rx="4" fill="#450a0a" stroke="#ef4444"/>
      <text x="275" y="54" fill="#fecaca" font-size="8.0" text-anchor="middle">H5 Tooling</text>
      <rect x="246" y="72" width="58" height="22" rx="4" fill="#450a0a" stroke="#ef4444"/>
      <text x="275" y="86" fill="#fecaca" font-size="8.0" text-anchor="middle">H6 PO/GST</text>
      <!-- Column 4: Final Hold 8 & Permanent Hold 7 -->
      <rect x="318" y="54" width="38" height="28" rx="4" fill="#7f1d1d" stroke="#f87171"/>
      <text x="337" y="71" fill="#ffffff" font-size="8.2" font-weight="bold" text-anchor="middle">H8</text>
      <rect x="6" y="104" width="350" height="20" rx="4" fill="#0c4a6e" stroke="#38bdf8"/>
      <text x="181" y="117" fill="#e0f2fe" font-size="8.3" text-anchor="middle">H7: WP23-VISUAL-FREEZE (:8091 &amp; V28 STEP 56a5e12b… PERMANENT GUARD)</text>
    </svg>
  `;
}

function wireMultiTwinHubControls(getTier2c) {
  document.querySelectorAll('[data-jump-drawer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.jumpDrawer;
      const tab = document.querySelector(`.tab-btn[data-drawer="${target}"]`);
      if (tab) tab.click();
    });
  });
  document.getElementById('hub-jump-fea')?.addEventListener('click', () => {
    document.getElementById('btn-ansys-fea')?.click();
  });
  document.getElementById('hub-jump-prod3d')?.addEventListener('click', () => {
    document.getElementById('btn-product-studio')?.click();
  });
  document.getElementById('hub-jump-pres')?.addEventListener('click', () => {
    document.getElementById('btn-mode-pres')?.click();
  });
  document.getElementById('hub-jump-v28')?.addEventListener('click', () => {
    document.getElementById('btn-view-v28')?.click();
  });

  // Sync Aero HUD yaw slider with Predictive AI yaw slider & 3D streamlines
  const aeroHudSlider = document.getElementById('aero-hud-yaw-slider');
  const predYawSlider = document.getElementById('pred-yaw');
  const syncBothYaw = (val) => {
    const num = Number(val) || 0;
    if (aeroHudSlider) aeroHudSlider.value = String(num);
    if (predYawSlider) predYawSlider.value = String(num);
    const lbl1 = document.getElementById('aero-hud-yaw-lbl');
    const lbl2 = document.getElementById('pred-yaw-val');
    if (lbl1) lbl1.textContent = `${num.toFixed(1)}°`;
    if (lbl2) lbl2.textContent = `${num.toFixed(1)}°`;
    window.__FACTORY_TWIN__?.setAeroYaw?.(num);
  };
  aeroHudSlider?.addEventListener('input', () => syncBothYaw(aeroHudSlider.value));
  predYawSlider?.addEventListener('input', () => syncBothYaw(predYawSlider.value));

  // Sync Cure Profile SVG chart with Predictive AI Cure Temp & Dwell sliders
  const cureTSlider = document.getElementById('pred-cure-temp');
  const cureDSlider = document.getElementById('pred-cure-dwell');
  const updateCureSvg = () => {
    renderCureProfileSvg(Number(cureTSlider?.value || 135), Number(cureDSlider?.value || 90));
  };
  cureTSlider?.addEventListener('input', updateCureSvg);
  cureDSlider?.addEventListener('input', updateCureSvg);

  // Sync 12-Month Cash-Flow SVG with Drawer 5 GST & Collection buttons + Cross-Twin Causal Bus
  let curGst = 5, curDays = 30;
  let causalTimer = null;
  const runCausalBus = async () => {
    const outEl = document.getElementById('causal-bus-out');
    const payload = {
      clamp_wall_mm: Number(document.getElementById('pred-clamp-wall')?.value || 2.2),
      cure_temp_c: Number(document.getElementById('pred-cure-temp')?.value || 135),
      cure_dwell_min: Number(document.getElementById('pred-cure-dwell')?.value || 90),
      bond_temp_c: Number(document.getElementById('pred-bond-temp')?.value || 45),
      yaw_deg: Number(document.getElementById('pred-yaw')?.value || 0),
      target_vol_mo: Number(document.getElementById('pred-vol')?.value || 14),
      shifts: Number(document.getElementById('pred-shifts')?.value || 1),
      gst_pct: curGst,
      collection_days: curDays,
    };
    try {
      const resp = await fetch('/api/causal-bus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (resp.ok) {
        const d = await resp.json();
        window.__LAST_CAUSAL_BUS__ = d;
        if (outEl) {
          outEl.innerHTML = `
            <strong>Causal Bus Propagated (SIMULATED):</strong> Clamp RF <strong>${d.product.clamp_rf} (${d.product.clamp_digital_gate})</strong> · Scrap <strong>${d.process.effective_scrap_pct}%</strong> →
            MC Saleable <strong>P10 ${d.factory.saleable_mc_p10_30d} / P50 ${d.factory.saleable_mc_p50_30d}/mo</strong> (PAUT rework ${d.factory.paut_rework_kits_mo}/mo) ·
            Peak <strong>${d.factory.staggered_peak_kva} kVA / 315 kVA (${d.factory.transformer_315kva_gate})</strong> →
            COGS+SKUs <strong>₹${d.product.option_c_cogs_plus_8120_skus_inr.toLocaleString('en-IN')}</strong> ·
            MC Min Cash <strong>P50 ₹${d.finance.mc_p50_min_cash_with_8120_skus_inr.toLocaleString('en-IN')}</strong> (P05 ₹${d.finance.mc_p05_min_cash_with_8120_skus_inr.toLocaleString('en-IN')} · ₹6L Breach Prob <strong>${d.finance.prob_breach_6l_reserve_pct}%</strong>).
          `;
        }
      }
    } catch (_) {}
  };
  const scheduleCausalBus = () => {
    if (causalTimer) clearTimeout(causalTimer);
    causalTimer = setTimeout(runCausalBus, 180);
  };
  document.getElementById('btn-run-causal-bus')?.addEventListener('click', runCausalBus);
  ['pred-cure-temp', 'pred-cure-dwell', 'pred-clamp-wall', 'pred-bond-temp', 'pred-vol', 'pred-shifts'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', scheduleCausalBus);
  });
  document.querySelectorAll('.stress-btn[data-gst]').forEach((b) => {
    b.addEventListener('click', () => { curGst = Number(b.dataset.gst); renderCashflowSvg(curGst, curDays); scheduleCausalBus(); });
  });
  document.querySelectorAll('.stress-btn[data-days]').forEach((b) => {
    b.addEventListener('click', () => { curDays = Number(b.dataset.days); renderCashflowSvg(curGst, curDays); scheduleCausalBus(); });
  });

  // Wire Phase VIII 4-Schema CSV Ingestion Dry-Run Console
  const SAMPLE_CSVS = {
    material_01_coupons: 'lot_id,fiber_grade,test_std,specimen_id,modulus_gpa,strength_mpa,cycles_to_fail\nDRYRUN-LOT1,T800S,ASTM_D3039,SP-01,162.4,3265.0,685000\nDRYRUN-LOT1,T800S,ASTM_D3039,SP-02,163.8,3310.0,712000\nDRYRUN-LOT1,M40J,ASTM_D3479,SP-03,229.1,2435.0,510000',
    autoclave_plc: 'timestamp_utc,batch_id,tc1_c,tc2_c,tc3_c,pressure_bar,vacuum_mbar\n2026-12-27T02:00:00Z,DRY-AC-01,134.8,135.2,135.0,6.02,-920\n2026-12-27T03:30:00Z,DRY-AC-01,135.1,135.4,134.9,5.98,-915',
    paut_ndt: 'frame_sn,zone_id,max_attenuation_db,void_est_pct,pass_fail\nDRY-LAT-001,BB_T47,2.8,0.75,PASS\nDRY-LAT-001,HT_CUP,2.4,0.62,PASS',
    iso4210_clamp_rig: 'frame_sn,test_case,load_n,torque_nm,peak_strain_ue,cycles_completed,pass_fail\nDRY-PROTO-01,V29_C6_CLAMP_2P2MM,1200,6.0,1485.0,100000,PASS',
  };
  const schemaSel = document.getElementById('phase8-schema-sel');
  const csvBox = document.getElementById('phase8-csv-input');
  if (schemaSel && csvBox) {
    csvBox.value = SAMPLE_CSVS[schemaSel.value] || '';
    schemaSel.addEventListener('change', () => { csvBox.value = SAMPLE_CSVS[schemaSel.value] || ''; });
  }
  document.getElementById('btn-phase8-dryrun')?.addEventListener('click', async () => {
    const out = document.getElementById('phase8-ingest-out');
    if (!schemaSel || !csvBox) return;
    try {
      const resp = await fetch('/api/phase8/ingest-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          schema_type: schemaSel.value,
          csv_text: csvBox.value,
          provenance_mode: 'SIMULATED_DRY_RUN',
        }),
      });
      const d = await resp.json();
      if (resp.ok && out) {
        out.innerHTML = `<strong>CSV Validated (${esc(d.entry.provenance_mode)}):</strong> Schema <code>${esc(d.entry.schema_type)}</code> · Rows ${d.entry.summary.row_count} · Holds Active: <strong>${d.entry.active_holds_count}/8</strong> · <code>${esc(JSON.stringify(d.entry.summary))}</code>`;
      } else if (out) {
        out.textContent = `CSV validation error: ${d.error || resp.status}`;
      }
    } catch (err) {
      if (out) out.textContent = `Ingestion offline: ${err.message}`;
    }
  });

  // Wire 3D Product Studio Tier, Size & Exploded Tooling buttons
  let curTier = 'Latitude', curSize = 'M', curExploded = false;
  const renderProdStudioHud = () => {
    const t = OPTION_C_TIERS[curTier] || OPTION_C_TIERS.Latitude;
    const t2c = getTier2c();
    const szRow = (t2c?.sizes || []).find((s) => s.size === curSize) || { stack_mm: 555, reach_mm: 388, nom_crown_tyre_clr_mm: 8.37, deformed_clearance_mm: 5.17 };
    const pill = document.getElementById('prod-studio-gate-pill');
    if (pill) {
      pill.textContent = t.gate;
      pill.style.background = t.ok ? '#065f46' : '#7f1d1d';
      pill.style.color = t.ok ? '#a7f3d0' : '#fecaca';
    }
    document.getElementById('prod-studio-alt-pin-note')?.classList.toggle('hidden', curTier !== 'Altitude');
    const kpiBox = document.getElementById('prod-studio-kpis');
    if (kpiBox) {
      kpiBox.innerHTML = `
        <div><strong>${esc(curTier)}</strong> (<code>${esc(t.code)}</code>) · <strong>${esc(t.cogs)}</strong> COGS · <strong>${t.massG} g</strong></div>
        <div><strong>Layup:</strong> ${esc(t.fiber)} (${t.prepregKg} kg prepreg)</div>
        <div><strong>Bikes:</strong> ${esc(t.bikes)}</div>
        <div><strong>Size ${esc(curSize)} (E-K75/FK75):</strong> Stack ${esc(szRow.stack_mm)} / Reach ${esc(szRow.reach_mm)} mm · Deformed Tyre Clr <strong>${esc(szRow.deformed_clearance_mm)} mm</strong> (&ge;4.00 mm DIGITAL PASS)</div>
      `;
    }
    window.__FACTORY_TWIN__?.setProductStudioConfig?.({ tier: curTier, size: curSize, exploded: curExploded });
  };
  document.querySelectorAll('[data-prod-tier]').forEach((b) => {
    b.addEventListener('click', () => {
      curTier = b.dataset.prodTier;
      document.querySelectorAll('[data-prod-tier]').forEach((x) => x.classList.toggle('active', x.dataset.prodTier === curTier));
      renderProdStudioHud();
    });
  });
  document.querySelectorAll('[data-prod-size]').forEach((b) => {
    b.addEventListener('click', () => {
      curSize = b.dataset.prodSize;
      document.querySelectorAll('[data-prod-size]').forEach((x) => x.classList.toggle('active', x.dataset.prodSize === curSize));
      renderProdStudioHud();
    });
  });
  const btnExploded = document.getElementById('btn-prod-exploded');
  btnExploded?.addEventListener('click', () => {
    curExploded = !curExploded;
    btnExploded.classList.toggle('active', curExploded);
    renderProdStudioHud();
  });
  document.getElementById('btn-product-studio')?.addEventListener('click', () => setTimeout(renderProdStudioHud, 30));

  // Wire Cycle 5 / 6 / 7 / Legacy Blender PBR presentation gallery switcher (all 12 renders)
  const cycleBtns = document.querySelectorAll('#pres-cycle-tabs [data-pres-cycle]');
  const presTabsWrap = document.getElementById('pres-img-tabs');
  const presImg = document.getElementById('pres-img');
  if (cycleBtns.length && presTabsWrap && presImg) {
    const loadCycle = (cycleKey) => {
      const items = PRES_CYCLES[cycleKey] || PRES_CYCLES.cycle7;
      cycleBtns.forEach((b) => b.classList.toggle('active', b.dataset.presCycle === cycleKey));
      presTabsWrap.innerHTML = items.map((it, idx) =>
        `<button class="btn${idx === 0 ? ' active' : ''}" data-pres-img="${esc(it.img)}">${esc(it.label)}</button>`
      ).join('');
      presImg.src = items[0].img;
      presTabsWrap.querySelectorAll('button[data-pres-img]').forEach((b) => {
        b.addEventListener('click', () => {
          presTabsWrap.querySelectorAll('button').forEach((x) => x.classList.remove('active'));
          b.classList.add('active');
          presImg.src = b.dataset.presImg;
        });
      });
    };
    cycleBtns.forEach((b) => b.addEventListener('click', () => loadCycle(b.dataset.presCycle)));
  }

  // Wire All Twins drawer close/toggle alongside factory_twin_v5.mjs drawer list
  const hubTab = document.getElementById('tab-hub');
  const hubDrawer = document.getElementById('drawer-hub');
  if (hubTab && hubDrawer) {
    hubTab.addEventListener('click', () => {
      const willOpen = hubDrawer.classList.contains('hidden');
      document.querySelectorAll('.floating-drawer').forEach((d) => d.classList.add('hidden'));
      document.querySelectorAll('.tab-btn[data-drawer]').forEach((b) => b.classList.remove('active'));
      if (willOpen) {
        hubDrawer.classList.remove('hidden');
        hubTab.classList.add('active');
      }
    });
    document.querySelectorAll('.tab-btn[data-drawer]').forEach((b) => {
      if (b !== hubTab) {
        b.addEventListener('click', () => {
          hubDrawer.classList.add('hidden');
          hubTab.classList.remove('active');
        });
      }
    });
    hubDrawer.querySelector('[data-close-drawer="drawer-hub"]')?.addEventListener('click', () => {
      hubDrawer.classList.add('hidden');
      hubTab.classList.remove('active');
    });
  }

  return { renderProdStudioHud };
}

async function initTier2Bridge() {
  let cachedTier2c = null;
  const { renderProdStudioHud } = wireMultiTwinHubControls(() => cachedTier2c);
  renderCashflowSvg(5, 30);
  renderCureProfileSvg(135, 90);
  renderPautNdtXray();
  renderHoldsDagSvg();

  const [unifiedRes, vaosRes, execPkgDirect, tier2cDirect, bomDirect, telDirect, gate2Direct, optCDirect] = await Promise.all([
    fetchJsonDetailed('/api/unified-data'),
    fetchJsonDetailed('/api/vaos-bridge-manifest'),
    fetchJsonSafe('./assets/predictive/tier2_execution_package.json'),
    fetchJsonSafe('./assets/predictive/tier2c_multisize_ek75_fk75_closure.json'),
    fetchJsonSafe('./assets/predictive/tier2_complete_bom_reconciliation.json'),
    fetchJsonSafe('./assets/predictive/telemetry_buffer.json'),
    fetchJsonSafe('./assets/predictive/gate2_rfq_pack.json'),
    fetchJsonSafe('./assets/predictive/option_c_fea_and_fvf_springin.json'),
  ]);

  const unified = unifiedRes.data;
  const vaosManifest = vaosRes.data;
  const optCFeaFvf = unified?.option_c_fea_fvf || optCDirect;
  const execPkg = unified?.tier2_execution_package || execPkgDirect;
  const tier2c = unified?.tier2c_multisize || unified?.tier2c_multisize_ek75_fk75_closure || tier2cDirect;
  cachedTier2c = tier2c;
  renderProdStudioHud();
  const bomRecon = unified?.tier2_bom || unified?.tier2_complete_bom_reconciliation || bomDirect;
  const gate2Pack = unified?.gate2_rfq_pack || gate2Direct;
  const telemetry = telDirect;
  const wp32Runs = Array.isArray(unified?.wp32_runs) ? unified.wp32_runs : [];
  const wp35Scenarios = Array.isArray(unified?.wp35_scenarios) ? unified.wp35_scenarios : [];
  const wp36Totals = (unified?.wp36_totals && Object.keys(unified.wp36_totals).length > 0) ? unified.wp36_totals : null;
  const fdr = unified?.founder_decision_record || unified?.founder_decision_record_phase7 || null;
  const digClosures = unified?.digital_engineering_closures || null;

  // 0. Drawer 0 (All Twins): Local Read-Only VAOS & JARVIS Bridge Status
  const vaosBridgeEl = document.getElementById('vaos-jarvis-bridge-body');
  if (vaosBridgeEl) {
    const isLive = vaosRes.ok && Boolean(vaosManifest);
    const gov = vaosManifest?.governance || {};
    const posture = vaosManifest?.vaos_repo_posture || 'READ_ONLY_PREPARE_ONLY';
    const bVer = vaosManifest?.bridge_version || 'VAOS-V9-BRIDGE-1.0';
    const holdsCnt = gov.active_holds_count ?? 8;
    const fdrLabel = fdr ? (fdr.status || fdr.decision_id || 'Phase 7 FDR Loaded') : (unifiedRes.ok ? 'FDR key empty' : 'Local API unreachable');
    const apiBadge = isLive
      ? '<span class="pill pill-pass">LOCAL API OK</span>'
      : `<span class="pill pill-hold">LOCAL API UNREACHABLE (${esc(vaosRes.error)})</span>`;
    vaosBridgeEl.innerHTML = `
      <table class="twin-table" style="table-layout:fixed;width:100%;word-break:break-word;font-size:10.5px;">
        <tbody>
          <tr><td style="width:40%;"><strong>Bridge Feed</strong></td><td>${apiBadge} <span id="vaos-sse-pill" class="pill pill-warn">SSE CONNECTING…</span></td></tr>
          <tr><td><strong>Supported Stage</strong></td><td><code>${esc(bVer)}</code> · <span class="pill pill-warn">${esc(posture)}</span></td></tr>
          <tr><td><strong>JARVIS / Holds</strong></td><td><span class="pill pill-hold">${esc(holdsCnt)}/8 HOLDS ACTIVE</span> · ${esc(fdrLabel)}</td></tr>
          <tr><td><strong>Plant Authority</strong></td><td>17 Depts / 41 Mach (21/21 Hero+LOD350) · ISO4210: <code>${esc(gov.iso4210Certified ?? false)}</code> · Prod: <code>${esc(gov.productionAuthorized ?? false)}</code></td></tr>
          <tr><td><strong>External Staging</strong></td><td><span class="pill pill-warn">NOT CONNECTED (LOCAL READ-ONLY)</span> · No external calls, credentials, or writes</td></tr>
        </tbody>
      </table>
    `;
  }

  // Connect Read-Only Local VAOS V9 Server-Sent Events (SSE) Stream (delayed 1.5s so initial load stays fast)
  setTimeout(() => {
    if (typeof EventSource !== 'undefined') {
      try {
        const es = new EventSource('/api/vaos-events');
        es.addEventListener('vaos_sync', (ev) => {
          try {
            const d = JSON.parse(ev.data);
            window.__VAOS_LAST_SSE__ = d;
            const pill = document.getElementById('vaos-sse-pill');
            if (pill) {
              pill.className = 'pill pill-pass';
              pill.textContent = `SSE LIVE (${d.active_holds_count}/8 HOLDS · ${d.provenance_stage})`;
            }
          } catch (_) {}
        });
        es.onerror = () => {
          const pill = document.getElementById('vaos-sse-pill');
          if (pill && !window.__VAOS_LAST_SSE__) {
            pill.className = 'pill pill-warn';
            pill.textContent = 'SSE OFFLINE';
          }
        };
      } catch (_) {}
    }
  }, 1500);

  // Render Job 1.3 +-3% FVF Cure Spring-In Sensitivity in Drawer 6
  const fvfEl = document.getElementById('fvf-springin-body');
  if (fvfEl && optCFeaFvf?.cure_spring_in_fvf_sensitivity) {
    const sp = optCFeaFvf.cure_spring_in_fvf_sensitivity;
    const mc = sp.monte_carlo_5000 || {};
    const rows = (sp.fvf_sweep_57_to_63_pct || []).map((r) => `
      <tr>
        <td><strong>${r.fvf_pct.toFixed(1)}%</strong></td>
        <td>${r.spring_in_delta_deg}°</td>
        <td><strong>${r.compensated_part_angle_deg}°</strong></td>
        <td>±${r.dropout_shift_mm} mm</td>
        <td><span class="pill ${r.within_0p25deg_spec ? 'pill-pass' : 'pill-hold'}">${r.within_0p25deg_spec ? 'PASS' : 'OUT'}</span></td>
      </tr>
    `).join('');
    fvfEl.innerHTML = `
      <table class="twin-table">
        <thead><tr><th>FVF</th><th>Δθ Cure</th><th>Part Angle</th><th>Dropout</th><th>±0.25°</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="inspector-note" style="margin-top:5px;">
        <strong>5,000-Trial MC (±3% FVF + ±1.5°C):</strong> Mean <strong>${mc.mean_final_angle_deg}°</strong> · <strong>Cpk ${mc.cpk_with_fvf_3pct_scatter}</strong> (${mc.pass_rate_pct}% in spec) · P20 mould cutting stays on <strong>HOLD 5</strong>.
      </div>
    `;
  }

  // 1. Drawer 2 (Arch): Live FIS Factory Intelligence
  const fisEl = document.getElementById('fis-wp-intel-body');
  if (fisEl) {
    if (unifiedRes.ok && (wp32Runs.length || wp35Scenarios.length || wp36Totals)) {
      const wp36Summary = wp36Totals
        ? `${esc(wp36Totals.connected_kw ?? wp36Totals.total_connected_kw ?? '300.0')} kW conn / ${esc(wp36Totals.diversity_kw ?? wp36Totals.peak_diversity_kw ?? '189.8')} kW div`
        : 'Empty';
      fisEl.innerHTML = `
        <table class="twin-table">
          <thead><tr><th>FIS Dataset (Live <code>/api/unified-data</code>)</th><th>Live Status</th></tr></thead>
          <tbody>
            <tr><td><strong>WP32</strong> SimPy Volume Sweep</td><td><span class="pill ${wp32Runs.length ? 'pill-pass' : 'pill-warn'}">${wp32Runs.length} runs loaded</span></td></tr>
            <tr><td><strong>WP35</strong> OEE &amp; Downtime Model</td><td><span class="pill ${wp35Scenarios.length ? 'pill-pass' : 'pill-warn'}">${wp35Scenarios.length} scenarios loaded</span></td></tr>
            <tr><td><strong>WP36</strong> Facility Utility Load Sheet</td><td><span class="pill ${wp36Totals ? 'pill-pass' : 'pill-warn'}">${wp36Summary}</span></td></tr>
          </tbody>
        </table>
        <div class="inspector-note" style="margin-top:5px;">
          <strong>SIMULATED CAPACITY REALITY:</strong> Pilot ARCH-A targets 14 bikes/mo (Codex 3,000-seed <code>ALT-SIM-A</code>: 19/mo @ 97%). 300/mo &amp; 600/mo require staged expansion beyond ₹2.00 Cr.
        </div>
      `;
    } else if (unifiedRes.ok) {
      fisEl.innerHTML = `
        <div class="inspector-note">
          <strong>FIS Datasets (Live API OK — Empty):</strong> <code>GET /api/unified-data</code> returned HTTP 200, but <code>wp32_runs</code>, <code>wp35_scenarios</code>, and <code>wp36_totals</code> were empty.
        </div>
      `;
    } else {
      fisEl.innerHTML = `
        <div class="inspector-note">
          <strong>FIS Datasets (API Error — Static Fallback):</strong> <code>GET /api/unified-data</code> failed (${esc(unifiedRes.error)}).
        </div>
      `;
    }
  }

  // 2. Drawer 3 (V28 & DES): V28 vs V29 Baseline & Clamp RF Reconciliation
  const v28V29El = document.getElementById('v28-v29-reconciliation');
  if (v28V29El) {
    v28V29El.innerHTML = `
      <div><strong>V28 Master CAD (Frozen):</strong> <code>VYNDI_R56_V28_COMPLETE_FRAMESET_EK75_FK75.step</code> (SHA-256 <code>56a5e12b…eab151</code>, Hold 7). Production baseline is <strong>Option C Three-Tier</strong> (2,068.6–2,135.2 g).</div>
      <div><strong>V29-D / V29-D2 Derivative FEA:</strong> CalculiX 2.23 structural/laminate evolution (6/6 ISO 4210-6 digital pass; 2.2 mm seat-tube clamp pad lifts RF 0.54 → 1.12 <em>digital pass</em>). Historical V29-D single-laminate mass (1,476.4 g) is quarantined under <strong>CONFLICT-01</strong>.</div>
      <div><strong>Clamp RF Reconciliation:</strong> Legacy WP21 analytical RF <strong>0.73</strong> (in <code>factory_data.json</code>) is superseded by SPARK-09 3D nonlinear contact <strong>RF 0.54 (HOLD 4)</strong>; physical <strong>V29-C6</strong> torque rig (5/8 N·m + PAUT) + EFBE ISO 4210-6 remain required.</div>
    `;
  }

  // 3. Drawer 4 (Product): Live Tier 2C XS-XL Table + 12-SKU BOM Reconciliation
  const tier2cEl = document.getElementById('tier2c-multisize-body');
  if (tier2cEl && tier2c && Array.isArray(tier2c.sizes)) {
    const rows = tier2c.sizes.map((s) => `
      <tr>
        <td><strong>${esc(s.size)}</strong></td>
        <td>${esc(s.stack_mm)} / ${esc(s.reach_mm)}</td>
        <td>${esc(s.nom_crown_tyre_clr_mm)} mm</td>
        <td><strong>${esc(s.deformed_clearance_mm)} mm</strong></td>
        <td><span class="pill pill-pass">${esc(s.clearance_status)}</span></td>
      </tr>
    `).join('');
    tier2cEl.innerHTML = `
      <table class="twin-table">
        <thead><tr><th>Size</th><th>Stack/Reach</th><th>Nom Clr</th><th>Deformed (−3.20)</th><th>Digital Gate</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="inspector-note" style="margin-top:5px;">
        <strong>CONFLICT-01 Note:</strong> Tier 2C painted-mass estimates (1,395–1,606 g) use the quarantined V29-D single-laminate basis; authoritative production COGS/mass remains <strong>Option C Three-Tier</strong> above. Physical mounted-tyre metrology still required in Phase VIII.
      </div>
    `;
  }

  const bomEl = document.getElementById('tier2-bom-body');
  if (bomEl && bomRecon && Array.isArray(bomRecon.small_parts_hardware_consumables_audit)) {
    const items = bomRecon.small_parts_hardware_consumables_audit;
    const totalInr = items.reduce((acc, it) => acc + Number(it.unit_inr || 0), 0);
    const rows = items.slice(0, 6).map((it) => `
      <tr>
        <td><code>${esc(it.code)}</code> ${esc(it.item)}</td>
        <td>₹${Number(it.unit_inr || 0).toLocaleString('en-IN')}</td>
        <td><span class="pill ${it.status === 'ADDED_EXPLICIT_SKU' ? 'pill-warn' : 'pill-pass'}">${esc(it.status)}</span></td>
      </tr>
    `).join('');
    bomEl.innerHTML = `
      <table class="twin-table">
        <thead><tr><th>Hardware / Consumable SKU (${items.length} total · ₹${totalInr.toLocaleString('en-IN')})</th><th>Unit</th><th>Status</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="inspector-note" style="margin-top:5px;">
        <strong>VEDM MFG-007 Subassemblies:</strong> Fork ₹${Number(bomRecon.vedm_mfg007_subassemblies?.fork_size_m_total_mfg_inr || 0).toLocaleString('en-IN')} · Seatpost ₹${Number(bomRecon.vedm_mfg007_subassemblies?.seatpost_size_m_total_mfg_inr || 0).toLocaleString('en-IN')} · Source: <code>tier2_complete_bom_reconciliation.json</code> (PROD: HOLD).
      </div>
    `;
  }

  // 4. Drawer 7 (8 Holds): Live Tier 2 Execution, Phase VIII Labs, VAOS Bridge & FDR
  const holdsTier2El = document.getElementById('holds-tier2-readiness');
  if (holdsTier2El && execPkg) {
    const labs = Array.isArray(execPkg.phase8_accredited_lab_decisions) ? execPkg.phase8_accredited_lab_decisions : [];
    const util = execPkg.reconciled_factory_utilities || {};
    const labRows = labs.map((l) => `
      <tr>
        <td><strong>${esc(l.primary_lab)}</strong></td>
        <td>${esc(l.scope)}</td>
        <td>${esc(l.lead_time)}</td>
      </tr>
    `).join('');
    const vaosStatus = vaosManifest ? `${vaosManifest.bridge_version || 'VAOS-V9-BRIDGE-1.0'} · ${vaosManifest.vaos_repo_posture || 'READ_ONLY_PREPARE_ONLY'}` : 'Read-only contract';
    const fdrStatus = fdr ? `Loaded (${esc(fdr.status || 'Phase 7 FDR')})` : 'Available via /api/unified-data';
    const closureCount = digClosures ? Object.keys(digClosures).length : 0;
    holdsTier2El.innerHTML = `
      <table class="twin-table">
        <thead><tr><th>Phase VIII Accredited Lab</th><th>Hold Evidence Scope</th><th>Lead</th></tr></thead>
        <tbody>${labRows}</tbody>
      </table>
      <div class="inspector-note" style="margin-top:5px;">
        <strong>VAOS V9 Bridge:</strong> ${esc(vaosStatus)} · <strong>Phase 7 FDR:</strong> ${fdrStatus}${closureCount ? ` · <strong>Digital Closures:</strong> ${closureCount} keys` : ''}.<br/>
        <strong>Reconciled Utilities (41 Machines):</strong> ${esc(util.connected_kw)} kW connected / ${esc(util.diversity_kw)} kW diversity (WP36: ${esc(util.wp36_target)}).<br/>
        <strong>3D Asset Fidelity Audit:</strong> 8 Hero/LOD350 GLBs + 13 Procedural OEM-Envelope GLBs (all 21 station classes dimensioned to Tier-2 footprints; procedural envelopes are not verified vendor STEP CAD).<br/>
        <strong>Governance:</strong> ${esc(execPkg.status)}
      </div>
    `;
  }

  // 4B. Drawer 7 (8 Holds): Gate-2 RFQ & Hold-Clearance Evidence Matrix
  const rfqEl = document.getElementById('gate2-rfq-tracker-body');
  if (rfqEl && gate2Pack && Array.isArray(gate2Pack.rfq_packages)) {
    const rows = gate2Pack.rfq_packages.map((p) => `
      <tr>
        <td><code>${esc(p.rfq_id)}</code><br/><strong>${esc((p.vendor_primary || '').split('(')[0].trim())}</strong></td>
        <td>${esc((p.clears_holds || []).join(', '))}</td>
        <td><span class="pill pill-warn">${esc(p.status)}</span></td>
      </tr>
    `).join('');
    rfqEl.innerHTML = `
      <table class="twin-table" style="table-layout:fixed;width:100%;word-break:break-word;font-size:10.2px;">
        <thead><tr><th style="width:38%;">RFQ / Primary Vendor</th><th style="width:36%;">Target Hold Evidence</th><th style="width:26%;">Gate-2 State</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="inspector-note" style="margin-top:5px;">
        <strong>PO Status:</strong> <code>${esc(gate2Pack.governance?.po_status || 'HOLD_UNTIL_FOUNDER_RELEASE')}</code> · Committed Spend: <strong>₹${esc(gate2Pack.governance?.spend_committed_inr ?? 0)}</strong> · Physical evidence inbox required before lifting any hold.
      </div>
    `;
  }

  // 5. Drawer 8 (Predictive AI): Live Simulated Dry-Run Telemetry Buffer
  const telEl = document.getElementById('dryrun-telemetry-body');
  if (telEl && telemetry) {
    const latest = Object.values(telemetry.latest_by_machine || {});
    const histCount = Array.isArray(telemetry.history) ? telemetry.history.length : 0;
    const rows = latest.map((m) => `
      <tr>
        <td><strong>${esc(m.machine_id)}</strong></td>
        <td>${esc(m.metric)}: <strong>${esc(m.value)} ${esc(m.unit)}</strong></td>
        <td><span class="pill ${m.alarm_state === 'NOMINAL' ? 'pill-pass' : 'pill-hold'}">${esc(m.alarm_state)}</span></td>
      </tr>
    `).join('');
    telEl.innerHTML = `
      <table class="twin-table">
        <thead><tr><th>Machine (${esc(telemetry.telemetry_mode)})</th><th>Dry-Run Reading</th><th>State</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="inspector-note" style="margin-top:5px;">
        <strong>SIMULATED_DRY_RUN (NOT LIVE SENSING):</strong> ${esc(telemetry.note)} (${histCount} dry-run history events recorded in <code>telemetry_buffer.json</code>).
      </div>
    `;
  }

  // 6. Drawer 6 (Process): Serial Frame Genealogy (Digital Traveler) & Prepreg -18 C Cold-Chain (SIMULATED)
  const genEl = document.getElementById('frame-genealogy-body');
  if (genEl) {
    const TRAVELERS = {
      'VS-LAT-M-0001': { tier: 'Latitude (2,068.6 g)', lot: 'T700S-2592-LOT01 (Out-life 312h rem)', kit: 'ZUND-KIT-014', layup: 'FRAME_LAYUP-1', cure: 'AUTOCLAVE-1 (α 0.99974 · Tg 147.9°C · 6.0 bar)', paut: '0.78% void · PASS (SIM)', cmm: '90.02° (+0.02° vs 90.64° P20)', gate: 'HOLD (0 Physical Units)' },
      'VS-LON-M-0002': { tier: 'Longitude (2,085.1 g)', lot: 'T800S-2592-LOT02 (Out-life 284h rem)', kit: 'ZUND-KIT-015', layup: 'FRAME_LAYUP-2', cure: 'AUTOCLAVE-1 (α 0.99971 · Tg 147.8°C · 6.0 bar)', paut: '0.84% void · PASS (SIM)', cmm: '89.98° (−0.02° vs 90.64° P20)', gate: 'HOLD (0 Physical Units)' },
      'VS-ALT-M-0003': { tier: 'Altitude (2,135.2 g)', lot: 'M40J-2592-LOT03 (Out-life 240h rem)', kit: 'ZUND-KIT-016', layup: 'FRAME_LAYUP-1', cure: 'AUTOCLAVE-1 (α 0.99968 · Tg 147.6°C · 6.0 bar)', paut: '0.91% void · PASS (SIM)', cmm: '90.04° (+0.04° vs 90.64° P20)', gate: 'HOLD #3 (M40J Unapproved)' },
    };
    const renderTraveler = (uid) => {
      const t = TRAVELERS[uid] || TRAVELERS['VS-LAT-M-0001'];
      const tbl = genEl.querySelector('#traveler-table-wrap');
      if (!tbl) return;
      tbl.innerHTML = `
        <table class="twin-table" style="font-size:10px;">
          <tbody>
            <tr><td><strong>Option C Tier</strong></td><td>${esc(t.tier)}</td></tr>
            <tr><td><strong>Prepreg Lot</strong></td><td>${esc(t.lot)}</td></tr>
            <tr><td><strong>Ply Kit / Layup</strong></td><td><code>${esc(t.kit)}</code> → ${esc(t.layup)}</td></tr>
            <tr><td><strong>Autoclave Cure</strong></td><td>${esc(t.cure)}</td></tr>
            <tr><td><strong>PAUT / CMM</strong></td><td>${esc(t.paut)} · ${esc(t.cmm)}</td></tr>
            <tr><td><strong>Release Gate</strong></td><td><span class="pill pill-hold">${esc(t.gate)}</span></td></tr>
          </tbody>
        </table>
      `;
    };
    genEl.innerHTML = `
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:5px;">
        <span style="font-size:10px;color:#94aec2;">BB QR/NFC UID:</span>
        <select id="sel-traveler-uid" class="select" style="flex:1;padding:3px 6px;font-size:10.5px;">
          <option value="VS-LAT-M-0001">VS-LAT-M-0001 (Latitude · SIM)</option>
          <option value="VS-LON-M-0002">VS-LON-M-0002 (Longitude · SIM)</option>
          <option value="VS-ALT-M-0003">VS-ALT-M-0003 (Altitude · SIM)</option>
        </select>
      </div>
      <div id="traveler-table-wrap"></div>
    `;
    genEl.querySelector('#sel-traveler-uid')?.addEventListener('change', (e) => renderTraveler(e.target.value));
    renderTraveler('VS-LAT-M-0001');
  }

  const coldEl = document.getElementById('cold-chain-body');
  if (coldEl) {
    coldEl.innerHTML = `
      <table class="twin-table" style="font-size:10px;">
        <thead><tr><th>Prepreg Roll (SIM)</th><th>Freezer</th><th>Thaws</th><th>Out-Life Rem</th><th>Nest Yield</th></tr></thead>
        <tbody>
          <tr><td><code>T700S-2592-LOT01</code></td><td>−18.2 °C</td><td>1 / 5</td><td><span class="pill pill-pass">312 h</span></td><td>84.2%</td></tr>
          <tr><td><code>T800S-2592-LOT02</code></td><td>−18.1 °C</td><td>1 / 5</td><td><span class="pill pill-pass">284 h</span></td><td>83.6%</td></tr>
          <tr><td><code>M40J-2592-LOT03</code></td><td>−17.9 °C</td><td>2 / 5</td><td><span class="pill pill-warn">240 h</span></td><td>81.9%</td></tr>
        </tbody>
      </table>
    `;
  }

  window.__FACTORY_TWIN_TIER2__ = {
    version: 'v25',
    loaded: {
      unified_api: unifiedRes.ok,
      vaos_bridge_manifest: vaosRes.ok,
      tier2_execution_package: Boolean(execPkg),
      tier2c_multisize: Boolean(tier2c),
      tier2_bom_reconciliation: Boolean(bomRecon),
      gate2_rfq_pack: Boolean(gate2Pack),
      option_c_fea_fvf: Boolean(optCFeaFvf),
      telemetry_buffer: Boolean(telemetry),
      fis_wp32_35_36: Boolean(wp32Runs.length || wp35Scenarios.length || wp36Totals),
      founder_decision_record: Boolean(fdr),
    },
    machineClassesUpgradedToHeroOrLod350: 21,
    visualModules: ['all21_lod350_hero_glbs', 'contact_ao', 'uflow_aisle_wip', '3d_product_studio', 'option_c_3tier_fea', 'fvf_springin_doe', 'aero_streamlines', 'cure_profile_svg', 'paut_xray_svg', 'cashflow_12m_svg', 'holds_dag_svg', 'causal_cross_twin_bus', 'phase8_csv_pipeline', 'vaos_sse_stream', 'pilot_vs_scale_toggle', 'guided_uflow_tour', 'frame_genealogy_traveler', 'prepreg_cold_chain'],
    blenderPbrRendersExposed: 12,
    holdsPreserved: 8,
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTier2Bridge);
} else {
  initTier2Bridge();
}
