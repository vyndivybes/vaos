// Single-enterprise staging coordinator (quota, AI execution fence, and prelaunch outputs).
// Production Supabase writes are never used here; strictly bound only on vaos-staging via STAGING_QUOTA_DO.
const COMPANY = 'vaos-founder';
const FOUNDER = 'shyamsundhar1982@gmail.com';
const SCHEMA = 'vaos.ai.quota-admission.v1';
const ID = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$/;
const OP = /^[a-z][a-z0-9._-]{1,63}$/;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const SHA256 = /^[a-f0-9]{64}$/;
const FENCE_SCOPES = new Set(['cloudflare-ai-account', 'google-gemini']);
const FENCE_TTL_MS = 90_000;
const LIMITS = {tenant:2000,user:1000,provider:1500,operation:1000};
const MINUTE_BURST_LIMIT = 60;
const validInt = n => Number.isSafeInteger(n) && n > 0;

export class StagingQuotaCoordinator {
  constructor(ctx) {
    this.ctx=ctx;
    this.sql=ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS quota_claims_v2 (
      id INTEGER PRIMARY KEY AUTOINCREMENT, day_key TEXT NOT NULL,
      ts_ms INTEGER NOT NULL, user_id TEXT NOT NULL, provider_id TEXT NOT NULL,
      operation TEXT NOT NULL, units INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_qcv2_day ON quota_claims_v2(day_key);
      CREATE INDEX IF NOT EXISTS idx_qcv2_ts ON quota_claims_v2(ts_ms);
      CREATE TABLE IF NOT EXISTS staging_prelaunch_work_outputs (
        request_id TEXT PRIMARY KEY,
        actor_email TEXT NOT NULL,
        request_sha256 TEXT NOT NULL,
        output_json TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_spwo_actor_created ON staging_prelaunch_work_outputs(actor_email, created_at DESC);
      CREATE TABLE IF NOT EXISTS staging_ai_execution_fences (
        provider_scope TEXT PRIMARY KEY,
        token TEXT NOT NULL,
        acquired_at_ms INTEGER NOT NULL
      );`);
  }

  async fetch(request) {
    if(request.method!=='POST') return new Response(null,{status:405});
    const pathname = new URL(request.url).pathname;
    let b; try { b=await request.json(); } catch { return new Response(null,{status:400}); }

    if (pathname === '/prelaunch-output') {
      return this.#handlePrelaunchOutput(b);
    }
    if (pathname === '/fence-acquire') {
      return this.#handleFenceAcquire(b);
    }
    if (pathname === '/fence-release') {
      return this.#handleFenceRelease(b);
    }

    const now=Date.now(), day=new Date(now).toISOString().slice(0,10);
    if(b?.schemaVersion!==SCHEMA || b.tenantId!==COMPANY || b.day!==day ||
       typeof b.userId!=='string'||!ID.test(b.userId)||typeof b.providerId!=='string'||!ID.test(b.providerId)||
       typeof b.operation!=='string'||!OP.test(b.operation)||!validInt(b.units)||b.units>10||
       !Object.keys(LIMITS).every(k=>validInt(b.limits?.[k+'Daily']))) return new Response(null,{status:400});
    const result=this.ctx.storage.transactionSync(()=>{
      const sum=(where,...args)=>Number(this.sql.exec('SELECT COALESCE(SUM(units),0) AS total FROM quota_claims_v2 WHERE '+where,...args).one().total);
      const used={tenant:sum('day_key = ?',day),user:sum('day_key = ? AND user_id = ?',day,b.userId),provider:sum('day_key = ? AND provider_id = ?',day,b.providerId),operation:sum('day_key = ? AND operation = ?',day,b.operation)};
      const remaining=Object.fromEntries(Object.keys(LIMITS).map(k=>[k,Math.max(0,Math.min(LIMITS[k],b.limits[k+'Daily'])-used[k])]));
      const blocked=Object.keys(remaining).find(k=>remaining[k]<b.units);
      if(blocked) return {admitted:false,remaining,reason:blocked.toUpperCase()+'_LIMIT'};
      if(sum('ts_ms >= ?',now-60000)+b.units>MINUTE_BURST_LIMIT) return {admitted:false,remaining,reason:'MINUTE_LIMIT'};
      this.sql.exec('INSERT INTO quota_claims_v2(day_key,ts_ms,user_id,provider_id,operation,units) VALUES (?,?,?,?,?,?)',day,now,b.userId,b.providerId,b.operation,b.units);
      for(const k of Object.keys(remaining)) remaining[k]-=b.units;
      return {admitted:true,remaining};
    });
    return Response.json(result);
  }

  #handlePrelaunchOutput(b) {
    if (b?.actorEmail !== FOUNDER) return Response.json({error:'FOUNDER_ONLY'},{status:403});
    if (!b.requestId) {
      const rows = this.sql.exec(
        'SELECT output_json FROM staging_prelaunch_work_outputs WHERE actor_email = ? ORDER BY created_at DESC LIMIT 10',
        b.actorEmail
      ).toArray();
      return Response.json({runs: rows.map(r => JSON.parse(r.output_json))});
    }
    if (!UUID.test(String(b.requestId)) || !SHA256.test(String(b.requestHash || ''))
      || !b.output || typeof b.output !== 'object' || Array.isArray(b.output)
      || b.output.schemaVersion !== 'VAOS_PRELAUNCH_RUN_V1'
      || b.output.businessEffectsExecuted !== false) {
      return Response.json({error:'PRELAUNCH_OUTPUT_INVALID'},{status:400});
    }
    const serialized = JSON.stringify(b.output);
    if (serialized.length > 65536) return Response.json({error:'PRELAUNCH_OUTPUT_INVALID'},{status:400});
    const out = this.ctx.storage.transactionSync(() => {
      this.sql.exec(
        'INSERT OR IGNORE INTO staging_prelaunch_work_outputs(request_id,actor_email,request_sha256,output_json,created_at) VALUES (?,?,?,?,?)',
        b.requestId, b.actorEmail, b.requestHash, serialized, new Date().toISOString()
      );
      const row = this.sql.exec(
        'SELECT actor_email, request_sha256, output_json FROM staging_prelaunch_work_outputs WHERE request_id = ?',
        b.requestId
      ).one();
      if (!row || row.actor_email !== b.actorEmail || row.request_sha256 !== b.requestHash) {
        return {conflict: true};
      }
      return {conflict: false, data: JSON.parse(row.output_json)};
    });
    if (out.conflict) return Response.json({error:'PRELAUNCH_IDEMPOTENCY_CONFLICT'},{status:409});
    return Response.json({outcome:'RECORDED_OR_REPLAYED', data: out.data});
  }

  #handleFenceAcquire(b) {
    if (!FENCE_SCOPES.has(b?.scope) || typeof b?.token !== 'string' || !b.token.trim()) {
      return Response.json({error:'AI_FENCE_INPUT_INVALID'},{status:400});
    }
    const now = Date.now();
    const admitted = this.ctx.storage.transactionSync(() => {
      this.sql.exec('DELETE FROM staging_ai_execution_fences WHERE provider_scope = ? AND acquired_at_ms < ?', b.scope, now - FENCE_TTL_MS);
      const existing = this.sql.exec('SELECT token FROM staging_ai_execution_fences WHERE provider_scope = ?', b.scope).toArray();
      if (existing.length > 0) return false;
      this.sql.exec('INSERT INTO staging_ai_execution_fences(provider_scope, token, acquired_at_ms) VALUES (?,?,?)', b.scope, b.token, now);
      return true;
    });
    return Response.json({admitted});
  }

  #handleFenceRelease(b) {
    if (!FENCE_SCOPES.has(b?.scope) || typeof b?.token !== 'string' || !b.token.trim()) {
      return Response.json({error:'AI_FENCE_INPUT_INVALID'},{status:400});
    }
    const released = this.ctx.storage.transactionSync(() => {
      const existing = this.sql.exec('SELECT token FROM staging_ai_execution_fences WHERE provider_scope = ? AND token = ?', b.scope, b.token).toArray();
      if (existing.length === 0) return false;
      this.sql.exec('DELETE FROM staging_ai_execution_fences WHERE provider_scope = ? AND token = ?', b.scope, b.token);
      return true;
    });
    return Response.json({released});
  }
}

export function createStagingDoQuotaStore(binding) {
  return {async claim(input){
    const stub=binding.get(binding.idFromName('vayushastr-enterprise-quota-v2'));
    const res=await stub.fetch('https://staging-quota.internal/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
    if(!res.ok) {const e=new Error('AI_QUOTA_UNAVAILABLE');e.code='AI_QUOTA_UNAVAILABLE';throw e;}
    return res.json();
  }};
}

export function createStagingDoPrelaunchStore(binding) {
  return {async prelaunchOutput(input){
    const stub=binding.get(binding.idFromName('vayushastr-enterprise-quota-v2'));
    const res=await stub.fetch('https://staging-quota.internal/prelaunch-output',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
    if(!res.ok) throw new Error(`STAGING_PRELAUNCH_OUTPUT_FAILED:${res.status}`);
    return res.json();
  }};
}

export function createStagingDoExecutionFence(binding, scopeForProvider) {
  return Object.freeze({
    async acquire({ providerId, token }) {
      const stub=binding.get(binding.idFromName('vayushastr-enterprise-quota-v2'));
      const res=await stub.fetch('https://staging-quota.internal/fence-acquire',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scope:scopeForProvider(providerId),token})});
      if(!res.ok) throw new Error(`STAGING_FENCE_ACQUIRE_FAILED:${res.status}`);
      return res.json();
    },
    async release({ providerId, token, resolution }) {
      const stub=binding.get(binding.idFromName('vayushastr-enterprise-quota-v2'));
      const res=await stub.fetch('https://staging-quota.internal/fence-release',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({scope:scopeForProvider(providerId),token,resolution})});
      if(!res.ok) throw new Error(`STAGING_FENCE_RELEASE_FAILED:${res.status}`);
      return res.json();
    },
  });
}
