import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  CANONICAL_DIGITAL_EMPLOYEES,
  buildEnterpriseBiUrl,
} from '../apps/web/v3.mjs';

test('Defect 1: buildEnterpriseBiUrl includes mandatory from and to ISO dates', () => {
  const url = buildEnterpriseBiUrl(new Date('2026-12-07T00:00:00Z'));
  assert.match(url, /^\/api\/enterprise-bi\?from=\d{4}-\d{2}-\d{2}&to=2026-12-07$/);
});

test('Defect 8: CANONICAL_DIGITAL_EMPLOYEES lists all 16 canonical digital employees', () => {
  assert.equal(CANONICAL_DIGITAL_EMPLOYEES.length, 16);
  assert.ok(CANONICAL_DIGITAL_EMPLOYEES.includes('orchestrator'));
  assert.ok(CANONICAL_DIGITAL_EMPLOYEES.includes('commercial'));
});

test('Defects 2, 7, 9, 11, 12: v3.html has zero hardcoded revenue, zero iframes, 300/mo benchmark, Academy, and separated approvals', () => {
  const html = fs.readFileSync(new URL('../apps/web/v3.html', import.meta.url), 'utf8');
  assert.ok(!html.includes('14.8 Cr'), 'Hardcoded financial claim must be removed');
  assert.ok(!html.includes('<iframe'), 'Obsolete iframe handler must be removed');
  assert.ok(!html.includes('workspace-classic'), 'Stale workspace-classic reference must be removed');
  assert.ok(html.includes('300 bicycles/mo'), 'Approved 300 saleable bicycles/month benchmark must be present');
  assert.ok(html.includes('Intelligent Academy'), 'Intelligent Academy integration must be present');
  assert.ok(html.includes('Business Approvals') && html.includes('Simulation Scenario Approval'), 'Business and simulation approvals must be separated');
});
