import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const workflow=fs.readFileSync('.github/workflows/windmill-independent-operational-qualification.yml','utf8');
const script=fs.readFileSync('scripts/qualification/windmill-independent-live.mjs','utf8');
test('independent one-shot check is main only and source-run-pinned',()=>{
 assert.ok(workflow.includes("  push:\n    branches: [main]"));
 assert.ok(workflow.includes("      - '.github/workflows/windmill-independent-operational-qualification.yml'"));
 assert.ok(workflow.includes('45067331479'));
 assert.ok(workflow.includes("run-id: ${{ github.event_name == 'push' && '45067331479' || inputs.source_run_id }}"));
 assert.ok(workflow.includes("github.ref == 'refs/heads/main'"));
 assert.ok(script.includes('WINDMILL_INDEPENDENT_OWNER_REF'));
});
test('Windmill independent verifier remains GET-only with distinct secret',()=>{
 assert.ok(workflow.includes('WINDMILL_VERIFIER_READ_TOKEN'));
 assert.ok(workflow.includes('Independently verify Windmill job using GET only'));
 assert.ok(script.includes('verifyWindmillJobIndependently'));
 assert.equal(workflow.includes('WINDMILL_DISPATCH_TOKEN'),false);
 assert.equal(workflow.includes('WINDMILL_HOLD_CANCEL_TOKEN'),false);
});
