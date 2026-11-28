-- Keep the original append RPC available for existing Workers and rollback.
alter table vaos_private.founder_agent_drafts
 drop constraint founder_agent_drafts_provider_check,
 drop constraint founder_agent_drafts_model_check,
 add constraint founder_agent_drafts_provider_model_check check (
  (provider='cloudflare-workers-ai' and model='@cf/meta/llama-3.1-8b-instruct-fp8')
  or (provider='google-gemini' and model ~ '^gemini-3[.]6-flash(-[a-z0-9.-]{1,48})?$')
 );

create or replace function public.vaos_founder_chat_append_with_model(
 p_server_key text,p_message_id uuid,p_actor_email text,p_agent_id text,
 p_mission_id text,p_content text,p_source_hash text,p_evidence_refs text[],
 p_provider text,p_model text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_existing vaos_private.founder_agent_drafts%rowtype;
 v_source vaos_private.founder_inbox_messages%rowtype;
 v_claim vaos_private.founder_agent_draft_claims%rowtype;
 v_count integer;
begin
 perform vaos_private.assert_server_key(p_server_key);
 if p_actor_email <> 'shyamsundhar1982@gmail.com'
   or not coalesce(
    (p_provider='cloudflare-workers-ai' and p_model='@cf/meta/llama-3.1-8b-instruct-fp8')
    or (p_provider='google-gemini' and p_model ~ '^gemini-3[.]6-flash(-[a-z0-9.-]{1,48})?$'),
    false)
   or p_message_id is null or p_agent_id not in ('project','orchestrator')
   or p_mission_id !~ '^[a-zA-Z0-9][a-zA-Z0-9._:-]{3,95}$'
   or char_length(p_content) not between 10 and 1200
   or p_content ~ '[[:cntrl:]]'
   or p_source_hash !~ '^[a-f0-9]{64}$'
   or p_evidence_refs is null or cardinality(p_evidence_refs)>20
 then raise exception 'FOUNDER_CHAT_INVALID'; end if;
 select * into v_source from vaos_private.founder_inbox_messages
  where id=p_message_id and sender_email=p_actor_email
    and recipient_agent_id=p_agent_id and kind='REPORT_REQUEST'
    and status='RECORDED_NOT_ROUTED';
 if not found then raise exception 'FOUNDER_CHAT_SOURCE_UNVERIFIED'; end if;
 select * into v_claim from vaos_private.founder_agent_draft_claims
  where request_message_id=p_message_id and founder_email=p_actor_email
   and recipient_agent_id=p_agent_id and mission_id=p_mission_id;
 if not found then raise exception 'FOUNDER_CHAT_NOT_CLAIMED'; end if;
 perform pg_advisory_xact_lock(hashtext('FOUNDER_CHAT:'||p_message_id::text));
 select * into v_existing from vaos_private.founder_agent_drafts where request_message_id=p_message_id;
 if found then
  if v_existing.founder_email<>p_actor_email or v_existing.recipient_agent_id<>p_agent_id
     or v_existing.mission_id<>p_mission_id
  then return jsonb_build_object('outcome','IDEMPOTENCY_CONFLICT'); end if;
  return jsonb_build_object('outcome','REPLAY','reply',(
    public.vaos_founder_chat_get(p_server_key,p_message_id,p_actor_email,p_agent_id)->'reply'));
 end if;
 select count(*) into v_count from vaos_private.founder_agent_drafts
  where founder_email=p_actor_email and created_at>now()-interval '1 minute';
 if v_count>=3 then return jsonb_build_object('outcome','RATE_LIMITED'); end if;
 insert into vaos_private.founder_agent_drafts(
  request_message_id,founder_email,recipient_agent_id,mission_id,content,source_hash,evidence_refs,provider,model)
 values(p_message_id,p_actor_email,p_agent_id,p_mission_id,p_content,p_source_hash,p_evidence_refs,p_provider,p_model);
 return jsonb_build_object('outcome','RECORDED','reply',(
   public.vaos_founder_chat_get(p_server_key,p_message_id,p_actor_email,p_agent_id)->'reply'));
end; $$;

revoke all on function public.vaos_founder_chat_append_with_model(text,uuid,text,text,text,text,text,text[],text,text) from public,anon,authenticated;
grant execute on function public.vaos_founder_chat_append_with_model(text,uuid,text,text,text,text,text,text[],text,text) to service_role;

create or replace function public.vaos_founder_chat_append(
 p_server_key text,p_message_id uuid,p_actor_email text,p_agent_id text,
 p_mission_id text,p_content text,p_source_hash text,p_evidence_refs text[])
returns jsonb language sql security definer set search_path='' as $$
 select public.vaos_founder_chat_append_with_model(
   p_server_key,p_message_id,p_actor_email,p_agent_id,p_mission_id,p_content,
   p_source_hash,p_evidence_refs,'cloudflare-workers-ai','@cf/meta/llama-3.1-8b-instruct-fp8');
$$;
