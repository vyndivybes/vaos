import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStartupInternalDraft,STARTUP_DRAFT_LATEST_KEY,startupDraftHistoryKey} from './startup-internal-draft.mjs';
import {buildStartupSupportBrief} from './startup-support-brief.mjs';
const observedAt='2026-11-23T01:00:00.000Z';
const report={
 schemaVersion:'VAOS_JARVIS_OPERATIONAL_WATCH_V1',observedAt,
 startupSupport:buildStartupSupportBrief({holds:['SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED'],agents:[{id:'engineering-configuration'}],observedAt}),
 holds:['SOURCE_AUTHORITY_NOT_INDEPENDENTLY_VERIFIED'],
 productionWriteAuthorized:false,fullyAutonomous:false,
};
test('founder-approved automatic internal drafts are bounded and substantive',()=>{
 const d=buildStartupInternalDraft(report);
 assert.equal(d.schemaVersion,'VAOS_INTERNAL_STARTUP_DRAFT_V1');
 assert.equal(d.mode,'INTERNAL_PREOPERATIONAL');
 assert.equal(d.classification,'INTERNAL_DRAFT');
 assert.equal(d.status,'PERSISTABLE_INTERNAL_DRAFT');
 assert.equal(d.autonomousInternalWritePolicyApproved,true);
 assert.equal(d.externalDispatchExecuted,false);
 assert.equal(d.purchaseCommitted,false);
 assert.equal(d.productionBusinessWriteExecuted,false);
 assert.equal(d.generatedAt,observedAt);
 assert.ok(d.drafts.length>=4);
 assert.ok(d.drafts.some(x=>x.code==='ENGINEERING_EVIDENCE_REGISTER'));
 assert.ok(d.drafts.some(x=>x.code==='CASH_RUNWAY_REVIEW'));
 assert.ok(d.drafts.some(x=>x.state==='AWAITING_FOUNDER_APPROVAL'&&x.effect==='EXTERNAL_COMMUNICATION'));
 assert.ok(d.drafts.some(x=>x.state==='AWAITING_FOUNDER_APPROVAL'&&x.effect==='PURCHASE_COMMITMENT'));
 assert.ok(d.drafts.every(x=>x.completed===false));
 assert.equal(JSON.stringify(d).includes('NEVER_EXPOSE'),false);
 assert.equal(STARTUP_DRAFT_LATEST_KEY,'runtime/startup-internal/drafts/latest.json');
 assert.equal(startupDraftHistoryKey(observedAt),'runtime/startup-internal/drafts/2026-11-23T01Z.json');
});
test('refuse unverified watch, unsanitized holds, invalid times, and false production write claims',()=>{
 for(const broken of [
  {...report,productionWriteAuthorized:true},
  {...report,fullyAutonomous:true},
  {...report,observedAt:'invalid'},
  {...report,holds:['BAD / SECRET=abc']},
  {...report,startupSupport:{...report.startupSupport,externalActionAuthorized:true}},
  {...report,startupSupport:{...report.startupSupport,productionWriteAuthorized:true}},
  {...report,holds:Array(51).fill('HOLD')}
 ])assert.throws(()=>buildStartupInternalDraft(broken),/STARTUP_DRAFT_SOURCE_INVALID/);
 assert.throws(()=>startupDraftHistoryKey('2026-11-23T01:20:00.000Z'),/STARTUP_DRAFT_HOUR_INVALID/);
});
