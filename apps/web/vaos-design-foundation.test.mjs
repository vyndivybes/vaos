import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = file => readFile(new URL(file, import.meta.url), 'utf8');

test('Taste v1 is limited to the VAOS shell with explicit 8/5/5 controls', async () => {
  const css = await read('./vaos-shell.css');
  assert.match(css, /--vaos-design-variance:\s*8\s*;/);
  assert.match(css, /--vaos-motion-intensity:\s*5\s*;/);
  assert.match(css, /--vaos-visual-density:\s*5\s*;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /\.vaos-workspace-menu\[open\]/);
  assert.match(css, /@media \(max-width: 640px\)/);
  assert.doesNotMatch(css.slice(css.indexOf('VAOS Taste v1 foundation')), /@import\s+url\(https?:/);
});

test('the VAOS navigation keeps four primary workspaces and specialist tools accessible', async () => {
  const source = await read('./vaos-shell.mjs');
  const primary = source.match(/const primary = \[([\s\S]*?)\n\];/);
  assert.ok(primary, 'primary navigation is declared');
  for (const destination of ['Command', 'Operations', 'Twin', 'Brain']) {
    assert.match(primary[1], new RegExp("\\['" + destination + "',"));
  }
  assert.equal((primary[1].match(/^  \['/gm) || []).length, 4);
  for (const destination of [
    '/spatial-command.html',
    '/visual-command.html',
    '/agent-exchange.html',
    '/founder-console.html',
    '/jarvis-multimodal.html', '/agent-supervision.html', '/workforce-analytics.html',
    '/market-intelligence.html', '/visual-intelligence.html?viz=overview', '/factory-command-v5.html'
  ]) {
    assert.ok(source.includes(destination), 'retains specialist route ' + destination);
  }
  assert.match(source, /toggle\.textContent = 'Find a tool'/);
  assert.match(source, /event\.key === 'Escape' && menu\.open && menu\.contains\(event\.target\)/);
});

test('VAOS shell does not change permissions, API routes or operational authority', async () => {
  const [shell, css] = await Promise.all([read('./vaos-shell.mjs'), read('./vaos-shell.css')]);
  assert.doesNotMatch(shell, /fetch\(|XMLHttpRequest|\/api\//);
  assert.doesNotMatch(css.slice(css.indexOf('VAOS Taste v1 foundation')), /display:\s*none\s*!important/);
});


test('JARVIS home offers real command shortcuts and keeps live evidence controls', async () => {
  const [html, css] = await Promise.all([
    read('./workspace.html'), read('./vaos-shell.css')
  ]);
  assert.match(html, /class="[^"]*\bvaos-action-rail\b[^"]*"/);
  for(const target of [
    '/mission-status.html', '/agent-supervision.html',
    '/founder-console.html', '/neural-knowledge.html'
  ]) {
    assert.ok(html.includes('href="' + target + '"'), 'preserves destination ' + target);
  }
  for(const id of [
    'vaos-main-voice', 'cockpit-employee-count', 'cockpit-decision-count',
    'cockpit-source-count', 'control-plane-status'
  ]) {
    assert.ok(html.includes('id="' + id + '"'), 'preserves live value ' + id);
  }
  assert.match(css, /Taste v1 founder-command composition/);
  assert.match(css, /grid-template-columns:minmax\(0,1\.35fr\) minmax\(320px,\.83fr\)/);
  assert.match(css, /@media\(max-width:600px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});

test('wide workstation layout expands the JARVIS command surface without replacing navigation', async () => {
  const css = await read('./vaos-shell.css');
  const wide = css.slice(css.indexOf('VAOS workstation foundation'));
  assert.ok(css.includes('VAOS workstation foundation'));
  assert.match(wide, /@media \(min-width: 1920px\)/);
  assert.match(wide, /\.workspace-hero/);
  assert.match(wide, /#command-view/);
  assert.match(wide, /\.vaos-action-rail/);
  assert.match(wide, /max-width: none !important/);
  assert.match(wide, /grid-template-columns: minmax\(0, 1\.35fr\) minmax\(360px, 1fr\)/);
  assert.doesNotMatch(wide, /display:\s*none|https?:\/\//);
});

test('workspace directory has a labeled filter and announces the number of matches', async () => {
  const [shell, css] = await Promise.all([read('./vaos-shell.mjs'), read('./vaos-shell.css')]);
  assert.match(shell, /search\.type = 'search'/);
  assert.match(shell, /search\.setAttribute\('aria-label', 'Find workspace'\)/);
  assert.match(shell, /status\.setAttribute\('role', 'status'\)/);
  assert.match(shell, /search\.addEventListener\('input', filterWorkspaces\)/);
  assert.match(shell, /row\.hidden = !/);
  assert.match(shell, /list\.hidden = visible === 0/);
  assert.match(shell, /search\.value = ''/);
  assert.match(css, /\.vaos-workspace-search/);
  assert.match(css, /\.vaos-workspace-directory \[hidden\]/);
});

test('shared interaction tokens drive both global and authenticated shell controls', async () => {
  const [global, shell] = await Promise.all([read('./vaos-global-theme.css'), read('./vaos-shell.css')]);
  for (const [token, value] of [['--vaos-interaction-quick','140ms'],['--vaos-interaction-standard','220ms'],['--vaos-control-min','44px'],['--vaos-control-radius','8px'],['--vaos-focus-width','2px'],['--vaos-focus-offset','3px']]) {
    assert.match(global, new RegExp(token + ':\\s*' + value + '\\s*;'));
    assert.ok(shell.includes('var(' + token + ','), 'shell must consume ' + token + ' with a standalone fallback');
  }
  assert.match(global, /--vaos-motion-ease:\s*cubic-bezier/);
  assert.match(shell, /--shell-font:\s*var\(--vaos-font,/);
  assert.match(shell, /--shell-radius:\s*var\(--vaos-radius,/);
  assert.match(shell, /var\(--vaos-motion-ease,/);
  assert.match(global, /prefers-reduced-motion:\s*reduce/);
});

test('agent command center exposes source-backed metrics, a roster and governed mission controls',async()=>{
 const [html,js,css]=await Promise.all([read('./agent-supervision.html'),read('./agent-supervision.mjs'),read('./vaos-shell.css')]);
 for(const id of ['supervision-registered','supervision-qualified','supervision-held','supervision-pending','supervision-roster','supervision-filter','supervision-roster-count','supervision-run','supervision-agents','supervision-handoffs']){
  assert.ok(html.includes('id="'+id+'"'),id);
 }
 assert.match(html,/Runtime liveness is unverified/);
 assert.match(js,/monitor\.agents\.length/);
 assert.match(js,/monitor\.pendingApprovals\.length/);
 assert.match(js,/filterRoster/);
 assert.match(js,/textContent/);
 assert.match(js,/operation: 'RUN_SAFE'/);
 assert.match(js,/!monitor\.controls\.runSafeEnabled/);
 assert.match(css,/\.agent-command-grid/);
 assert.match(css,/\.agent-metric-grid/);
 assert.match(css,/\.agent-roster-card/);
});

test('cinematic JARVIS landing composition is visible at laptop sizes without WebGL activation',async()=>{
 const [html,css]=await Promise.all([read('./workspace.html'),read('./vaos-shell.css')]);
 const hero=html.match(/<section class="workspace-hero[^"]*" data-jarvis-scene>[\s\S]*?<\/section>/)?.[0];
 assert.ok(hero);
 assert.match(hero,/id="jarvis-hologram-stage"/);
 assert.match(hero,/class="jarvis-orb-fallback"/);
 assert.match(hero,/id="control-plane-status"/);
 assert.match(hero,/id="jarvis-hologram-toggle"[^>]*aria-pressed="false"/);
 assert.equal((html.match(/id="jarvis-hologram-stage"/g)||[]).length,1);
 assert.match(html,/href="\/factory-command-v5\.html"/);
 assert.match(html,/href="\/visual-command\.html"/);
 assert.match(css,/JARVIS visible command composition/);
 assert.match(css,/\.jarvis-orb-fallback/);
 assert.match(css,/@media \(max-width: 900px\)/);
 assert.match(css,/prefers-reduced-motion: reduce/);
});

test('immersive shell has a coherent dark palette across authenticated workspaces and a real spatial core',async()=>{
 const [css,html,core]=await Promise.all([read('./vaos-shell.css'),read('./workspace.html'),read('./jarvis-hologram.mjs')]);
 assert.match(css,/VAOS immersive operating system/);
 assert.match(css,/body\.vaos-shell\[data-vaos-view\]:not\(\.cinematic-login\)/);
 assert.match(css,/--shell-canvas:\s*#07111f/);
 assert.match(css,/--shell-accent:\s*#80e7f5/);
 assert.match(css,/--shell-on-accent:\s*#07111f/);
 assert.match(css,/\.vaos-primary-nav/);
 assert.match(html,/href="\/spatial-command\.html"/);
 assert.match(core,/new THREE\.ShaderMaterial/);
 assert.match(core,/gl_PointCoord/);
 assert.match(core,/stage\.addEventListener\('pointermove'/);
 assert.match(core,/stage\.removeEventListener\('pointermove'/);
 assert.match(core,/IntersectionObserver/);
 assert.match(core,/reduce\.matches/);
 assert.doesNotMatch(core,/getUserMedia|SpeechRecognition|fetch\(|\/api\//);
});

test('reference command room contains a real circular spatial environment and accessible navigation',async()=>{
 const [html,core,css]=await Promise.all([read('./workspace.html'),read('./jarvis-hologram.mjs'),read('./vaos-shell.css')]);
 const {commandRoomProfile}=await import('./jarvis-hologram.mjs');
 assert.deepEqual(commandRoomProfile('auto'),{stations:8,particles:12000,segments:64});
 assert.deepEqual(commandRoomProfile('high'),{stations:8,particles:18000,segments:96});
 assert.deepEqual(commandRoomProfile('ultra'),{stations:8,particles:24000,segments:128});
 assert.deepEqual(commandRoomProfile('unknown'),commandRoomProfile('auto'));
 assert.match(html,/id="jarvis-room-fullscreen"/);
 assert.match(html,/id="jarvis-room-quality"/);
 assert.match(html,/class="[^"]*\bjarvis-room-stations\b[^"]*"/);
 assert.match(core,/function buildCommandRoom/);
 assert.match(core,/new THREE\.MeshStandardMaterial/);
 assert.match(core,/new THREE\.CylinderGeometry/);
 assert.match(core,/new THREE\.InstancedMesh/);
 assert.match(core,/requestFullscreen/);
 assert.match(core,/disposeCommandRoom/);
 assert.match(css,/Reference command room/);
 assert.match(css,/:fullscreen/);
});

test('command room remains an optional interactive mode with real controls',async()=>{
 const [html,core,css]=await Promise.all([read('./workspace.html'),read('./jarvis-hologram.mjs'),read('./vaos-shell.css')]);
 assert.match(html,/data-room-hud/);
 assert.match(html,/id="jarvis-room-details"/);
 assert.match(core,/function syncRoomVisibility/);
 assert.match(core,/shell\.hidden/);
 assert.match(core,/prefers-reduced-motion: reduce/);
 assert.match(core,/syncRoomVisibility\(\)/);
 assert.match(core,/autoStarted/);
 assert.match(css,/Viewport command HUD/);
 assert.match(css,/\.workspace-hero\[data-jarvis-scene\]/);
 assert.match(css,/\.workspace-workbench\[data-room-hud\]/);
 assert.match(css,/100dvh/);
 assert.match(css,/overflow-y:\s*auto/);
});

test('desktop command room uses one shared layout and separates transcript from settings',async()=>{
 const [html,css]=await Promise.all([read('./workspace.html'),read('./vaos-shell.css')]);
 assert.match(html,/<div class="jarvis-room-layout">[\s\S]*?<section class="workspace-hero" data-jarvis-scene>/);
 assert.match(html,/class="jarvis-room-heading"/);
 assert.match(html,/class="jarvis-transcript"[^>]*aria-labelledby="jarvis-transcript-title"/);
 assert.match(html,/id="jarvis-transcript-title"/);
 assert.match(css,/\.jarvis-room-layout\{[^}]*display:grid/);
 assert.match(css,/\.jarvis-room-layout > #command-view[^}]*grid-area:1\/1/);
 assert.match(css,/\.jarvis-transcript[^}]*overflow-y:auto/);
 assert.doesNotMatch(css.slice(css.indexOf('Viewport command HUD')),/\.workspace-workbench\[data-room-hud\]\{\s*position:absolute/);
});

test('architectural command room has source-derived station labels, clear camera sightlines and managed GPU textures',async()=>{
 const {commandRoomStations,commandRoomCamera}=await import('./jarvis-hologram.mjs');
 const stations=commandRoomStations([{label:'Missions',description:'Read mission status'},{label:'Agents',description:'Inspect workforce'}]);
 assert.equal(stations.length,8);
 assert.equal(stations[0].label,'Missions');assert.equal(stations[1].label,'Agents');
 assert.ok(stations.every(s=>Number.isFinite(s.angle)));
 assert.equal(stations.filter(s=>s.front).length,4);
 const frame=commandRoomCamera(1440,746);
 assert.ok(frame.eye[1]<3.7&&frame.eye[2]>9.7);
 assert.ok(frame.fov>=35&&frame.fov<=65);
 assert.ok(commandRoomCamera(390,400).fov>=frame.fov);
 const core=await read('./jarvis-hologram.mjs');
 assert.match(core,/new THREE\.CanvasTexture/);
 assert.match(core,/new THREE\.PMREMGenerator/);
 assert.match(core,/new THREE\.ExtrudeGeometry/);
 assert.match(core,/ACESFilmicToneMapping/);
 assert.match(core,/environmentTarget\?\.dispose\(\)/);
 assert.match(core,/texture\.dispose\(\)/);
 assert.match(core,/querySelectorAll\('\.jarvis-room-stations a'\)/);
});

test('operational dashboard is the default and the 3D scene is not a decorative placeholder',async()=>{
 const [html,core,css]=await Promise.all([read('./workspace.html'),read('./jarvis-hologram.mjs'),read('./vaos-universal-theme.css')]);
 const workbench=html.slice(html.indexOf('data-room-hud'),html.indexOf('id="jarvis-room-details"'));
 for(const id of ['cockpit-source-count','cockpit-employee-count','cockpit-decision-count','overview-agent-chart','cockpit-source-chart','vaos-main-voice']){
  assert.ok(workbench.includes('id="'+id+'"'),id+' is directly available in the dashboard');
  assert.equal(html.split('id="'+id+'"').length-1,1,id+' is unique');
 }
 assert.ok(workbench.indexOf('workspace-brief')<workbench.indexOf('vaos-main-voice'));
 assert.ok(workbench.indexOf('va-voice-compose')>=0 && workbench.indexOf('jarvis-transcript')>workbench.indexOf('va-voice-compose'),'command input is accessible before the transcript');
 assert.match(css,/\.jarvis-hologram-stage:not\(:has\(canvas\)\)/);
 assert.match(css,/\.jarvis-orb-fallback\{display:none!important\}/);
 assert.match(core,/toggle\.addEventListener\('click',\(\)=>\{autoStarted=true;void startRoom\(\);\}\)/);
 const sync=core.slice(core.indexOf('function syncRoomVisibility'),core.indexOf("toggle.addEventListener('click'"));
 assert.match(sync,/prefers-reduced-motion: no-preference/);
 assert.match(sync,/!autoStarted/);
});

test('command room v2 has a single control surface, evidence dialog and workspace-specific view modes',async()=>{
 const [html,js,css,core]=await Promise.all([read('./workspace.html'),read('./vaos-shell.mjs'),read('./vaos-universal-theme.css'),read('./jarvis-hologram.mjs')]);
 assert.match(html,/id="command-v2-evidence"/);
 assert.match(html,/id="command-v2-toolbar"/);
 assert.match(js,/function bindCommandRoomV2/);
 assert.match(js,/showModal\(\)/);
 assert.match(js,/function bindKnowledgeStudioV2/);
 assert.match(css,/Command Room V2/);
 assert.match(css,/grid-template-areas:"metrics metrics" "scene assistant" "charts assistant"/);
 assert.match(core,/autoStarted/);
});

test('task-oriented navigation keeps diagnostics out of daily navigation and reveals only relevant tools',async()=>{
 const [shell,css]=await Promise.all([read('./vaos-shell.mjs'),read('./vaos-universal-theme.css')]);
 assert.match(shell,/const domains = /);
 assert.match(shell,/const diagnostics = /);
 assert.match(shell,/function bindContextNavigation/);
 assert.match(shell,/data-context-navigation/);
 assert.match(shell,/showDiagnostics/);
 assert.match(shell,/!terms.length/);
 assert.match(css,/Task-oriented navigation V3/);
 assert.match(css,/\.vaos-workspace-directory[^}]*max-height/);
});

test('cinematic renderer budgets pixels and surface effects for desktop, laptop and mobile',async()=>{
 const {cinematicRenderBudget}=await import('./jarvis-hologram.mjs');
 const phone=cinematicRenderBudget(390,844,3,'auto',16384);
 const laptop=cinematicRenderBudget(1366,768,2,'auto',16384);
 const desktop=cinematicRenderBudget(1920,1080,2,'ultra',16384);
 assert.ok(phone.pixelRatio<=1.25);
 assert.ok(laptop.pixelRatio<=1.5);
 assert.ok(desktop.pixelRatio<=2);
 assert.ok(desktop.shadows);
 assert.equal(phone.shadows,false);
 assert.ok(cinematicRenderBudget(1920,1080,3,'ultra',1024).pixelRatio<=1024/1920);
 for(const b of [phone,laptop,desktop])assert.ok(b.pixelRatio>0);
 const source=await read('./jarvis-hologram.mjs');
 assert.match(source,/cinematicRenderBudget\(width,height/);
 assert.match(source,/new THREE\.ShaderMaterial/);
 assert.match(source,/shadowMap\.needsUpdate/);
 assert.match(source,/disposeCommandRoom\(room\)/);
});
test('cinematic dashboard presents the scene alongside the single assistant on wide screens',async()=>{
 const [html,css]=await Promise.all([read('./workspace.html'),read('./vaos-dashboard.css')]);
 assert.match(css,/grid-template-areas:\s*"metrics assistant"\s*"scene assistant"\s*"charts assistant"\s*"twin assistant"/);
 assert.match(css,/@media\s*\(min-width:\s*1100px\)/);
 assert.match(css,/\.jarvis-hologram-stage:has\(canvas\)/);
 assert.match(html,/Conceptual 3D navigation/);
 assert.equal(html.split('id="vaos-main-voice"').length-1,1);
 assert.equal(html.split('id="jarvis-hologram-stage"').length-1,1);
});
