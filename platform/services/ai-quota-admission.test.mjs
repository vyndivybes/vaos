import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createAiQuotaAdmission } from './ai-quota-admission.mjs';
import { createAiModelGateway } from './ai-model-gateway.mjs';

const SERVER_KEY = 'synthetic-server-key';
const migration = await readFile(
  new URL('../../supabase/migrations/20261130090000_ai_quota_admission_v1.sql', import.meta.url),
  'utf8',
);

async function database() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema if not exists vaos_private;
    create or replace function vaos_private.assert_server_key(p_server_key text)
    returns void language plpgsql as $$
    begin
      if p_server_key is distinct from '${SERVER_KEY}' then
        raise exception 'VAOS_SERVER_KEY_INVALID';
      end if;
    end $$;
  `);
  await db.exec(migration);
  return db;
}

function claim(db, {
  tenantId = 'tenant-a', userId = 'founder@vaos.test', providerId = 'free-a',
  operation = 'generation', units = 1,
  tenantDaily = 100, userDaily = 100, providerDaily = 2, operationDaily = 100,
} = {}) {
  return db.query(
    `select public.vaos_ai_quota_claim($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) as result`,
    [SERVER_KEY, tenantId, userId, providerId, operation, units,
      tenantDaily, userDaily, providerDaily, operationDaily],
  ).then(row => row.rows[0].result);
}

test('ten concurrent SQL admissions against a provider limit of two admit exactly two', async () => {
  const db = await database();
  try {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => claim(db)),
    );
    const admitted = results.filter(result => result.admitted === true);
    const rejected = results.filter(result => result.admitted === false);
    assert.equal(admitted.length, 2);
    assert.equal(rejected.length, 8);
    assert.ok(rejected.every(result => result.reason === 'PROVIDER_LIMIT'));
    const counter = await db.query(
      `select units from vaos_private.ai_quota_counters
       where scope='provider' and scope_id='free-a'`,
    );
    assert.equal(Number(counter.rows[0].units), 2);
    const remaining = await db.query(
      `select units from vaos_private.ai_quota_counters
       where scope='tenant' and scope_id='tenant-a'`,
    );
    assert.equal(Number(remaining.rows[0].units), 2);
  } finally {
    await db.close();
  }
});

test('a rejected admission does not increment any of the four scopes', async () => {
  const db = await database();
  try {
    assert.equal((await claim(db, { providerDaily: 1 })).admitted, true);
    const rejected = await claim(db, { providerDaily: 1 });
    assert.equal(rejected.admitted, false);
    const rows = await db.query(
      `select scope, units from vaos_private.ai_quota_counters order by scope`,
    );
    assert.deepEqual(rows.rows.map(row => [row.scope, Number(row.units)]), [
      ['operation', 1], ['provider', 1], ['tenant', 1], ['user', 1],
    ]);
  } finally {
    await db.close();
  }
});

test('invalid server key is rejected by the durable RPC', async () => {
  const db = await database();
  try {
    await assert.rejects(
      db.query(`select public.vaos_ai_quota_claim($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        ['wrong', 'tenant-a', 'user', 'free-a', 'generation', 1, 1, 1, 1, 1]),
      /VAOS_SERVER_KEY_INVALID/,
    );
  } finally {
    await db.close();
  }
});

test('unavailable store fails closed without provider inference', async () => {
  let calls = 0;
  const gateway = createAiModelGateway({
    providers: [{
      providerId: 'free-a',
      models: ['free-model'],
      operations: ['generation'],
      authorized: true,
      freeTierEligible: true,
      cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
      retrySafe: false,
      async generate() { calls += 1; return { output: { response: 'unexpected' } }; },
    }],
    zeroCostEvidence: [{
      schemaVersion: 'vaos.provider-qualification.zero-cost.v1',
      providerId: 'free-a', capability: 'ai.inference', checkId: 'ai-zero-cost-billing',
      outcome: 'pass', evidenceClass: 'synthetic',
      billing: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0, paidFallback: false },
      authorityRef: 'qualification:synthetic', evidenceRefs: ['qualification:synthetic:free-a'],
      recordedAt: '2026-11-01T00:00:00.000Z', validUntil: '2027-11-01T00:00:00.000Z',
    }],
    allowSyntheticZeroCostEvidence: true,
    quota: createAiQuotaAdmission({
      store: { async claim() { throw new Error('durable store offline'); } },
      now: () => new Date('2026-11-30T00:00:00.000Z'),
    }),
  });
  const result = await gateway.generate({
    operation: 'generation', prompt: 'bounded synthetic prompt', model: 'free-model',
    tenantId: 'tenant-a', userId: 'founder@vaos.test',
  });
  assert.equal(result.ok, false);
  assert.equal(result.code, 'QUOTA_UNAVAILABLE');
  assert.equal(calls, 0);
});

