// Single-enterprise staging quota. Production Supabase is not used here.
const COMPANY = 'vaos-founder';
const SCHEMA = 'vaos.ai.quota-admission.v1';
const ID = /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,127}$/;
const OP = /^[a-z][a-z0-9._-]{1,63}$/;
const LIMITS = {tenant:200,user:60,provider:150,operation:200};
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
      CREATE INDEX IF NOT EXISTS idx_qcv2_ts ON quota_claims_v2(ts_ms);`);
  }
  async fetch(request) {
    if(request.method!=='POST') return new Response(null,{status:405});
    let b; try { b=await request.json(); } catch { return new Response(null,{status:400}); }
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
      if(sum('ts_ms >= ?',now-60000)+b.units>8) return {admitted:false,remaining,reason:'MINUTE_LIMIT'};
      this.sql.exec('INSERT INTO quota_claims_v2(day_key,ts_ms,user_id,provider_id,operation,units) VALUES (?,?,?,?,?,?)',day,now,b.userId,b.providerId,b.operation,b.units);
      for(const k of Object.keys(remaining)) remaining[k]-=b.units;
      return {admitted:true,remaining};
    });
    return Response.json(result);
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
