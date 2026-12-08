/** Order 08D P4: industrial BI panel for factory-command-v5.
 * Renders planned vs simulated vs actual lanes from the generated
 * BI_DATA module. Actual/finance lanes fail closed (explicit
 * UNAVAILABLE) — no values are invented in the browser either. */
import { BI_DATA } from './factory-command-v5-bi-data.mjs';

const host = document.getElementById('bi-panel');
if (host) {
  const el = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; return n; };
  const card = (title, lines) => {
    const s = document.createElement('section');
    s.append(el('h3', title));
    for (const line of lines) s.append(el('p', line));
    host.append(s);
    return s;
  };
  host.append(el('h2', 'Production Intelligence — planned / simulated / actual (SCENARIO)'));
  const P = BI_DATA.planned, S = BI_DATA.simulated, L = BI_DATA.losses;
  card('Planned', [
    `Gross baseline ${P.grossBaseline} / ceiling ${P.grossCeiling} / accepted target ${P.acceptedTarget} per month`,
    `Preferred case: availability ${P.preferredCase.effectiveAvailability}, ${P.preferredCase.shiftHours}h shift, moulds ${P.preferredCase.frameMoulds}F/${P.preferredCase.forkMoulds}K`,
    `Contingency: 9h shift at ${P.contingency.grossStarts} gross`,
  ]);
  card('Simulated (corrected DES, seeded)', [
    `Baseline 316 gross: median saleable ${S.baseline316.p50} (P>=300: ${S.baseline316.probAtLeast300})`,
    `Preferred AVAIL85: median ${S.preferredAvail85.p50} (P>=300: ${S.preferredAvail85.probAtLeast300}, n=${S.preferredAvail85.runs})`,
    `Preferred + controlled release (standalone month): median ${S.preferredControlledRelease.p50}`,
    `Downtime stress: median ${S.downtimeStress.p50} · 9h contingency: median ${S.shift9Contingency.p50}`,
    `Rolling month-2 dispatch completions: ${S.rollingMonth2DispatchCompletions} (steady state)`,
  ]);
  card('Losses at baseline (median decomposition)', [
    `Horizon-unfinished WIP: ${L.unfinishedBikeEquiv} bike-equivalents`,
    `Dispatch scrap: ${L.scrappedBikes} · component scrap equiv: ${L.componentScrapBikeEquiv} · rework cycles: ${L.reworkCycles}`,
    `Bottleneck: ${BI_DATA.bottleneck.stage} utilisation ${BI_DATA.bottleneck.utilisation.toFixed(3)}`,
  ]);
  card('OEE proxy (scenario, not measured)', [
    `Preferred: ${BI_DATA.oeeProxy.preferred} · Baseline: ${BI_DATA.oeeProxy.baseline}`,
    BI_DATA.oeeProxy.formula,
  ]);
  card('Labour & transport', [
    `Operators in scenario params: ${BI_DATA.labour.operatorsInScenarioParams}`,
    `Transport: ${BI_DATA.transport.legs} legs, ${BI_DATA.transport.minPerUnit} min/unit, ${BI_DATA.transport.requiredTransporters} transporter(s) required at 330/month scenario rate`,
  ]);
  card('Actual', [`${BI_DATA.actual.status} — ${BI_DATA.actual.note}`]);
  card('Finance (CAPEX / OPEX / cash flow / 36-month plan)', [`${BI_DATA.finance.status} — ${BI_DATA.finance.note}`]);
  host.dataset.biStatus = 'RENDERED';
}