test('ten concurrent gateway requests with quota two make exactly two provider calls', async () => {
  let calls = 0;
  let admitted = 0;
  const admittedUser = new Set();
  const gateway = createAiModelGateway({
    providers: [{
      providerId: 'free-a',
      models: ['free-model'],
      operations: ['generation'],
      authorized: true,
      freeTierEligible: true,
      cost: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0 },
      retrySafe: false,
      async generate() {
        calls += 1;
        return { output: { response: 'ok' }, model: 'free-model' };
      },
    }],
    zeroCostEvidence: [{
      schemaVersion: 'vaos.provider-qualification.zero-cost.v1',
      providerId: 'free-a', capability: 'ai.inference', checkId: 'ai-zero-cost-billing',
      outcome: 'pass', evidenceClass: 'synthetic',
      billing: { tier: 'free', inputPerMillionUsd: 0, outputPerMillionUsd: 0, paidFallback: false },
      authorityRef: 'qualification:synthetic', evidenceRefs: ['qualification:synthetic:free-a'],
      recordedAt: '2026-11-01T00:00:00.000Z', validUntil: '2027-11-01T00:00:00.000Z',
    }],
    allowSyntheticZeroCostEvidence: true,
    quota: {
      async claim({ userId }) {
        if (admitted >= 2 || admittedUser.has(userId)) {
          if (admitted >= 2) return { allowed: false, remaining: 0 };
        }
        admitted += 1;
        admittedUser.add(userId);
        return { allowed: true, remaining: 2 - admitted };
      },
    },
    maxConcurrentCalls: 4,
    maxQueuedCalls: 16,
    now: () => new Date('2026-11-30T00:00:00.000Z'),
  });
  const results = await Promise.all(Array.from({ length: 10 }, (_, index) => gateway.generate({
    operation: 'generation',
    prompt: 'bounded synthetic prompt',
    model: 'free-model',
    tenantId: 'tenant-a',
    userId: 'user-' + index,
  })));
  assert.equal(results.filter(result => result.ok).length, 2);
  assert.equal(results.filter(result => result.code === 'QUOTA_EXHAUSTED').length, 8);
  assert.equal(calls, 2);
});

test('H4 Cloudflare modalities share a durable provider quota', async () => {
  const db = await database();

  try {
    const quota = createAiQuotaAdmission({
      store: {
        claim: input => claim(db, {
          ...input,
          ...input.limits
        })
      },
      limits: {
        tenantDaily: 100,
        userDaily: 100,
        providerDaily: 2,
        operationDaily: 100
      }
    });

    const providers = [
      'cloudflare-workers-ai',
      'cloudflare-workers-ai-vision',
      'cloudflare-aura',
      'cloudflare-workers-document',
      'cloudflare-workers-ai-translation'
    ];

    const results = await Promise.all(
      providers.map(providerId => quota.claim({
        tenantId: 'tenant-a',
        userId: 'founder-test',
        providerId,
        operation: 'generation',
        units: 1
      }))
    );

    assert.equal(
      results.filter(r => r.allowed).length, 2
    );

    assert.equal(
      results.filter(r => !r.allowed).length, 3
    );

    const gemini = await quota.claim({
      tenantId: 'tenant-a',
      userId: 'founder-test',
      providerId: 'google-gemini',
      operation: 'generation',
      units: 1
    });

    assert.equal(gemini.allowed, true);
  } finally {
    await db.close();
  }
});

