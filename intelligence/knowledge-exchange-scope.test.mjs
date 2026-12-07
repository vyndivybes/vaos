import test from 'node:test';
import assert from 'node:assert/strict';
import { createKnowledgeExchangeScopeLoader } from './knowledge-exchange-scope.mjs';
const now=Date.parse('2026-12-02T00:00:00.000Z');
const ids={missionId:'m1',workPackageId:'w1'};
function fixture(){return {mission:{id:'m1',status:'ACTIVE'},work:{id:'w1',missionId:'m1',ownerAgentId:'inventory',verifierAgentIds:['qa'],minimumQualificationLevel:3,authority:1,humanApprovalRequired:false,status:'COMPLETED'},handoff:{id:'h1',missionId:'m1',workPackageId:'w1',ownerAgentId:'inventory',checkerAgentId:'qa',status:'COMPLETED',version:4},evidence:{handoffId:'h1',handoffVersion:2,authorAgentId:'inventory',sourceScope:'inventory:review',sourceRevision:'a'.repeat(64),reportSha256:'b'.repeat(64),observedAt:new Date(now).toISOString()},identities:[{agentId:'inventory',principalId:'p1',status:'ACTIVE',qualificationLevel:3,assessmentStatus:'PASS',assessmentLevel:3,keyStatus:'ACTIVE',keyValidFrom:'2026-12-01T00:00:00.000Z',keyValidUntil:'2026-12-03T00:00:00.000Z',publicKey:{kty:'EC',crv:'P-256',x:'x1',y:'y1'}},{agentId:'qa',principalId:'p2',status:'ACTIVE',qualificationLevel:3,assessmentStatus:'PASS',assessmentLevel:3,keyStatus:'ACTIVE',keyValidFrom:'2026-12-01T00:00:00.000Z',keyValidUntil:'2026-12-03T00:00:00.000Z',publicKey:{kty:'EC',crv:'P-256',x:'x2',y:'y2'}}]};}
const load=(f)=>createKnowledgeExchangeScopeLoader({readAuthoritySnapshot:async()=>f,now:()=>now})(ids);
test('trusted snapshot yields bounded owner/checker scope',async()=>{const r=await load(fixture());assert.equal(r.owner.agentId,'inventory');assert.equal(r.reviewer.agentId,'qa');assert.equal(r.reportSha256,'b'.repeat(64));assert.equal('identities' in r,false);});
for(const [name,mutate] of [['wrong mission',f=>f.work.missionId='m2'],['held mission',f=>f.mission.status='HOLD'],['unauthorized checker',f=>f.work.verifierAgentIds=['risk']],['uncompleted handoff',f=>f.handoff.status='SUBMITTED'],['unbound report',f=>f.evidence.handoffId='h2'],['wrong author',f=>f.evidence.authorAgentId='risk'],['wrong evidence version',f=>f.evidence.handoffVersion=1],['inactive agent',f=>f.identities[0].status='RESTRICTED'],['missing qualification',f=>f.identities[0].assessmentStatus='FAIL'],['insufficient checker qualification',f=>f.identities[1].assessmentLevel=2],['revoked key',f=>f.identities[0].keyStatus='REVOKED'],['expired key',f=>f.identities[1].keyValidUntil='2026-12-01T00:00:00.000Z'],['duplicate identity',f=>f.identities.push(f.identities[0])],['shared principal',f=>f.identities[1].principalId='p1'],['effectful work',f=>f.work.authority=4],['approval-required work',f=>f.work.humanApprovalRequired=true]])test(name+' holds',async()=>{const f=fixture();mutate(f);assert.equal(await load(f),null);});
test('unavailable reader fails closed',async()=>{assert.equal(await createKnowledgeExchangeScopeLoader()(ids),null);});
test('caller cannot supply authority fields',async()=>{const gate=createKnowledgeExchangeScopeLoader({readAuthoritySnapshot:async()=>fixture(),now:()=>now});assert.equal(await gate({...ids,owner:'inventory'}),null);});

