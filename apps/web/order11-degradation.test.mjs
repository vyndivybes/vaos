/**
 * Order 11 P2 — explicit degradation boundaries.
 *
 * A missing live credential or unreachable signed bridge must fail closed:
 * the reader throws a typed error, the projection degrades to HOLD with no
 * fabricated numbers, and the document advertises explicit non-live states
 * (SCENARIO / Not linked / Unconnected). Authorized simulation is pure and
 * must not depend on any live credential.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { makeFactoryBiProjection, readFactoryEnterpriseBi, buildFactoryBiUrl } from './factory-command-v5-business-bi.mjs';

const read = (p) => readFile(new URL(p, import.meta.url), 'utf8');

test('signed BI read fails closed on an auth/503 boundary and never returns a fabricated packet', async () => {
  const denied = async () => ({ ok: false, status: 503, json: async () => ({ error: 'VAOS_DB_RPC_SECRET_MISSING' }) });
  await assert.rejects(() => readFactoryEnterpriseBi({ from: '2026-11-01', to: '2026-11-30', fetcher: denied }), /VYNDI_BI_SOURCE_UNAVAILABLE/);
  const malformed = async () => ({ ok: true, status: 200, json: async () => ({}) });
  await assert.rejects(() => readFactoryEnterpriseBi({ from: '2026-11-01', to: '2026-11-30', fetcher: malformed }), /VYNDI_BI_SOURCE_SHAPE/);
});

test('missing signed source projects to HOLD with no numeric counts', () => {
  const projection = makeFactoryBiProjection(null);
  assert.equal(projection.status, 'HOLD');
  assert.equal(projection.observedFamilies, 0);
  assert.equal(projection.observedAt, null);
  for (const d of projection.domains) {
    assert.equal(d.status, 'HOLD');
    assert.equal(d.periodCount, null);
  }
  for (const f of projection.factoryDepartments) {
    assert.ok(['HOLD', 'NOT_COMMISSIONED'].includes(f.status), f.status);
    assert.equal(f.periodCount, null);
  }
  assert.equal(projection.writesAuthorized, false);
});

test('BI URL builder rejects an unbounded or inverted window', () => {
  assert.throws(() => buildFactoryBiUrl('2026-12-01', '2026-11-01'), /INVALID_BI_DATE_WINDOW/);
  assert.throws(() => buildFactoryBiUrl('2020-01-01', '2026-11-01'), /INVALID_BI_DATE_WINDOW/);
  assert.match(buildFactoryBiUrl('2026-11-01', '2026-11-30'), /^\/api\/enterprise-bi\?from=/);
});

test('document advertises explicit non-live states, never a bare LIVE claim', async () => {
  const html = await read('./factory-command-v5.html');
  assert.match(html, /Digital Thread[^<]*Scenario \(browser local\)/);
  assert.match(html, /Shop-Floor Telemetry[^<]*Unconnected/);
  assert.match(html, /Local Companion[^<]*Not linked/);
  assert.match(html, /TRUST: NOT LIVE TELEMETRY/);
  assert.doesNotMatch(html, /Shop-Floor Telemetry[^<]*Live</);
  assert.doesNotMatch(html, /Digital Thread[^<]*Verified live/i);
});

test('business UI catches bridge failure and renders a HOLD reason instead of throwing', async () => {
  const ui = await read('./factory-command-v5-business-ui.mjs');
  assert.match(ui, /try\{[\s\S]*readFactoryEnterpriseBi\(requestedPeriod\)/);
  assert.match(ui, /catch\{[\s\S]*Signed bridge unavailable, access denied or query not qualified/);
  assert.match(ui, /Physical telemetry','NOT CONNECTED'/);
  assert.match(ui, /Factory and AI execution remain UNVERIFIED/);
});

test('authorized DES simulation is pure and independent of live credentials', async () => {
  for (const file of ['./factory-twin-enhanced-des.mjs', './factory-twin-corrected-des.mjs', './factory-command-v5-workflow.mjs', './factory-command-v5-des-motion.mjs']) {
    const src = await read(file);
    assert.doesNotMatch(src, /\bfetch\s*\(/, `${file} must not fetch at runtime`);
    assert.doesNotMatch(src, /\/api\//, `${file} must not call an API path`);
  }
});
