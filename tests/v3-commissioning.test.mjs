import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VAOS_WORKFORCE_AGENT_IDS } from '../platform/runtime/vaos-eight-operating-model.mjs';
import {
  CANONICAL_DIGITAL_EMPLOYEES,
  buildEnterpriseBiUrl,
} from '../apps/web/v3.mjs';

test('Defect 1: buildEnterpriseBiUrl includes mandatory from and to ISO dates', () => {
  const url = buildEnterpriseBiUrl(new Date('2026-12-07T00:00:00Z'));
  assert.match(url, /^\/api\/enterprise-bi\?from=\d{4}-\d{2}-\d{2}&to=2026-12-07$/);
});

test('Defect 8: V3 workforce identities exactly match the authoritative VAOS registry', () => {
  assert.deepEqual([...CANONICAL_DIGITAL_EMPLOYEES].sort(), [...VAOS_WORKFORCE_AGENT_IDS].sort());
});

test('V3 handoff graph uses canonical workforce identities at both ends', () => {
  const src = fs.readFileSync(new URL('../apps/web/v3.mjs', import.meta.url), 'utf8');
  const block = src.match(/const AGENT_HANDOFFS = \{([\s\S]*?)\n\};/)?.[1];
  assert.ok(block, 'handoff graph must exist');
  const allowed = new Set(VAOS_WORKFORCE_AGENT_IDS.map(id => id.toUpperCase()));
  const keys = new Set();
  for (const match of block.matchAll(/^\s*(?:'([^']+)'|([A-Z-]+)):\s*\[([^\]]*)\]/gm)) {
    const key = match[1] || match[2];
    keys.add(key);
    assert.ok(allowed.has(key), 'Noncanonical handoff owner: ' + key);
    for (const target of match[3].matchAll(/'([^']+)'/g)) {
      assert.ok(allowed.has(target[1]), 'Noncanonical handoff target: ' + target[1]);
    }
  }
  assert.deepEqual([...keys].sort(), [...allowed].sort());
});

test('Defects 2, 7, 9, 11, 12: archived V3 HTML has zero hardcoded revenue, zero iframes, 300/mo benchmark, Academy, and separated approvals', () => {
  const html = fs.readFileSync(new URL('../archive/legacy-web/v3/index.html', import.meta.url), 'utf8');
  assert.ok(!html.includes('14.8 Cr'), 'Hardcoded financial claim must be removed');
  assert.ok(!html.includes('<iframe'), 'Obsolete iframe handler must be removed');
  assert.ok(!html.includes('workspace-classic'), 'Stale workspace-classic reference must be removed');
  assert.ok(html.includes('300 bicycles/mo'), 'Approved 300 saleable bicycles/month benchmark must be present');
  assert.ok(html.includes('Intelligent Academy'), 'Intelligent Academy integration must be present');
  assert.ok(html.includes('Business Approvals') && html.includes('Simulation Scenario Approval'), 'Business and simulation approvals must be separated');
});

async function runV3HydrationWithSession(sessionBody) {
  const fetched = [];
  const elements = new Map();
  const getEl = (id) => {
    if (id === 'v3-3d-host') return null;
    if (!elements.has(id)) {
      elements.set(id, {
        textContent: '',
        className: '',
        value: '',
        disabled: false,
        style: {},
        addEventListener() {},
        replaceChildren() {},
        append() {},
      });
    }
    return elements.get(id);
  };

  const origWindow = globalThis.window;
  const origDocument = globalThis.document;
  const origFetch = globalThis.fetch;
  const origSetTimeout = globalThis.setTimeout;

  try {
    globalThis.window = {
      location: { hash: '' },
      addEventListener() {},
      matchMedia: () => ({ matches: false }),
    };
    globalThis.document = {
      getElementById: getEl,
      querySelector: () => null,
      querySelectorAll: () => [],
      createElementNS: () => ({ setAttribute() {}, append() {}, addEventListener() {} }),
      createElement: () => ({ style: {}, append() {}, setAttribute() {} }),
    };
    globalThis.setTimeout = () => 0;
    globalThis.fetch = async (url) => {
      const urlStr = String(url);
      fetched.push(urlStr);
      if (urlStr === '/api/session') {
        return { ok: true, status: 200, json: async () => sessionBody };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, data: {} }) };
    };

    const modUrl = new URL(`../apps/web/v3.mjs?testCase=${Date.now()}-${Math.random()}`, import.meta.url);
    await import(modUrl.href);
    await new Promise((resolve) => origSetTimeout(resolve, 25));
  } finally {
    globalThis.window = origWindow;
    globalThis.document = origDocument;
    globalThis.fetch = origFetch;
    globalThis.setTimeout = origSetTimeout;
  }

  return { fetched, elements };
}

