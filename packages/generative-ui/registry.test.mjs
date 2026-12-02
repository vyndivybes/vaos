import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GENERATIVE_UI_SCHEMA,
  APPROVED_COMPONENTS,
  validateGenerativeSpec,
} from './registry.mjs';

test('validateGenerativeSpec admits valid schema-bounded specs and deep-freezes output', () => {
  const spec = validateGenerativeSpec({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: 'kpi-strip',
    provenance: 'SCENARIO',
    title: '18-Month Runway Projection',
    actionAuthorized: false,
    items: [
      { label: 'P50 Ending Cash', value: 1250000, unit: 'INR', lower: 450000, upper: 2100000 },
    ],
  });
  assert.equal(Object.isFrozen(spec), true);
  assert.equal(Object.isFrozen(spec.items[0]), true);
  assert.equal(spec.actionAuthorized, false);
  assert.equal(APPROVED_COMPONENTS.length, 8);
});

test('validateGenerativeSpec rejects unapproved components, XSS/eval payloads, and missing sourceRef on OBSERVED', () => {
  assert.throws(() => validateGenerativeSpec({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: 'custom-script',
    provenance: 'SCENARIO',
    title: 'Bad',
    actionAuthorized: false,
  }), /GENERATIVE_UI_COMPONENT_UNAPPROVED/);

  assert.throws(() => validateGenerativeSpec({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: 'hold-banner',
    provenance: 'HOLD',
    title: '<script>alert(1)</script>',
    actionAuthorized: false,
  }), /GENERATIVE_UI_TEXT_UNSAFE/);

  assert.throws(() => validateGenerativeSpec({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: 'kpi-strip',
    provenance: 'OBSERVED',
    title: 'Missing source',
    actionAuthorized: false,
    items: [{ label: 'Orders', value: 5 }],
  }), /GENERATIVE_UI_SOURCE_REF_REQUIRED/);
});

test('approval-card enforces approvalRequired=true and executed=false', () => {
  assert.throws(() => validateGenerativeSpec({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: 'approval-card',
    provenance: 'HOLD',
    title: 'PO Draft',
    actionAuthorized: false,
    approval: { actionType: 'PROCUREMENT.CREATE_PO', summary: 'Order Toray T700S', approvalRequired: true, executed: true },
  }), /GENERATIVE_UI_APPROVAL_BYPASS_DENIED/);

  const valid = validateGenerativeSpec({
    schemaVersion: GENERATIVE_UI_SCHEMA,
    component: 'approval-card',
    provenance: 'HOLD',
    title: 'PO Draft',
    actionAuthorized: false,
    approval: { actionType: 'PROCUREMENT.CREATE_PO', summary: 'Order Toray T700S', approvalRequired: true, executed: false },
  });
  assert.equal(valid.approval.executed, false);
  assert.equal(valid.actionAuthorized, false);
});
