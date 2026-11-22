import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStartupSupportBrief} from './startup-support-brief.mjs';
test('automated startup support prioritizes internal work without granting real-world effects',()=>{
  const report=buildStartupSupportBrief({holds:['SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED','HEARTBEAT_EVIDENCE_STALE'],
    agents:[{id:'commercial'},{id:'engineering-configuration'}],observedAt:'2026-11-23T00:00:00.000Z'});
  assert.equal(report.mode,'INTERNAL_PREOPERATIONAL');
  assert.equal(report.company,'Vāyú Shastr Pvt Ltd');
  assert.equal(report.autonomousInternalSupportAllowed,true);
  assert.equal(report.productionWriteAuthorized,false);
  assert.equal(report.externalActionAuthorized,false);
  assert.equal(report.claimedTasksCompleted,0);
  assert.ok(report.nextActions.length>=3);
  assert.ok(report.nextActions.every(x=>x.effect==='PREPARE_ONLY'&&x.completed===false));
  assert.ok(report.nextActions.some(x=>x.code==='CLASSIFY_SIMULATION_BASELINE'));
});
test('a watch with no detected holds still cannot invent business source certification',()=>{
  const r=buildStartupSupportBrief({holds:[],agents:[],observedAt:'2026-11-23T00:00:00.000Z'});
  assert.equal(r.productionWriteAuthorized,false);
  assert.equal(r.businessSourceCertified,false);
  assert.equal(r.claimedTasksCompleted,0);
});
test('invalid watch evidence fails closed',()=>{
  assert.throws(()=>buildStartupSupportBrief({holds:['BAD'],observedAt:'invalid'}),/STARTUP_SUPPORT_INPUT_INVALID/);
  assert.throws(()=>buildStartupSupportBrief({holds:'none',agents:[],observedAt:'2026-11-23T00:00:00Z'}),/STARTUP_SUPPORT_INPUT_INVALID/);
});
