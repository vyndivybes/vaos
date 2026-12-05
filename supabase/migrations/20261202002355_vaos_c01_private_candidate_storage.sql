-- C01 private storage only; production runtime remains disabled.
-- No identity provisioning or implicit grants. A separately reviewed runtime
-- connection and real principal attestation are required before commissioning.
create table vaos_private.c01_signing_identities (
 agent_id text primary key references vaos_private.digital_employees(id) on delete restrict,
 principal_id text not null unique check (principal_id ~ '^[A-Za-z0-9._:-]{1,128}$'),
 assessment_id uuid not null references vaos_private.digital_employee_qualification_assessments(id) on delete restrict,
 public_key jsonb not null,
 key_status text not null check (key_status in ('ACTIVE','REVOKED')),
 valid_from timestamptz not null,
 valid_until timestamptz not null check (valid_until > valid_from),
 registration_evidence text not null check (length(registration_evidence) between 1 and 256),
 check ((jsonb_typeof(public_key)='object' and public_key->>'kty'='EC' and public_key->>'crv'='P-256'
  and public_key->>'x' ~ '^[A-Za-z0-9_-]{43}$' and public_key->>'y' ~ '^[A-Za-z0-9_-]{43}$'
  and (public_key - array['kty','crv','x','y'])='{}'::jsonb) is true),
 unique (public_key)
);
-- One reviewed metadata binding to the existing immutable handoff evidence.
-- This is not an independently certified source revision or source completeness.
create table vaos_private.c01_source_bindings (
 evidence_id text primary key references vaos_private.handoff_work_evidence(evidence_id) on delete restrict,
 source_scope text not null check (source_scope ~ '^[A-Za-z0-9._:-]{1,128}$'),
 source_revision text not null check (source_revision ~ '^[a-f0-9]{64}$'),
 observed_at timestamptz not null,
 review_evidence text not null check (length(review_evidence) between 1 and 256)
);
create table vaos_private.c01_reviewed_candidates (
 receipt_id text primary key check (receipt_id ~ '^[a-f0-9]{64}$'),
 mission_id text not null references vaos_private.missions(id) on delete restrict,
 work_package_id text not null references vaos_private.work_packages(id) on delete restrict,
 record jsonb not null,
 created_at timestamptz not null default now(),
 unique(mission_id,work_package_id),
 check ((record->>'receiptId'=receipt_id and record->>'missionId'=mission_id
  and record->>'workPackageId'=work_package_id and record->>'schemaVersion'='VAOS_C01C_CANDIDATE_V1'
  and record->'memoryPromotionAuthorized'='false'::jsonb and record->'businessActionAuthorized'='false'::jsonb
  and record->'sourceAuthorityVerified'='false'::jsonb) is true)
);
alter table vaos_private.c01_signing_identities enable row level security;
alter table vaos_private.c01_source_bindings enable row level security;
alter table vaos_private.c01_reviewed_candidates enable row level security;
revoke all on vaos_private.c01_signing_identities, vaos_private.c01_source_bindings, vaos_private.c01_reviewed_candidates from public, anon, authenticated, service_role;
