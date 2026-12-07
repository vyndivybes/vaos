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

test('Defects 2, 7, 9, 11, 12: v3.html has zero hardcoded revenue, zero iframes, 300/mo benchmark, Academy, and separated approvals', () => {
  const html = fs.readFileSync(new URL('../apps/web/v3/index.html', import.meta.url), 'utf8');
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
      createElement: () => ({ style: {}, append() {} }),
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