// Exact canonical read-only routes; fixture independently defines owner/checker and source authority.
const departmentalCases=[
 ['COMMERCIAL.OBSERVE_PIPELINE','commercial','orchestrator',2,'listSalesOrders',[]],
 ['PROCUREMENT.OBSERVE_SHORTAGE','procurement','inventory',3,'getConfiguredDemandShortages',['inventory']],
 ['PROCUREMENT.OBSERVE_OPEN_POS','procurement','inventory',3,'listOpenPurchaseOrders',['inventory']],
 ['INVENTORY.OBSERVE_STOCK','inventory','orchestrator',3,'getAuthoritativeInventory',[]],
 ['PRODUCTION.OBSERVE_WIP','production','orchestrator',3,'getProductionJobCards',[]],
 ['MAINTENANCE.OBSERVE_ASSET','maintenance','orchestrator',3,'getAssetMaintenanceState',[]],
 ['FINANCE.OBSERVE_LEDGER','finance','orchestrator',4,'getAccountingWorkbench',[]],
 ['PEOPLE.OBSERVE_WORKFORCE','people','orchestrator',3,'listPeopleOfficeAuthority',[]],
 ['ENGINEERING.OBSERVE_CONFIGURATION','engineering-configuration','vibpe',4,'getEngineeringChangeControlState',['vibpe']],
];
function departmentFixture([actionType,ownerAgentId,checkerAgentId,q,sourceAuthority,verifierAgentIds]=departmentalCases[1]){
 const f=fixture();
 Object.assign(f.work,{actionType,ownerAgentId,authority:5,executionMode:'ANALYSE',minimumQualificationLevel:q,verifierAgentIds:[...verifierAgentIds]});
 Object.assign(f.handoff,{ownerAgentId,checkerAgentId});
 Object.assign(f.evidence,{authorAgentId:ownerAgentId,report:{schemaVersion:'vaos.read-only-mission-audit.v1',kind:'READ_ONLY_MISSION_AUDIT',actionType,workPackageId:'w1',scope:'BOUNDED_VYNDI_READ_RECEIPT_ONLY',findings:['BOUNDED_SELECTED_RECORDS:0'],sourceSystem:'VYNDI_OS',sourceAuthority,recordsObserved:0,gatewayReceivedAt:new Date(now).toISOString(),requestNonce:'a'.repeat(32),requestBodySha256:'b'.repeat(64),sourceRevisionVerified:false,sourceCompletenessVerified:false,businessEffectsExecuted:false,engineeringReleaseGranted:false}});
 for(const [i,agentId] of [ownerAgentId,checkerAgentId].entries())Object.assign(f.identities[i],{agentId,qualificationLevel:q,assessmentLevel:q});
 return f;
}
for(const c of departmentalCases)test('L5 bounded read candidate: '+c[0],async()=>{const r=await load(departmentFixture(c));assert.equal(r?.owner.agentId,c[1]);assert.equal(r?.reviewer.agentId,c[2]);});
for(const [name,mutate] of [
 ['mutation action',f=>{f.work.actionType='PROCUREMENT.CREATE_PO';f.evidence.report.actionType=f.work.actionType;}],
 ['unknown read-looking action',f=>{f.work.actionType='PROCUREMENT.OBSERVE_UNKNOWN';f.evidence.report.actionType=f.work.actionType;}],
 ['governed execution',f=>f.work.executionMode='GOVERNED_EXECUTION'],
 ['owner mismatch',f=>{f.work.ownerAgentId='commercial';f.handoff.ownerAgentId='commercial';f.evidence.authorAgentId='commercial';f.identities[0].agentId='commercial';}],
 ['changed checker contract',f=>{f.work.verifierAgentIds=['qa'];f.handoff.checkerAgentId='qa';f.identities[1].agentId='qa';}],
 ['missing checker floor',f=>{f.identities[1].qualificationLevel=2;f.identities[1].assessmentLevel=2;}],
 ['downgraded minimum qualification',f=>f.work.minimumQualificationLevel=2],
 ['unqualified source authority',f=>f.evidence.report.sourceAuthority='untrusted'],
 ['business effect claim',f=>f.evidence.report.businessEffectsExecuted=true],
 ['source promotion claim',f=>f.evidence.report.sourceRevisionVerified=true],
 ['extra raw data',f=>f.evidence.report.records=[]],
 ['receipt absent',f=>delete f.evidence.report],
 ['invalid count',f=>f.evidence.report.recordsObserved=101],
 ['wrong package binding',f=>f.evidence.report.workPackageId='w2'],
 ['false findings',f=>f.evidence.report.findings=['BOUNDED_SELECTED_RECORDS:1']],
])test('L5 '+name+' holds',async()=>{const f=departmentFixture();mutate(f);assert.equal(await load(f),null);});