test('H4B durable execution fence', async () => {
  const db = await database();

  const acquire = (scope, token, key = SERVER_KEY) =>
    db.query(
      'select public.vaos_ai_fence_acquire($1,$2,$3::uuid) as result',
      [key, scope, token]
    ).then(r => r.rows[0].result);

  const release = (scope, token, resolution) =>
    db.query(
      'select public.vaos_ai_fence_release($1,$2,$3::uuid,$4) as result',
      [SERVER_KEY, scope, token, resolution]
    ).then(r => r.rows[0].result);

  try {
    const scope = 'cloudflare-ai-account';

    const tokens = Array.from(
      { length: 10 }, () => crypto.randomUUID()
    );

    const results = await Promise.all(
      tokens.map(token => acquire(scope, token))
    );

    assert.equal(
      results.filter(r => r.admitted).length, 1
    );

    const owner = tokens[
      results.findIndex(r => r.admitted)
    ];

    const stranger = crypto.randomUUID();

    assert.equal(
      (await release(scope, stranger,
        'PROVIDER_COMPLETED')).released,
      false
    );

    await assert.rejects(
      release(scope, owner, 'UNKNOWN')
    );

    assert.equal(
      (await acquire(scope, stranger)).admitted,
      false
    );

    assert.equal(
      (await acquire('google-gemini',
        crypto.randomUUID())).admitted,
      true
    );

    // H8A: completion without an audit receipt is denied.
    assert.equal(
      (await release(scope, owner,
        'PROVIDER_COMPLETED')).released,
      false
    );

    assert.equal(
      (await acquire(scope, stranger)).admitted,
      false
    );

    const event = {
      provider: 'cloudflare-workers-ai',
      operation: 'generation',
      status: 'succeeded',
      attempts: 1,
      durationMs: 100,
      evidenceClass: 'live',
      usageStatus: 'UNVERIFIED'
    };

    await db.query(
      'select public.vaos_ai_telemetry_record($1,$2::uuid,$3::jsonb)',
      [SERVER_KEY, owner, JSON.stringify(event)]
    );

    assert.equal(
      (await release(scope, owner,
        'PROVIDER_COMPLETED')).released,
      true
    );

    // Released tokens cannot be replayed.
    assert.equal(
      (await acquire(scope, owner)).admitted,
      false
    );

    assert.equal(
      (await acquire(scope, stranger)).admitted,
      true
    );

    // A stale release cannot clear the new owner.
    assert.equal(
      (await release(scope, owner,
        'PROVIDER_COMPLETED')).released,
      false
    );

    await assert.rejects(
      acquire(scope, crypto.randomUUID(), 'wrong-key')
    );

  } finally {
    await db.close();
  }
});

test('H6 durable telemetry ledger', async () => {
  const db = await database();

  const id = crypto.randomUUID();

  const event = {
    provider: 'google-gemini',
    operation: 'generation',
    status: 'succeeded',
    attempts: 1,
    durationMs: 120,
    evidenceClass: 'synthetic',
    usageStatus: 'PROVIDER_REPORTED',
    inputTokens: 100,
    outputTokens: 50,
    totalTokens: 150
  };

  const record = (
    eventId, payload, key = SERVER_KEY
  ) => db.query(
    'select public.vaos_ai_telemetry_record($1,$2::uuid,$3::jsonb) as result',
    [key, eventId, JSON.stringify(payload)]
  ).then(r => r.rows[0].result);

  try {
    assert.equal(
      (await record(id, event)).recorded,
      true
    );

    // Idempotent duplicate.
    assert.equal(
      (await record(id, event)).recorded,
      true
    );

    const rows = await db.query(
      'select event from vaos_private.ai_telemetry_ledger'
    );

    assert.equal(rows.rows.length, 1);
    assert.deepEqual(rows.rows[0].event, event);

    // Existing evidence cannot be overwritten.
    await assert.rejects(
      record(id, { ...event, totalTokens: 999 })
    );

    // Private content must never be persisted.
    await assert.rejects(
      record(crypto.randomUUID(), {
        ...event,
        prompt: 'PRIVATE'
      })
    );

    await assert.rejects(
      record(crypto.randomUUID(), {
        ...event,
        inputTokens: -1
      })
    );

    await assert.rejects(
      record(crypto.randomUUID(), event, 'wrong-key')
    );

    // Missing consumption remains unknown.
    const unknown = {
      provider: 'google-gemini',
      operation: 'generation',
      status: 'failed',
      attempts: 1,
      durationMs: 100,
      evidenceClass: 'NONE',
      usageStatus: 'UNVERIFIED'
    };

    assert.equal(
      (await record(
        crypto.randomUUID(), unknown
      )).recorded,
      true
    );

  } finally {
    await db.close();
  }
});

