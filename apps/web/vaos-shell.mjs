import { startSceneParallax } from './scene-parallax.mjs';

startSceneParallax(document.querySelector('[data-jarvis-scene]'));

// Five core destinations stay visible; specialist tools remain in the directory.
const primary = [
  ['JARVIS', '/workspace', 'workspace'],
  ['Missions', '/mission-status.html', 'mission-status'],
  ['Intelligence', '/visual-intelligence.html?viz=overview', 'visual-intelligence'],
  ['Agents', '/agent-supervision.html', 'agent-supervision'],
  ['Knowledge', '/neural-knowledge.html', 'neural-knowledge']
];

const workspaces = [
  ['Operate', [
    ['Founder Command', '/founder-console.html', 'founder-console'],
    ['Agent monitoring', '/agent-supervision.html', 'agent-supervision'],
    ['Agent Exchange', '/agent-exchange.html', 'agent-exchange'],
    ['Team analytics', '/workforce-analytics.html', 'workforce-analytics'],
    ['Company startup', '/prelaunch-workspace.html', 'prelaunch-workspace'],
    ['Workforce exercises', '/workforce-exercise.html', 'workforce-exercise']
  ]],
  ['Explore', [
    ['Spatial Command', '/spatial-command.html', 'spatial-command'],
    ['Factory Command V5', '/factory-command-v5.html', 'factory-command-v5'],
    ['Factory Twin', '/factory-twin.html', 'factory-twin'],
    ['Visual Command', '/visual-command.html', 'visual-command'],
    ['Market intelligence', '/market-intelligence.html', 'market-intelligence'],
    ['Engineering viewer', '/engineering-viewer.html', 'engineering-viewer'],
    ['Camera and files', '/jarvis-multimodal.html', 'jarvis-multimodal']
  ]],
  ['Manage', [
    ['JARVIS skills', '/skills.html', 'skills'],
    ['JARVIS checks', '/founder-console.html#g3-intelligence-panel'],
    ['A03 signed-read trial', '/jarvis-a03-canary.html', 'jarvis-a03-canary'],
    ['A06–A10 qualification drills', '/jarvis-a06-a10.html', 'jarvis-a06-a10'],
    ['Slack connection', '/slack-qualification.html', 'slack-qualification']
  ]]
];

const header = document.querySelector('[data-vaos-header]');
const page = document.body.dataset.vaosView;
const nav = document.createElement('nav');
nav.className = 'vaos-primary-nav';
nav.setAttribute('aria-label', 'Main navigation');

function createLink([label, href, view]) {
  const link = document.createElement('a');
  link.href = href;
  link.textContent = label;
  if (view === page) link.setAttribute('aria-current', 'page');
  return link;
}

nav.append(...primary.map(createLink));

const menu = document.createElement('details');
menu.className = 'vaos-workspace-menu';
const toggle = document.createElement('summary');
toggle.textContent = 'All workspaces';
const directory = document.createElement('div');
directory.className = 'vaos-workspace-directory';
const search = document.createElement('input');
search.type = 'search';
search.className = 'vaos-workspace-search';
search.placeholder = 'Find workspace…';
search.setAttribute('aria-label', 'Find workspace');
search.autocomplete = 'off';
const status = document.createElement('p');
status.className = 'vaos-workspace-search-status';
status.setAttribute('role', 'status');
directory.append(search, status);

function filterWorkspaces() {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const list of directory.querySelectorAll('ul')) {
    let visible = 0;
    for (const row of list.querySelectorAll('li:not(.vaos-workspace-group)')) {
      const haystack = (list.getAttribute('aria-label') + ' ' + row.textContent).toLowerCase();
      row.hidden = !terms.every(term => haystack.includes(term));
      if (!row.hidden) visible++;
    }
    list.hidden = visible === 0;
    total += visible;
  }
  status.textContent = total === 0 ? 'No matching workspaces' : total + (total === 1 ? ' workspace' : ' workspaces');
}
search.addEventListener('input', filterWorkspaces);
menu.addEventListener('toggle', () => {
  if (!menu.open) {
    search.value = '';
    filterWorkspaces();
  }
});
for (const [group, links] of workspaces) {
  const list = document.createElement('ul');
  list.setAttribute('aria-label', group);
  const heading = document.createElement('li');
  heading.className = 'vaos-workspace-group';
  heading.textContent = group;
  list.append(heading);
  for (const route of links) {
    const row = document.createElement('li');
    row.append(createLink(route));
    list.append(row);
  }
  directory.append(list);
}

filterWorkspaces();
menu.append(toggle, directory);
nav.append(menu);

const existing = header.querySelector('nav');
if (existing) {
  existing.hidden = true;
  existing.after(nav);
} else {
  header.append(nav);
}
header.dataset.vaosReady = '';

document.addEventListener('keydown', event => {
  const editing = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');
  if (!event.defaultPrevented && !event.repeat && !event.isComposing && !editing && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    menu.open = true;
    search.focus();
    return;
  }
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    toggle.focus();
  }
});

document.addEventListener('click', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false;
});
