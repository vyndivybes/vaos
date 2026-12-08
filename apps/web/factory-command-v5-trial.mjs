import {startSceneParallax} from './scene-parallax.mjs';

startSceneParallax(document.getElementById('command-stage'));

const panel = document.getElementById('command-dispatch-trial');
const scenario = document.getElementById('command-trial-scenario');
const body = document.getElementById('command-trial-rows');
const status = document.getElementById('command-trial-status');
let trial;
let loading = false;

function render() {
  const rows = trial.rows.filter(row => row.scenario === scenario.value);
  const lines = [];
  for (const wait of [60, 90, 120]) {
    const seeds = rows.filter(row => row.waitMin === wait);
    const good = seeds.map(row => row.good);
    const hits = good.filter(n => n >= trial.target).length;
    const meanHours = seeds.every(row => Number.isFinite(row.meanLeadMin))
      ? (seeds.reduce((total,row) => total + row.meanLeadMin, 0) / seeds.length / 60).toFixed(1) : '—';
    const line = document.createElement('tr');
    for (const value of [wait + ' min', hits + ' / ' + seeds.length, Math.min(...good) + '–' + Math.max(...good), meanHours]) {
      line.insertCell().textContent = value;
    }
    lines.push(line);
  }
  body.replaceChildren(...lines);
  status.textContent = 'Simulated lead runs from first component admission to accepted bicycle dispatch. The separate scheduler baseline uses 316 starts.';
}

async function load() {
  if (!panel.open || loading || trial) return;
  loading = true;
  status.textContent = 'Loading recorded simulations…';
  try {
    const response = await fetch('/factory-dispatch-trial.json');
    if (!response.ok) throw Error();
    const data = await response.json();
    if (data.status !== 'SIMULATED' || data.target !== 300 || data.rows?.length !== 30) throw Error();
    trial = data;
    render();
  } catch {
    trial = undefined;
    status.textContent = 'Trial evidence unavailable. Reopen this comparison to retry.';
  } finally {
    loading = false;
  }
}
panel.addEventListener('toggle', load);
scenario.addEventListener('change', () => { if (trial) render(); });