test('H8B governed reservation recovery', async () => {
  const db = await database();

  const scope = 'google-gemini';

  const acquire = token => db.query(
    'select public.vaos_ai_fence_acquire($1,$2,$3::uuid) as result',
    [SERVER_KEY, scope, token]
  ).then(r => r.rows[0].result);

  const recover = (
    token, apply = false, key = SERVER_KEY
  ) => db.query(
    'select public.vaos_ai_fence_reconcile($1,$2,$3::uuid,$4) as result',
    [key, scope, token, apply]
  ).then(r => r.rows[0].result);

  const event = {
    provider: 'google-gemini',
    operation: 'generation',
    status: 'succeeded',
    attempts: 1,
    durationMs: 100,
    evidenceClass: 'live',
    usageStatus: 'UNVERIFIED'
  };

  const record = (token, payload) => db.query(
    'select public.vaos_ai_telemetry_record($1,$2::uuid,$3::jsonb)',
    [SERVER_KEY, token, JSON.stringify(payload)]
  );

  try {
    const token = crypto.randomUUID();
    const next = crypto.randomUUID();

    assert.equal(
      (await acquire(token)).admitted, true
    );

    assert.equal(
      (await recover(token)).status,
      'HOLD_NO_COMPLETION'
    );

    assert.equal(
      (await recover(token, true)).status,
      'HOLD_NO_COMPLETION'
    );

    assert.equal(
      (await acquire(next)).admitted, false
    );

    await record(token, event);

    assert.equal(
      (await recover(token)).status,
      'READY'
    );

    // Preview must not release anything.
    assert.equal(
      (await acquire(next)).admitted, false
    );

    assert.equal(
      (await recover(token, true)).status,
      'RECOVERED'
    );

    assert.equal(
      (await acquire(next)).admitted, true
    );

    // Replaying the old recovery cannot release
    // the new active reservation.
    assert.equal(
      (await recover(token, true)).status,
      'ALREADY_RELEASED'
    );

    assert.equal(
      (await acquire(crypto.randomUUID())).admitted,
      false
    );

    assert.equal(
      (await recover(crypto.randomUUID(), true)).status,
      'NOT_FOUND'
    );

    await assert.rejects(
      recover(next, true, 'wrong-key')
    );

    // Synthetic evidence cannot unlock a live fence.
    await record(next, {
      ...event,
      evidenceClass: 'synthetic'
    });

    assert.equal(
      (await recover(next, true)).status,
      'HOLD_NO_COMPLETION'
    );

    // Browser-facing roles cannot invoke recovery.
    const permissions = await db.query(
      "select has_function_privilege('anon','public.vaos_ai_fence_reconcile(text,text,uuid,boolean)','EXECUTE') as anon, has_function_privilege('authenticated','public.vaos_ai_fence_reconcile(text,text,uuid,boolean)','EXECUTE') as authenticated"
    );

    assert.equal(permissions.rows[0].anon, false);
    assert.equal(
      permissions.rows[0].authenticated, false
    );

  } finally {
    await db.close();
  }
});


test('P0B2 user quotas isolate delimiter-bearing tenant and user identities', async () => {
  const db = await database();
  try {
    const first = { tenantId: 'tenant-a:team', userId: 'user', userDaily: 1, providerDaily: 10 };
    const second = { tenantId: 'tenant-a', userId: 'team:user', userDaily: 1, providerDaily: 10 };
    assert.equal((await claim(db, first)).admitted, true);
    assert.equal((await claim(db, second)).admitted, true);
    assert.equal((await claim(db, first)).reason, 'USER_LIMIT');
    assert.equal((await claim(db, second)).reason, 'USER_LIMIT');
  } finally {
    await db.close();
  }
});

test('P0B2 user quota accepts two independently valid maximum-length identifiers', async () => {
  const db = await database();
  try {
    const input = { tenantId: 't'.repeat(128), userId: 'u'.repeat(128), userDaily: 1, providerDaily: 10 };
    assert.equal((await claim(db, input)).admitted, true);
    assert.equal((await claim(db, input)).reason, 'USER_LIMIT');
  } finally {
    await db.close();
  }
});