test('v3.mjs gates protected API calls behind authentication, uses /api/google-workspace/status, and never GETs /api/spark-bridge', async () => {
  const src = fs.readFileSync(new URL('../apps/web/v3.mjs', import.meta.url), 'utf8');

  // Static contract checks
  assert.match(src, /fetchValidatedJson\(\s*['"]\/api\/google-workspace\/status['"]\s*\)/);
  assert.doesNotMatch(src, /['"]\/api\/google-workspace['"]/);
  assert.doesNotMatch(src, /fetchValidatedJson\(\s*['"]\/api\/spark-bridge['"]\s*\)/);

  const sessionIdx = src.indexOf("fetchValidatedJson('/api/session')");
  const guardMatch = src.match(/if\s*\(\s*!authed\s*\)\s*\{[\s\S]*?\breturn\s*;/);
  assert.ok(sessionIdx !== -1, 'v3.mjs must check /api/session first');
  assert.ok(guardMatch && guardMatch.index > sessionIdx, 'v3.mjs must gate protected calls behind if (!authed) { ... return; }');

  const afterGuard = src.slice(guardMatch.index + guardMatch[0].length);
  for (const protectedCall of [
    'buildEnterpriseBiUrl()',
    "'/api/agent-exchange'",
    "'/api/neural-knowledge?source=registry'",
    "'/api/intelligence-academy'",
    "'/api/market-public-intelligence'",
    "'/api/workforce-analytics'",
    "'/api/durable-memory'",
    "'/api/google-workspace/status'",
    "'/api/slack-agent-status'",
  ]) {
    assert.ok(afterGuard.includes(protectedCall), `Protected call ${protectedCall} must execute only after !authed guard`);
    assert.ok(!src.slice(0, guardMatch.index).includes(protectedCall), `Protected call ${protectedCall} must not appear before !authed guard`);
  }

  // Behavioral check 1: unauthenticated session only fetches /api/session and leaves UI in HOLD
  const unauthed = await runV3HydrationWithSession({ authenticated: false });
  assert.deepEqual(unauthed.fetched, ['/api/session']);
  assert.match(unauthed.elements.get('v3-bi-status').textContent, /HOLD \(HTTP 401\)/);
  assert.match(unauthed.elements.get('v3-conn-gws').textContent, /HOLD \(GWS 401/);

  // Behavioral check 2: authenticated session calls /api/google-workspace/status and /api/neural-knowledge?source=registry, never bare /api/google-workspace or /api/neural-knowledge, never /api/spark-bridge
  const authed = await runV3HydrationWithSession({ authenticated: true });
  assert.ok(authed.fetched.includes('/api/google-workspace/status'), 'Expected /api/google-workspace/status to be fetched when authenticated');
  assert.ok(!authed.fetched.includes('/api/google-workspace'), 'Bare /api/google-workspace must never be fetched');
  assert.ok(authed.fetched.includes('/api/neural-knowledge?source=registry'), 'Expected /api/neural-knowledge?source=registry to be fetched when authenticated');
  assert.ok(!authed.fetched.includes('/api/neural-knowledge'), 'Bare /api/neural-knowledge without ?source=registry must never be fetched');
  assert.ok(!authed.fetched.includes('/api/spark-bridge'), 'Device-token POST-only /api/spark-bridge must never be GET-fetched');
});


test('V3 routes free-text drafts to the canonical composer without incompatible inference or scripted answers', () => {
  const src = fs.readFileSync(new URL('../apps/web/v3.mjs', import.meta.url), 'utf8');
  const voice = fs.readFileSync(new URL('../apps/web/main-voice.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /fetch\(['"]\/api\/founder-chat['"]/);
  assert.doesNotMatch(src, /JARVIS Cognitive Synthesis for|Verified response received\./);
  assert.equal((src.match(/\$\('v3-omni-input'\)\?\.addEventListener\('keydown'/g) || []).length, 1);
  assert.match(src, /saveV3JarvisDraft\(/);
  assert.match(voice, /consumeV3JarvisDraft\(/);
  assert.doesNotMatch(src, /Closed-Loop What-If Executed|Simulation packet queued in Governance/);
});

test('V3 draft handoff is bounded, single-use, founder-only and expires; never dispatches a request', async () => {
  const {saveV3JarvisDraft, consumeV3JarvisDraft} = await import('../apps/web/v3-jarvis-handoff.mjs');
  const map = new Map();
  const storage = {setItem: (key, value) => map.set(key, value), getItem: key => map.get(key) ?? null, removeItem: key => map.delete(key)};
  const now = 100000;
  assert.equal(saveV3JarvisDraft(storage, 'Show the approved production plan', now), true);
  assert.equal(consumeV3JarvisDraft(storage, {isFounder: true, now: now + 10}), 'Show the approved production plan');
  assert.equal(consumeV3JarvisDraft(storage, {isFounder: true, now: now + 11}), null);
  assert.equal(saveV3JarvisDraft(storage, 'Do not transfer to another identity', now), true);
  assert.equal(consumeV3JarvisDraft(storage, {isFounder: false, now}), null);
  assert.equal(consumeV3JarvisDraft(storage, {isFounder: true, now}), null);
  assert.equal(saveV3JarvisDraft(storage, 'Expired question', now), true);
  assert.equal(consumeV3JarvisDraft(storage, {isFounder: true, now: now + 120001}), null);
  assert.equal(saveV3JarvisDraft(storage, 'x'.repeat(301), now), false);
  assert.equal(saveV3JarvisDraft(storage, 'bad\nquestion', now), false);
  assert.equal(saveV3JarvisDraft({setItem(){throw Error('unavailable')}}, 'Valid question', now), false);
});


test('V3 BI uses the canonical primary ledger and approved 36-month projection contracts', async () => {
  const {summarizeV3EnterpriseBi} = await import('../apps/web/v3-evidence.mjs');
  const {VYNDI_BI_DOMAINS} = await import('../apps/web/factory-command-v5-business-bi.mjs');
  const ids = VAOS_WORKFORCE_AGENT_IDS;
  const period = {from:'2026-09-08',to:'2026-12-07'};
  const observedAt='2026-12-07T14:00:00Z',now=Date.parse(observedAt);
  const sourceTable=VYNDI_BI_DOMAINS.find(d=>d.employeeId===ids[0]).primaryTable;
  const sources=[{sourceTable,status:'OBSERVED',periodEventCount:0,currentSourceCount:0,currentAttentionCount:0,undatedCount:0,excludedTrainingCount:0,unclassifiedOriginCount:0,records:[],statusDistribution:[]}];
  const months=Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,8+i,1)).toISOString().slice(0,7),planMonth:i+1,units:i}));
  const approvedOperatingProjection={schemaVersion:'VYNDI_APPROVED_OPERATING_PROJECTION_V1',readOnly:true,status:'MODELED_APPROVED_PLAN',revision:2,planId:'test-only',approvedAt:'2026-09-01T00:00:00Z',horizonMonths:36,horizonStart:'2026-09',approvedScenario:'base',scenarios:['base','delayed','stress'].map(scenario=>({scenario,months})),closedDemandStatus:'OBSERVED',closedDemand:[{month:'2026-11',units:0,closeId:'test-close',revision:3}]};
  const valid = {schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',period,observedAt,departments:[{employeeId:ids[0],status:'OBSERVED',sources}],approvedOperatingProjection};
  const summarize=data=>summarizeV3EnterpriseBi({data},period,ids,{now});
  assert.equal(summarize({}),null);
  assert.equal(summarize({...valid,period:{...period,to:'2026-12-06'}}),null);
  assert.equal(summarize({...valid,departments:[...valid.departments,...valid.departments]}),null);
  assert.equal(summarize({...valid,departments:[{employeeId:'invented',status:'OBSERVED',sources}]}),null);
  const summary=summarize(valid);
  assert.equal(summary.observed,1);
  assert.equal(summary.unavailable,15);
  assert.deepEqual(summary.planActual,{month:'2026-11',planUnits:2,closedSalesUnits:0,varianceUnits:-2});
  assert.equal(summary.plan.length,36);
  assert.equal(summary.plan[2].closedSalesUnits,0);
  assert.equal(summary.plan[3].closedSalesUnits,null);
  assert.equal(summary.planRevision,2);
  assert.equal(summarize({...valid,departments:[{employeeId:ids[0],status:'OBSERVED',sources:[]}]}).observed,0);
  assert.equal(summarize({...valid,approvedOperatingProjection:null,businessPlanComparison:{status:'CLOSED_PERIOD_COMPARISON',planUnits:0,actualUnits:0}}).planActual,null);
  assert.equal(summarizeV3EnterpriseBi({data:valid},period,ids,{now:now+16*60000}),null);
});

test('V3 agent exchange accepts only exact authoritative registry and labels archived observation', async () => {
  const {summarizeV3AgentExchange} = await import('../apps/web/v3-evidence.mjs');
  const ids=VAOS_WORKFORCE_AGENT_IDS;
  const report={schemaVersion:'VAOS_AGENT_EXCHANGE_V1',readOnly:true,productionWriteAuthorized:false,
    period:{kind:'daily'},agents:ids.map(id=>({id,status:'HOLD',jarvisReceipt:'ARCHIVED_FOR_REVIEW'}))};
  assert.equal(summarizeV3AgentExchange({data:report},ids).observed,0);
  assert.equal(summarizeV3AgentExchange({data:report},ids).kind,'daily');
  assert.equal(summarizeV3AgentExchange({data:{...report,agents:report.agents.slice(1)}},ids),null);
  assert.equal(summarizeV3AgentExchange({data:{...report,productionWriteAuthorized:true}},ids),null);
  assert.equal(summarizeV3AgentExchange({data:{...report,agents:report.agents.map((x,i)=>i?x:{...x,id:ids[1]})}},ids),null);
});

test('V3 Academy telemetry distinguishes recorded scheduler cycles from examinations and learning', async () => {
  const {summarizeV3Academy} = await import('../apps/web/v3-evidence.mjs');
  const telemetry={schemaVersion:'vaos.evolution-engine.v1',cyclesCompleted:14,samplesGenerated:0,samplesAccepted:0,
    trainCount:0,holdoutCount:0,lastRunAt:'2026-12-07T12:00:57.338Z',engineStatus:'IDLE',
    profiles:{jarvis:{competencyLevel:'L1',executionAuthorityLevel:'L1',examHistory:[],remedialCyclesCompleted:0}}};
  const packet={data:{schemaVersion:'vaos.intelligence-academy.v1',externalWriteAuthorized:false,
    physicalOtAuthorized:false,evolutionTelemetry:{...telemetry,externalWriteAuthorized:false,physicalOtAuthorized:false}}};
  const summary=summarizeV3Academy(packet);
  assert.equal(summary.cycles,14);
  assert.equal(summary.exams,0);
  assert.equal(summary.accepted,0);
  assert.equal(summary.competency,'L1');
  assert.equal(summary.learningStatus,'NO_LEARNING_EVIDENCE');
  assert.equal(summarizeV3Academy({data:{} }),null);
  assert.equal(summarizeV3Academy({data:{...packet.data,externalWriteAuthorized:true}}),null);
  assert.equal(summarizeV3Academy({data:{...packet.data,evolutionTelemetry:{...packet.data.evolutionTelemetry,samplesAccepted:-1}}}),null);
});


test('Archived V3 spatial view shares the canonical renderer and valid facility waypoint IDs',async()=>{
 const {V3_FACTORY_WAYPOINTS,projectV3FactoryScenario}=await import('../apps/web/v3-spatial-evidence.mjs');
 const {COMMAND_FACILITIES}=await import('../apps/web/factory-command-v5-facilities.mjs');
 const ids=new Set(COMMAND_FACILITIES.map(r=>r.id));
 assert.ok(Object.values(V3_FACTORY_WAYPOINTS).every(id=>id==='overview'||ids.has(id)));
 const html=fs.readFileSync(new URL('../archive/legacy-web/v3/index.html',import.meta.url),'utf8');
 const src=fs.readFileSync(new URL('../apps/web/v3.mjs',import.meta.url),'utf8');
 assert.match(src,/import\('\.\/factory-command-v5-babylon\.mjs'\)/);
 assert.doesNotMatch(src,/from ['"]\.\/factory-command-v5-scene\.mjs/);
 assert.doesNotMatch(html,/4 Blender PBR GLBs mounted|Autoclave 3D wireframe|v3-modal-time/);
 assert.match(html,/id="v3-scene-diagnostic"/);
 assert.match(src,/setOverlayMode/);
 assert.match(src,/V3_FACTORY_WAYPOINTS/);
 const report=projectV3FactoryScenario();
 assert.equal(report.target,300);
 assert.equal(report.status,'SCENARIO');
 assert.deepEqual(report.rows.map(r=>r.median),[308,314]);
 assert.equal(report.physicalActual,null);
 assert.equal(report.utilization,null);
 assert.equal(report.oee,null);
 assert.equal(report.productionWriteAuthorized,false);
});

