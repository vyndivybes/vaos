import {createKnowledgeExchangePersistence} from '../../intelligence/knowledge-exchange-persistence.mjs';
import {createKnowledgeExchangeScopeLoader,C01_DEPARTMENT_READ_ACTIONS} from '../../intelligence/knowledge-exchange-scope.mjs';

// Direct SQL connection only: a server-owned adapter must supply a true
// transaction with SERIALIZABLE isolation and rollback on throw. Independent
// Supabase REST calls cannot satisfy this contract. No default connection.
const SCOPE_SQL=`select
 jsonb_build_object('id',m.id,'status',m.status) as mission,
 jsonb_build_object('id',w.id,'missionId',w.mission_id,'status',w.status,'ownerAgentId',w.owner_agent_id,
 'verifierAgentIds',w.verifier_agent_ids,'minimumQualificationLevel',w.minimum_qualification_level,
 'authority',w.authority,'actionType',w.action_type,'executionMode',w.execution_mode,'humanApprovalRequired',w.human_approval_required) as work,
 jsonb_build_object('id',h.id,'missionId',h.mission_id,'workPackageId',h.work_package_id,
 'ownerAgentId',h.to_agent_id,'checkerAgentId',h.verified_by_agent_id,'status',h.status,'version',h.version) as handoff,
 e.handoff_id,e.handoff_version,e.author_agent_id,e.report_sha256,e.report,s.source_scope,s.source_revision,s.observed_at
 from vaos_private.work_packages w
 join vaos_private.missions m on m.id=w.mission_id
 join vaos_private.agent_handoffs h on h.work_package_id=w.id and h.mission_id=m.id
 join vaos_private.handoff_work_evidence e on e.handoff_id=h.id and e.handoff_version=h.version-2
 join vaos_private.c01_source_bindings s on s.evidence_id=e.evidence_id
 where m.id=$1 and w.id=$2 and h.status='COMPLETED' and h.verified_at is not null
 and w.execution_mode='ANALYSE' and (w.authority between 0 and 2 or (w.authority=5 and w.action_type=any($3::text[])))
 and w.human_approval_required=false and h.requested_job=w.action_type and e.action_type=w.action_type
 and e.evidence_id=any(h.evidence_refs) and ('REVIEWED:'||e.evidence_id)=any(h.evidence_refs)
 for update of w for share of m,h,e,s`;
const IDENTITY_SQL=`select i.agent_id,i.principal_id,i.public_key,i.key_status,i.valid_from,i.valid_until,
 d.status,d.qualification_level,a.status as assessment_status,a.target_level as assessment_level
 from vaos_private.c01_signing_identities i
 join vaos_private.digital_employees d on d.id=i.agent_id
 join vaos_private.digital_employee_qualification_assessments a on a.id=i.assessment_id and a.employee_id=d.id
 where i.agent_id=any($1::text[]) and not exists (
 select 1 from vaos_private.digital_employee_qualification_assessments newer
 where newer.employee_id=d.id and (newer.assessed_at,newer.id)>(a.assessed_at,a.id))
 for share of i,d,a`;
const iso=x=>new Date(x).toISOString();
async function readSnapshot(tx,{missionId,workPackageId}){
 const {rows}=await tx.query(SCOPE_SQL,[missionId,workPackageId,C01_DEPARTMENT_READ_ACTIONS]);
 if(rows.length!==1)return null;
 const r=rows[0];
 const identities=(await tx.query(IDENTITY_SQL,[[r.work.ownerAgentId,r.handoff.checkerAgentId]])).rows.map(x=>({agentId:x.agent_id,principalId:x.principal_id,publicKey:x.public_key,keyStatus:x.key_status,keyValidFrom:iso(x.valid_from),keyValidUntil:iso(x.valid_until),status:x.status,qualificationLevel:x.qualification_level,assessmentStatus:x.assessment_status,assessmentLevel:x.assessment_level}));
 return {mission:r.mission,work:r.work,handoff:r.handoff,evidence:{handoffId:r.handoff_id,handoffVersion:r.handoff_version,authorAgentId:r.author_agent_id,reportSha256:r.report_sha256,report:r.report,sourceScope:r.source_scope,sourceRevision:r.source_revision,observedAt:iso(r.observed_at)},identities};
}
async function insertOrRead(tx,c){
 const values=[c.receiptId,c.missionId,c.workPackageId,JSON.stringify(c)];
 const inserted=(await tx.query(`insert into vaos_private.c01_reviewed_candidates(receipt_id,mission_id,work_package_id,record) values($1,$2,$3,$4::jsonb) on conflict(mission_id,work_package_id) do nothing returning record`,values)).rows;
 if(inserted.length===1)return {inserted:true,record:inserted[0].record};
 const existing=(await tx.query('select record from vaos_private.c01_reviewed_candidates where mission_id=$1 and work_package_id=$2 for share',[c.missionId,c.workPackageId])).rows;
 if(existing.length!==1)throw Error('C01_RECEIPT_READBACK_HOLD');
 return {inserted:false,record:existing[0].record};
}
export function createPostgresKnowledgeExchangePersistence({withSqlTransaction,now=()=>Date.now()}={}){
 const withTransaction=typeof withSqlTransaction==='function'?fn=>withSqlTransaction(async tx=>{
  if(typeof tx?.query!=='function')throw Error('C01_SQL_UNAVAILABLE');
  await tx.query('set transaction isolation level serializable');
  return fn({loadScope:createKnowledgeExchangeScopeLoader({now,readAuthoritySnapshot:ids=>readSnapshot(tx,ids)}),insertOrRead:c=>insertOrRead(tx,c)});
 }):undefined;
 return createKnowledgeExchangePersistence({withTransaction,now});
}