test('operator-only unknown Gemini synthetic retirement preserves failure evidence and quota, denies replay', async () => {
  const db = await database();
  const token = crypto.randomUUID(), next = crypto.randomUUID();
  const diagnostic = {
    schemaVersion:'vaos.ai.failure-diagnostic.v1',eventId:token,
    versionId:crypto.randomUUID(),sourceSha:'a'.repeat(40),
    occurredAt:new Date().toISOString(),provider:'google-gemini',operation:'generation',
    status:'failed',evidenceClass:'live',errorCode:'AI_FENCE_OUTCOME_UNRESOLVED',
    causeCode:'GATEWAY_TIMEOUT',fenceState:'ACQUIRED',providerOutcome:'UNKNOWN'
  };
  const event={provider:'google-gemini',operation:'generation',status:'failed',
    attempts:1,durationMs:12654,evidenceClass:'live',usageStatus:'UNVERIFIED'};
  const acquire=(id)=>db.query('select public.vaos_ai_fence_acquire($1,$2,$3::uuid) as result',[SERVER_KEY,'google-gemini',id]).then(r=>r.rows[0].result);
  const retire=(id=token,proof=diagnostic,apply=false,ack='RETIRE_UNKNOWN_SYNTHETIC_NO_REPLAY')=>db.query(
    'select vaos_private.retire_unknown_gemini_synthetic($1::uuid,$2::jsonb,$3,$4) as result',
    [id,JSON.stringify(proof),ack,apply]).then(r=>r.rows[0].result);
  try {
    await db.exec(await readFile(new URL('../../supabase/migrations/20261202090000_ai_unknown_synthetic_retirement_v1.sql',import.meta.url),'utf8'));
    const permissions=await db.query("select has_function_privilege('anon','vaos_private.retire_unknown_gemini_synthetic(uuid,jsonb,text,boolean)','EXECUTE') as anon,has_function_privilege('authenticated','vaos_private.retire_unknown_gemini_synthetic(uuid,jsonb,text,boolean)','EXECUTE') as authenticated,has_function_privilege('service_role','vaos_private.retire_unknown_gemini_synthetic(uuid,jsonb,text,boolean)','EXECUTE') as service");
    assert.deepEqual(permissions.rows[0],{anon:false,authenticated:false,service:false});
    assert.equal((await claim(db,{providerId:'google-gemini',providerDaily:2})).admitted,true);
    assert.equal((await acquire(token)).admitted,true);
    assert.equal((await retire()).status,'HOLD_NO_MATCHING_FAILURE');
    await db.query('select public.vaos_ai_telemetry_record($1,$2::uuid,$3::jsonb)',[SERVER_KEY,token,JSON.stringify(event)]);
    assert.equal((await retire()).status,'HOLD_COOLDOWN');
    // Fixture-only backdate; production recovery never changes observation times.
    await db.query("update vaos_private.ai_execution_fences set acquired_at=now()-interval '20 minutes' where token=$1",[token]);
    await db.query("update vaos_private.ai_telemetry_ledger set recorded_at=now()-interval '19 minutes' where event_id=$1",[token]);
    diagnostic.occurredAt=new Date(Date.now()-19.5*60_000).toISOString();
    assert.equal((await retire(token,{...diagnostic,eventId:next})).status,'HOLD_DIAGNOSTIC_MISMATCH');
    assert.equal((await retire(token,diagnostic,true,'')).status,'HOLD_ACKNOWLEDGEMENT_REQUIRED');
    assert.equal((await retire()).status,'READY_UNKNOWN_RETIREMENT');
    assert.equal((await acquire(next)).admitted,false);
    assert.equal((await retire(token,diagnostic,true)).status,'RETIRED_UNKNOWN');
    assert.equal((await acquire(token)).admitted,false);
    const original=await db.query('select resolution from vaos_private.ai_execution_fences where token=$1',[token]);
    assert.equal(original.rows[0].resolution,'UNKNOWN_OUTCOME_RETIRED');
    const audit=await db.query('select diagnostic,provider_outcome,quota_refunded from vaos_private.ai_unknown_synthetic_retirements where token=$1',[token]);
    assert.deepEqual(audit.rows[0],{diagnostic,provider_outcome:'UNKNOWN',quota_refunded:false});
    const persisted=await db.query('select event from vaos_private.ai_telemetry_ledger where event_id=$1',[token]);
    assert.deepEqual(persisted.rows[0].event,event);
    const quota=await db.query("select units from vaos_private.ai_quota_counters where scope='provider' and scope_id='google-gemini'");
    assert.equal(Number(quota.rows[0].units),1);
    assert.equal((await acquire(next)).admitted,true);
    assert.equal((await retire(token,diagnostic,true)).status,'ALREADY_RELEASED');
    assert.equal((await acquire(crypto.randomUUID())).admitted,false);
  } finally { await db.close(); }
});


