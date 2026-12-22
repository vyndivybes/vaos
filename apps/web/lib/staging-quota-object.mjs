// Isolated SQLite-backed Durable Object for zero-cost staging quota admission.
// Bound ONLY on vaos-staging (STAGING_QUOTA_DO); never touches production Supabase.
export class StagingQuotaCoordinator {
  constructor(ctx) {
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS quota_claims (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        principal TEXT NOT NULL,
        day_key TEXT NOT NULL,
        ts_ms INTEGER NOT NULL,
        units INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_qc_p_ts ON quota_claims(principal, ts_ms);
      CREATE INDEX IF NOT EXISTS idx_qc_p_day ON quota_claims(principal, day_key);
    `);
  }

  async fetch(request) {
    if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
    let body;
    try { body = await request.json(); } catch { return Response.json({ admitted: false, code: 'AI_QUOTA_INVALID' }, { status: 400 }); }

    const principal = String(body?.principal || 'founder').slice(0, 128);
    const units = Math.max(1, Math.min(10, Number(body?.units) || 1));
    const perMinute = Math.max(1, Number(body?.perMinute) || 8);
    const perDay = Math.max(1, Number(body?.perDay) || 150);
    const nowMs = Number.isFinite(body?.nowMs) ? body.nowMs : Date.now();
    const dayKey = new Date(nowMs).toISOString().slice(0, 10);
    const minWindow = nowMs - 60_000;

    // Prune older days to keep SQLite tiny
    this.sql.exec('DELETE FROM quota_claims WHERE day_key < ?', dayKey);

    const minRow = this.sql.exec(
      'SELECT COALESCE(SUM(units), 0) AS total FROM quota_claims WHERE principal = ? AND ts_ms >= ?',
      principal, minWindow
    ).one();
    if ((Number(minRow?.total) || 0) + units > perMinute) {
      return Response.json({ admitted: false, code: 'AI_QUOTA_RATE_LIMIT_MINUTE' }, { status: 200 });
    }

    const dayRow = this.sql.exec(
      'SELECT COALESCE(SUM(units), 0) AS total FROM quota_claims WHERE principal = ? AND day_key = ?',
      principal, dayKey
    ).one();
    if ((Number(dayRow?.total) || 0) + units > perDay) {
      return Response.json({ admitted: false, code: 'AI_QUOTA_EXHAUSTED' }, { status: 200 });
    }

    this.sql.exec(
      'INSERT INTO quota_claims (principal, day_key, ts_ms, units) VALUES (?, ?, ?, ?)',
      principal, dayKey, nowMs, units
    );
    return Response.json({
      admitted: true,
      minuteUsed: (Number(minRow?.total) || 0) + units,
      dayUsed: (Number(dayRow?.total) || 0) + units,
    }, { status: 200 });
  }
}

export function createStagingDoQuotaStore(doBinding) {
  return {
    async claim(input) {
      const principal = `${input?.tenantId || 'vaos'}:${input?.userId || 'founder'}:${input?.providerId || 'google-gemini'}`;
      const id = doBinding.idFromName(principal);
      const stub = doBinding.get(id);
      const res = await stub.fetch('https://staging-quota.internal/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ principal, units: input?.units || 1, nowMs: Date.now() }),
      });
      if (!res.ok) {
        const err = new Error('AI_QUOTA_UNAVAILABLE');
        err.code = 'AI_QUOTA_UNAVAILABLE';
        throw err;
      }
      return res.json();
    },
  };
}
