import test from 'node:test';
import assert from 'node:assert/strict';
import {FACTORY_STANDARDS,ASSESSMENT_GATES,qualifyFactoryStandardEvidence,assessFactoryReadiness} from './factory-twin-standards.mjs';
test('industry baseline covers digital thread OT safety quality composite and bicycle release',()=>{
 for(const id of ['ISO-23247','IEC-62541','ISA-IEC-62443','ISO-12100','ISO-13849-1','ISO-10218','ISO-4210','ISO-9001'])
  assert.ok(FACTORY_STANDARDS.some(x=>x.id===id));
 assert.ok(FACTORY_STANDARDS.every(x=>x.reference&&x.scope&&x.owner&&x.status==='REFERENCE_ONLY'));
});
test('unverified evidence never certifies standards conformance',()=>{
 const r=qualifyFactoryStandardEvidence({standardId:'ISO-4210',evidenceId:'test-report-0001',approved:true});
 assert.equal(r.status,'HOLD');assert.equal(r.certified,false);
});
test('qualified evidence still only marks documented review, not certification',()=>{
 const r=qualifyFactoryStandardEvidence({standardId:'ISO-4210',evidenceId:'TEST-4210-001',reviewer:'Independent qualified lab',
  documentIntegrityVerified:true,scopeVerified:true,reviewApproved:true});
 assert.equal(r.status,'EVIDENCE_REVIEWED');assert.equal(r.certified,false);
});
test('all industrial safety gates stay held before actual equipment commissioning',()=>{
 const r=assessFactoryReadiness({riskAssessment:true,operatorTraining:true});
 assert.equal(r.status,'HOLD');assert.equal(r.physicalActuationEnabled,false);
 assert.ok(r.gates.some(x=>x.id==='machine-safety'&&x.status==='HOLD'));
 assert.ok(ASSESSMENT_GATES.some(x=>x.id==='composite-process'));
});
test('unknown standard and untrusted evidence are rejected',()=>{
 assert.equal(qualifyFactoryStandardEvidence({standardId:'UNKNOWN',evidenceId:'EVIDENCE-123456'}).status,'HOLD');
});
