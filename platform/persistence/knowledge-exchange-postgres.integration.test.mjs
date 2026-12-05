import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createPostgresKnowledgeExchangePersistence} from './knowledge-exchange-postgres.mjs';

const now=Date.parse('2026-12-02T00:00:00.000Z');
const observedAt=new Date(now).toISOString();
const reportSha256='b'.repeat(64),sourceRevision='a'.repeat(64);
const claim={missionId:'m1',workPackageId:'w1',sourceScope:'inventory:review',sourceRevision,reportSha256,observedAt};
async function key(agentId,principalId){
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const {kty,crv,x,y}=await crypto.subtle.exportKey('jwk',pair.publicKey);
 return {agentId,principalId,publicKey:{kty,crv,x,y},privateKey:pair.privateKey};
}
async function sign(role,who){return Buffer.from(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},who.privateKey,new TextEncoder().encode(JSON.stringify(['VAOS_C01_V1',role,who.agentId,who.principalId,...Object.values(claim)])))).toString('hex');}
// Deliberately minimal disposable projection of the actual canonical column contract.
const base=`create role anon; create role authenticated; create role service_role;
create schema vaos_private;
create table vaos_private.digital_employees(id text primary key,status text,qualification_level smallint);
create table vaos_private.digital_employee_qualification_assessments(id uuid primary key,employee_id text references vaos_private.digital_employees(id),status text,target_level smallint,assessed_at timestamptz);
create table vaos_private.missions(id text primary key,status text);
create table vaos_private.work_packages(id text primary key,mission_id text,action_type text,owner_agent_id text,verifier_agent_ids text[],authority smallint,execution_mode text,human_approval_required boolean,minimum_qualification_level smallint,status text);
create table vaos_private.agent_handoffs(id text primary key,mission_id text,work_package_id text,to_agent_id text,verified_by_agent_id text,requested_job text,status text,version integer,verified_at timestamptz,evidence_refs text[]);
create table vaos_private.handoff_work_evidence(evidence_id text primary key,handoff_id text,handoff_version integer,author_agent_id text,action_type text,report_sha256 text,report jsonb);
insert into vaos_private.digital_employees values ('inventory','ACTIVE',3),('qa','ACTIVE',3);
insert into vaos_private.digital_employee_qualification_assessments values ('00000000-0000-4000-8000-000000000001','inventory','PASS',3,'2026-12-01'),('00000000-0000-4000-8000-000000000002','qa','PASS',3,'2026-12-01');
insert into vaos_private.missions values ('m1','ACTIVE');
insert into vaos_private.work_packages values ('w1','m1','INVENTORY.OBSERVE_STOCK','inventory',array['qa'],1,'ANALYSE',false,3,'COMPLETED');
insert into vaos_private.agent_handoffs values ('h1','m1','w1','inventory','qa','INVENTORY.OBSERVE_STOCK','COMPLETED',4,'2026-12-02',array['e1','REVIEWED:e1']);
insert into vaos_private.handoff_work_evidence values ('e1','h1',2,'inventory','INVENTORY.OBSERVE_STOCK','${reportSha256}',null);`;
for(const authority of [1,5])test('isolated Postgres transaction, signed candidate, replay and revocation L'+authority,async()=>{
 const db=new PGlite();
 try{
  await db.exec(authority===5?base.replaceAll("'qa'","'orchestrator'").replace("array['orchestrator'],1,","array[]::text[],5,"):base);
  await db.exec(await readFile(new URL('./sql/knowledge-exchange-candidate.sql',import.meta.url),'utf8'));
  const [owner,checker]=await Promise.all([key('inventory','p1'),key(authority===5?'orchestrator':'qa','p2')]);
  const signed={...claim,ownerSignature:await sign('OWNER',owner),reviewerSignature:await sign('CHECKER',checker)};
  const gate=()=>createPostgresKnowledgeExchangePersistence({now:()=>now,withSqlTransaction:fn=>db.transaction(fn)});
  assert.equal((await gate()(signed)).status,'HOLD'); // no principals or reviewed source binding
  for(const [who,n] of [[owner,1],[checker,2]])await db.query(`insert into vaos_private.c01_signing_identities(agent_id,principal_id,assessment_id,public_key,key_status,valid_from,valid_until,registration_evidence) values($1,$2,$3,$4::jsonb,'ACTIVE','2026-12-01','2026-12-03','isolated-fixture-only')`,[who.agentId,who.principalId,'00000000-0000-4000-8000-00000000000'+n,JSON.stringify(who.publicKey)]);
  await db.query(`insert into vaos_private.c01_source_bindings values ('e1',$1,$2,$3,'isolated-fixture-only')`,[claim.sourceScope,sourceRevision,observedAt]);
  if(authority===5){
   const report={schemaVersion:'vaos.read-only-mission-audit.v1',kind:'READ_ONLY_MISSION_AUDIT',actionType:'INVENTORY.OBSERVE_STOCK',workPackageId:'w1',scope:'BOUNDED_VYNDI_READ_RECEIPT_ONLY',findings:['BOUNDED_SELECTED_RECORDS:0'],sourceSystem:'VYNDI_OS',sourceAuthority:'getAuthoritativeInventory',recordsObserved:0,gatewayReceivedAt:observedAt,requestNonce:'a'.repeat(32),requestBodySha256:'b'.repeat(64),sourceRevisionVerified:false,sourceCompletenessVerified:false,businessEffectsExecuted:false,engineeringReleaseGranted:false};
   assert.equal((await gate()(signed)).status,'HOLD');
   await db.query('update vaos_private.handoff_work_evidence set report=$1::jsonb',[JSON.stringify({...report,businessEffectsExecuted:true})]);
   assert.equal((await gate()(signed)).status,'HOLD');
   await db.query('update vaos_private.handoff_work_evidence set report=$1::jsonb',[JSON.stringify(report)]);
  }
  assert.equal((await gate()({...signed,reportSha256:'c'.repeat(64)})).status,'HOLD');
  const first=await gate()(signed);assert.equal(first.status,'RECORDED_CANDIDATE');
  assert.equal(first.memoryPromotionAuthorized,false);
  assert.equal((await gate()(signed)).status,'REPLAY');
  const rows=(await db.query('select record from vaos_private.c01_reviewed_candidates')).rows;
  assert.equal(rows.length,1);assert.equal(rows[0].record.receiptId,first.receiptId);
  assert.equal(rows[0].record.sourceAuthorityVerified,false);
  await db.exec("update vaos_private.c01_signing_identities set key_status='REVOKED' where agent_id='"+checker.agentId+"'");
  assert.equal((await gate()(signed)).status,'HOLD');
  await db.exec("update vaos_private.c01_signing_identities set key_status='ACTIVE' where agent_id='"+checker.agentId+"'");
  await db.exec("insert into vaos_private.digital_employee_qualification_assessments values ('00000000-0000-4000-8000-000000000003','"+checker.agentId+"','FAIL',3,'2026-12-02')");
  assert.equal((await gate()(signed)).status,'HOLD');
  await db.exec('set role anon');
  await assert.rejects(db.query('select record from vaos_private.c01_reviewed_candidates'),/permission denied/i);
  await db.exec('reset role');
 }finally{await db.close();}
});