test('native orphan administrative abandonment requires exact aged reservation and missing telemetry; retains quota and token',async()=>{
 const db=await database();
 const token=crypto.randomUUID(),next=crypto.randomUUID();
 const acquire=id=>db.query('select public.vaos_ai_fence_acquire($1,$2,$3::uuid) as result',[SERVER_KEY,'cloudflare-ai-account',id]).then(r=>r.rows[0].result);
 const ack='ABANDON_UNKNOWN_NATIVE_NO_REPLAY';
 const ref='incident:fixture:unattributed-native-timeout';
 const retire=(id,ts,apply=false,confirmation=ack)=>db.query('select vaos_private.abandon_unknown_native_inference($1::uuid,$2::timestamptz,$3,$4,$5) as result',[id,ts,ref,confirmation,apply]).then(r=>r.rows[0].result);
 try{
  await db.exec(await readFile(new URL('../../supabase/migrations/20261202090000_ai_unknown_synthetic_retirement_v1.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../supabase/migrations/20261202093000_ai_native_orphan_disposition_v1.sql',import.meta.url),'utf8'));
  const permission=await db.query("select has_function_privilege('anon','vaos_private.abandon_unknown_native_inference(uuid,timestamptz,text,text,boolean)','EXECUTE') anon,has_function_privilege('authenticated','vaos_private.abandon_unknown_native_inference(uuid,timestamptz,text,text,boolean)','EXECUTE') authenticated,has_function_privilege('service_role','vaos_private.abandon_unknown_native_inference(uuid,timestamptz,text,text,boolean)','EXECUTE') service");
  assert.deepEqual(permission.rows[0],{anon:false,authenticated:false,service:false});
  assert.equal((await claim(db,{providerId:'cloudflare-ai-account',providerDaily:2})).admitted,true);
  assert.equal((await acquire(token)).admitted,true);
  const exact=async()=>(await db.query("select acquired_at::text as stamp from vaos_private.ai_execution_fences where token=$1",[token])).rows[0].stamp;
  assert.equal((await retire(token,await exact())).status,'HOLD_COOLDOWN');
  await db.query("update vaos_private.ai_execution_fences set acquired_at=now()-interval '25 hours' where token=$1",[token]);
  const stamp=await exact();
  assert.equal((await retire(token,new Date().toISOString())).status,'HOLD_RESERVATION_MISMATCH');
  assert.equal((await retire(token,stamp,true,'')).status,'HOLD_ACKNOWLEDGEMENT_REQUIRED');
  assert.equal((await retire(token,stamp)).status,'READY_UNKNOWN_ABANDONMENT');
  assert.equal((await acquire(next)).admitted,false);
  assert.equal((await retire(token,stamp,true)).status,'ABANDONED_UNKNOWN');
  assert.equal((await acquire(token)).admitted,false);
  assert.equal((await acquire(next)).admitted,true);
  assert.equal((await retire(token,stamp,true)).status,'ALREADY_RELEASED');
  const old=(await db.query('select resolution from vaos_private.ai_execution_fences where token=$1',[token])).rows[0];
  assert.equal(old.resolution,'UNKNOWN_OUTCOME_RETIRED');
  const audit=(await db.query('select provider_outcome,quota_refunded,request_link_verified,incident_ref from vaos_private.ai_native_orphan_dispositions where token=$1',[token])).rows[0];
  assert.deepEqual(audit,{provider_outcome:'UNKNOWN',quota_refunded:false,request_link_verified:false,incident_ref:ref});
  assert.equal(Number((await db.query("select units from vaos_private.ai_quota_counters where scope='provider' and scope_id='cloudflare-ai-account'")).rows[0].units),1);
  await db.query("update vaos_private.ai_execution_fences set acquired_at=now()-interval '25 hours' where token=$1",[next]);
  await db.query('select public.vaos_ai_telemetry_record($1,$2::uuid,$3::jsonb)',[SERVER_KEY,next,JSON.stringify({provider:'cloudflare-workers-ai',operation:'generation',status:'succeeded',attempts:1,durationMs:100,evidenceClass:'live',usageStatus:'UNVERIFIED'})]);
  const nextStamp=(await db.query("select acquired_at::text stamp from vaos_private.ai_execution_fences where token=$1",[next])).rows[0].stamp;
  assert.equal((await retire(next,nextStamp,true)).status,'HOLD_TELEMETRY_PRESENT');
 }finally{await db.close();}
});
