-- Isolated fixture, never run against live tables.
begin;
create table vaos_private.digital_employees(id text primary key,status text,heartbeat_at timestamptz,updated_at timestamptz);
create table vaos_private.missions(id text primary key,status text);
create table vaos_private.work_packages(id text primary key,mission_id text,owner_agent_id text,status text,created_at timestamptz,updated_at timestamptz,action_type text);
create table vaos_private.agent_handoffs(id text primary key,mission_id text,work_package_id text,to_agent_id text,requested_job text,status text,version integer,verified_by_agent_id text,verified_at timestamptz,evidence_refs text[]);
create table vaos_private.handoff_work_evidence(evidence_id text,handoff_id text,author_agent_id text,action_type text,handoff_version integer,report jsonb,report_sha256 text,created_at timestamptz);
create table vaos_private.agent_handoff_events(handoff_id text,outcome text,by_agent_id text,created_at timestamptz,evidence_refs text[]);
create table vaos_private.digital_employee_activity_monitor(employee_id text primary key references vaos_private.digital_employees,observation text,checked_at timestamptz,last_proven_work_at timestamptz,work_package_id text,mission_id text,attention_required boolean);
insert into vaos_private.digital_employees values ('maker','ACTIVE',now()-interval '1 hour',now()),('orchestrator','ACTIVE',now()-interval '30 days',now()),('forged','ACTIVE',null,now()),('blocked','ACTIVE',null,now());
insert into vaos_private.missions values ('old-hold','HOLD'),('new-active','ACTIVE'),('daily','READY_FOR_CLOSURE'),('VAOS-QUAL-X','ACTIVE');
insert into vaos_private.work_packages values
 ('old','old-hold','maker','BLOCKED',now()-interval '30 days',now()-interval '30 days','TEST.READ'),
 ('ready','new-active','maker','READY',now(),now(),'TEST.READ'),
 ('finished','daily','maker','COMPLETED',now()-interval '2 hours',now(),'TEST.READ'),
 ('held','new-active','blocked','BLOCKED',now(),now(),'TEST.READ');
insert into vaos_private.agent_handoffs values ('h','daily','finished','maker','TEST.READ','COMPLETED',4,'orchestrator',now()-interval '30 minutes',array['e']),('f','daily','finished','maker','TEST.READ','COMPLETED',4,'forged',now()-interval '10 minutes',array['fake']),('q','VAOS-QUAL-X','finished','maker','TEST.READ','COMPLETED',4,'forged',now()-interval '5 minutes',array['q']);
insert into vaos_private.handoff_work_evidence values
 ('e','h','maker','TEST.READ',2,'{"status":"OBSERVED"}',encode(sha256(convert_to('{"status": "OBSERVED"}','UTF8')),'hex'),now()-interval '40 minutes'),
 ('fake','f','maker','TEST.READ',2,'{"status":"OBSERVED"}',repeat('0',64),now()-interval '20 minutes'),
 ('q','q','maker','TEST.READ',2,'{"status":"OBSERVED"}',encode(sha256(convert_to('{"status": "OBSERVED"}','UTF8')),'hex'),now()-interval '10 minutes');
insert into vaos_private.agent_handoff_events values ('h','VERIFY','orchestrator',now()-interval '30 minutes',array['REVIEWED:e']),('f','VERIFY','forged',now()-interval '10 minutes',array['REVIEWED:fake']),('q','VERIFY','forged',now()-interval '5 minutes',array['REVIEWED:q']);
\i supabase/migrations/20261202132500_workforce_monitor_current_scope_v2.sql
select vaos_private.refresh_digital_employee_activity_monitor();
do $$
begin
 if not exists(select 1 from vaos_private.digital_employee_activity_monitor where employee_id='maker' and observation='QUEUED' and work_package_id='ready' and held_work_count=1 and attention_required) then raise exception 'HELD_WORK_MASKED_CURRENT_ASSIGNMENT';end if;
 if not exists(select 1 from vaos_private.digital_employee_activity_monitor where employee_id='blocked' and observation='BLOCKED' and attention_required) then raise exception 'CURRENT_BLOCKER_HIDDEN';end if;
 if not exists(select 1 from vaos_private.digital_employees where id='orchestrator' and heartbeat_at=now()-interval '30 minutes') then raise exception 'CHECKER_PROOF_NOT_RECORDED';end if;
 if not exists(select 1 from vaos_private.digital_employees where id='forged' and heartbeat_at is null) then raise exception 'UNBOUND_OR_QUALIFICATION_REVIEW_ACCEPTED';end if;
 update vaos_private.work_packages set status='COMPLETED' where id='ready';
 perform vaos_private.refresh_digital_employee_activity_monitor();
 if not exists(select 1 from vaos_private.digital_employee_activity_monitor where employee_id='maker' and observation='IDLE' and work_package_id is null and held_work_count=1 and attention_required) then raise exception 'HELD_BACKLOG_LOST';end if;
 if not exists(select 1 from vaos_private.work_packages where id='old' and status='BLOCKED') then raise exception 'HISTORICAL_HOLD_MUTATED';end if;
 if has_function_privilege('service_role','vaos_private.refresh_digital_employee_activity_monitor()','EXECUTE') then raise exception 'MONITOR_RPC_ESCALATED';end if;
 raise notice 'Workforce current scope, held backlog, authentic checker activity and non-escalation PASS';
end $$;
rollback;
