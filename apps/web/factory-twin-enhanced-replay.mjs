const stages = [
  ['COLD_STORAGE', 'Cold storage'], ['PLY_CUTTING', 'Ply cutting'],
  ['KITTING', 'Kitting'], ['FRAME_LAYUP', 'Frame layup'],
  ['FORK_LAYUP', 'Fork layup'], ['FRAME_MOULDING', 'Frame moulding'],
  ['FORK_MOULDING', 'Fork moulding'], ['DEMOULDING', 'Demoulding'],
  ['AUTOCLAVE', 'Autoclave'], ['MACHINING', 'CNC trimming'],
  ['INSPECTION', 'Inspection'], ['SURFACE_PREP', 'Surface prep'],
  ['PAINTING', 'Painting'], ['DRYING', 'Drying'],
  ['ASSEMBLY', 'Assembly'], ['DISPATCH', 'Dispatch']
];
const states = ['Running', 'Running', 'Paused', 'Cycle complete', 'Failed',
  'Repaired', 'Maintenance', 'Maintenance complete'];

function lastEvent(events, minute) {
  let low = 0;
  let high = events.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (events[middle][0] <= minute) low = middle + 1;
    else high = middle;
  }
  return events[low - 1];
}

function clock(minute) {
  const elapsed = Math.floor(minute);
  const time = elapsed % 1440;
  return 'Day ' + (Math.floor(elapsed / 1440) + 1) + ' · ' +
    String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0');
}

export function setupEnhancedReplay(root, onEquipmentState) {
  const find = name => root.querySelector('[data-replay-' + name + ']');
  const controls = find('scenario');
  const time = find('time');
  const plan = find('plan');
  const status = find('status');
  const inspector = find('inspector');
  const note = find('note');
  const step = find('step');
  let request = null;
  let replay = null;
  let selected = null;
  let buttons = [];
  let minute = 0;

  function update() {
    find('clock').textContent = clock(minute);
    for (const {machine, button, indicator} of buttons) {
      const event = lastEvent(machine.events, minute);
      const state = states[event?.[1]] ?? 'Waiting for first event';
      button.dataset.state = state;
      button.setAttribute('aria-pressed', String(machine.id === selected));
      button.setAttribute('aria-label', machine.id + ', ' + state);
      indicator.textContent = state;
    }
    const machine = replay.equipment.find(machine => machine.id === selected);
    const event = lastEvent(machine.events, minute);
    const state = states[event?.[1]] ?? 'Waiting for first event';
    inspector.textContent = [machine.id, state, event && clock(event[0]), event?.[2],
      event?.[3], event?.[4]?.replaceAll('_', ' ').toLowerCase()].filter(Boolean).join(' · ');
    const current = new Map(buttons.map(({machine}) => [machine.id, lastEvent(machine.events, minute)]));
    onEquipmentState(new Map([...current].map(([id, event]) => [id, states[event?.[1]] ?? 'Waiting'])));
    const running = [...current.values()].filter(event => event?.[1] === 0 || event?.[1] === 1).length;
    const unavailable = [...current.values()].filter(event => event?.[1] === 4 || event?.[1] === 6).length;
    note.textContent = running + ' machines running · ' + unavailable +
      ' in failure or maintenance · seeded scenario replay';
    step.disabled = !machine.events.some(event => event[0] > minute);
  }

  function buildPlan() {
    const cells = document.createDocumentFragment();
    buttons = [];
    for (const [stage, label] of stages) {
      const cell = document.createElement('section');
      const title = document.createElement('h3');
      title.textContent = label;
      cell.append(title);
      for (const machine of replay.equipment.filter(item => item.stage === stage)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = machine.id.split('-').at(-1);
        const indicator = document.createElement('small');
        button.append(indicator);
        button.addEventListener('click', () => {
          selected = machine.id;
          update();
        });
        buttons.push({machine, button, indicator});
        cell.append(button);
      }
      cells.append(cell);
    }
    plan.replaceChildren(cells);
  }

  async function load() {
    request?.abort();
    const pending = new AbortController();
    request = pending;
    replay = null;
    plan.replaceChildren();
    inspector.textContent = '';
    note.textContent = '';
    time.disabled = true;
    step.disabled = true;
    status.textContent = 'Loading scenario event trace…';
    try {
      const name = controls.value === 'quality-stress' ? 'quality-stress' : 'nominal';
      const url = new URL('./assets/factory-replay/' + name + '.json', import.meta.url);
      const response = await fetch(url, {signal: pending.signal});
      if (!response.ok) throw new Error('Replay unavailable');
      const result = await response.json();
      if (pending.signal.aborted) return;
      replay = result;
      selected = replay.equipment.some(machine => machine.id === selected) ? selected : 'MACHINING-1';
      time.max = replay.horizon - 1;
      minute = 0;
      time.value = minute;
      time.disabled = false;
      status.textContent = 'Seed ' + replay.seed + ' · ' + replay.grossStarts +
        ' starts · ' + replay.saleable + ' saleable · ' + replay.samples + ' destructive samples';
      buildPlan();
      update();
    } catch (error) {
      if (!pending.signal.aborted) status.textContent = 'Scenario event trace unavailable.';
    }
  }

  controls.addEventListener('change', load);
  time.addEventListener('input', () => {
    minute = time.valueAsNumber;
    update();
  });
  step.addEventListener('click', () => {
    const machine = replay.equipment.find(machine => machine.id === selected);
    const next = machine.events.find(event => event[0] > minute);
    if (!next) return;
    minute = next[0];
    time.value = minute;
    update();
  });
  root.addEventListener('toggle', () => {
    if (root.open && !request) load();
  });
  if (root.open) load();
}
