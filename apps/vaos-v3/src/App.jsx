import React, { useEffect, useMemo, useState } from 'react';

const DEFAULT_KPI = {
  revenueRunRate: '₹14.8 Cr',
  grossMarginPct: 38.2,
  cashRunwayMonths: 22,
  plantOeePct: 84.9,
  holdsCount: 2,
  source: 'SCENARIO',
};

export default function App() {
  const [session, setSession] = useState({ checked: false, authenticated: false });
  const [bi, setBi] = useState(DEFAULT_KPI);
  const [inbox, setInbox] = useState([
    { id: 'INB-01', title: 'Autoclave Z-8X Cure Queue (18m)', severity: 'HOLD', detail: 'Adding Unit B recovers +48 frames/shift and lifts 12M EBITDA.' },
    { id: 'INB-02', title: 'VYNDI OS 36-Month Plan On Track', severity: 'OBSERVED', detail: 'Q2 ramp is +4.2% ahead of baseline with zero unapproved burn.' },
  ]);
  const [shiftCap, setShiftCap] = useState(412);
  const [marginPct, setMarginPct] = useState(38);
  const [prepregDelta, setPrepregDelta] = useState(0);
  const [expandedCard, setExpandedCard] = useState(null);
  const [query, setQuery] = useState('');
  const [jarvisNote, setJarvisNote] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await fetch('/api/session', { credentials: 'include' });
        if (s.ok && active) {
          const d = await s.json();
          setSession({ checked: true, authenticated: Boolean(d?.authenticated || d?.data?.authenticated) });
        }
      } catch {
        if (active) setSession({ checked: true, authenticated: false });
      }
      try {
        const r = await fetch('/api/enterprise-bi', { credentials: 'include' });
        if (r.ok && active) {
          const d = await r.json();
          const p = d?.data || d;
          setBi((prev) => ({
            ...prev,
            revenueRunRate: p?.revenueRunRate || prev.revenueRunRate,
            grossMarginPct: Number(p?.grossMarginPct || prev.grossMarginPct),
            source: p?.source || 'VYNDI OS',
          }));
        }
      } catch {}
      try {
        const m = await fetch('/api/founder-inbox', { credentials: 'include' });
        if (m.ok && active) {
          const d = await m.json();
          const items = Array.isArray(d?.items) ? d.items : Array.isArray(d?.data?.items) ? d.data.items : [];
          if (items.length) {
            setInbox(items.slice(0, 4).map((x, i) => ({
              id: x.id || `INB-${i + 1}`,
              title: x.title || x.subject || 'Founder Item',
              severity: String(x.status || 'OBSERVED').toUpperCase(),
              detail: x.summary || x.body || 'Live item from /api/founder-inbox',
            })));
          }
        }
      } catch {}
    })();
    return () => { active = false; };
  }, []);

  const forecast = useMemo(() => {
    const effMargin = Math.max(20, marginPct - prepregDelta * 0.25);
    const rev12 = +(shiftCap * 0.0432).toFixed(1);
    const ebitda12 = +(rev12 * (effMargin / 100)).toFixed(2);
    const arr36 = +(rev12 * 3.6).toFixed(1);
    const pts = Array.from({ length: 12 }, (_, i) => {
      const x = 24 + i * 58;
      const y = Math.max(18, Math.min(182, 178 - ((shiftCap - 300) / 280) * (28 + i * 10) - (effMargin - 22) * 1.4));
      return [x, +y.toFixed(1)];
    });
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');
    return { rev12, ebitda12, arr36, effMargin: +effMargin.toFixed(1), d, pts };
  }, [shiftCap, marginPct, prepregDelta]);

  const kpis = [
    {
      id: 'rev',
      label: 'REVENUE RUN-RATE',
      badge: bi.source,
      badgeCls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
      value: bi.revenueRunRate,
      sub: `12M Projected: ₹${forecast.rev12} Cr`,
      detail: 'Hydrated from /api/enterprise-bi (VYNDI OS). Zero unverified spend.',
    },
    {
      id: 'margin',
      label: 'GROSS MARGIN',
      badge: 'SCENARIO',
      badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40',
      value: `${forecast.effMargin}%`,
      sub: `Prepreg delta: ${prepregDelta >= 0 ? '+' : ''}${prepregDelta}%`,
      detail: 'T800S Carbon Frame unit economics target ≥ 36.0%.',
    },
    {
      id: 'oee',
      label: 'PLANT OEE (V5)',
      badge: 'SCENARIO',
      badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40',
      value: `${Math.min(98, (shiftCap / 485) * 100).toFixed(1)}%`,
      sub: `${shiftCap} frames / shift`,
      detail: 'Coupled to DES V1 carbon factory capacity model.',
    },
    {
      id: 'holds',
      label: 'GOVERNANCE HOLDS',
      badge: 'HOLD',
      badgeCls: 'bg-orange-500/15 text-orange-300 border-orange-400/45',
      value: `${bi.holdsCount} Active`,
      sub: 'Z-8X Cure Queue · OT P-256 Key',
      detail: 'Physical actuation remains disabled until OT gateway commissioning.',
    },
  ];

  const handleOmni = (e) => {
    if (e.key !== 'Enter' || !query.trim()) return;
    setJarvisNote(`JARVIS RI: Evaluated "${query.trim()}" → 12M Rev ₹${forecast.rev12} Cr · 36M ARR ₹${forecast.arr36} Cr · ${bi.holdsCount} active holds.`);
    setQuery('');
  };

  return (
    <div className="min-h-screen w-full flex flex-col p-4 md:p-6 gap-5 max-w-[1600px] mx-auto">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl obsidian-glass flex items-center justify-center">
            <img src="/assets/vayu-shastr-3d-logo.png" alt="Vāyú Shastr" className="w-8 h-8 object-contain" />
          </div>
          <div>
            <div className="font-mono-tech text-[10px] tracking-[0.22em] text-emerald-400 font-bold">VĀYÚ SHASTR · VAOS 3.0</div>
            <h1 className="font-display text-lg font-semibold text-white leading-tight">Executive Command &amp; Founder Console</h1>
          </div>
        </div>

        <nav className="obsidian-glass rounded-full px-2 py-1.5 flex items-center gap-1 text-xs font-display">
          <span className="px-3.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 font-semibold">Command</span>
          <a href="/factory-command-v5" className="px-3.5 py-1 rounded-full text-slate-300 hover:text-white transition">Factory Twin V5</a>
          <a href="/agent-exchange" className="px-3.5 py-1 rounded-full text-slate-300 hover:text-white transition">Agents</a>
          <a href="/founder-console" className="px-3.5 py-1 rounded-full text-slate-300 hover:text-white transition">Classic BI</a>
        </nav>

        <div className="flex items-center gap-2 font-mono-tech text-[11px]">
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
            {session.authenticated ? 'SESSION · LIVE' : 'SESSION · PREVIEW'}
          </span>
          <span className="px-3 py-1 rounded-full bg-orange-500/15 border border-orange-400/45 text-orange-300">
            OT · SCENARIO
          </span>
        </div>
      </header>

      {/* Hero KPI Bento Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const open = expandedCard === k.id;
          return (
            <button
              key={k.id}
              type="button"
              onClick={() => setExpandedCard(open ? null : k.id)}
              className={`obsidian-glass rounded-2xl p-4 text-left transition duration-200 hover:-translate-y-1 hover:border-emerald-400/55 ${open ? 'ring-1 ring-cyan-400/70 border-cyan-400/60' : ''}`}
            >
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] text-slate-400">
                <span>{k.label}</span>
                <span className={`px-2 py-0.5 rounded-full border font-bold ${k.badgeCls}`}>{k.badge}</span>
              </div>
              <div className="font-display text-3xl font-bold text-white mt-2 tabular-nums">{k.value}</div>
              <div className="text-xs text-emerald-300/90 mt-1">{k.sub}</div>
              {open && (
                <div className="mt-3 pt-2.5 border-t border-white/10 text-xs text-slate-300 leading-relaxed">
                  {k.detail}
                </div>
              )}
            </button>
          );
        })}
      </section>

      {/* Main 2-Column Workspace (Zero Overlap) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* Interactive 36-Month Plan & Forecaster */}
        <div className="lg:col-span-8 obsidian-glass rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-white">36-Month Startup Plan &amp; Capacity Forecaster</h2>
              <p className="text-xs text-slate-400 mt-0.5">Adjust shift capacity, gross margin, and T800S prepreg cost delta</p>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 text-slate-300">
                Capacity
                <input type="range" min="350" max="550" value={shiftCap} onChange={(e) => setShiftCap(+e.target.value)} className="accent-emerald-400 w-24" />
                <span className="font-mono-tech text-emerald-300 font-bold">{shiftCap}</span>
              </label>
              <label className="flex items-center gap-2 text-slate-300">
                Margin
                <input type="range" min="28" max="48" value={marginPct} onChange={(e) => setMarginPct(+e.target.value)} className="accent-cyan-400 w-24" />
                <span className="font-mono-tech text-cyan-300 font-bold">{marginPct}%</span>
              </label>
              <label className="flex items-center gap-2 text-slate-300">
                Prepreg Δ
                <input type="range" min="-10" max="20" value={prepregDelta} onChange={(e) => setPrepregDelta(+e.target.value)} className="accent-orange-400 w-20" />
                <span className="font-mono-tech text-orange-300 font-bold">{prepregDelta >= 0 ? `+${prepregDelta}%` : `${prepregDelta}%`}</span>
              </label>
            </div>
          </div>

          <svg viewBox="0 0 700 200" className="w-full h-56">
            <path d={`${forecast.d} L 662 190 L 24 190 Z`} fill="rgba(74,222,128,0.12)" />
            <path d={forecast.d} fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
            <path d={forecast.d} fill="none" stroke="#ffffff" strokeWidth="1.5" strokeDasharray="10 26" className="flow-pulse" />
            {forecast.pts.map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r="3.5" fill="#38bdf8" stroke="#05080b" strokeWidth="1.5" />
            ))}
          </svg>

          <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10 text-xs">
            <div><span className="text-slate-400">12M Revenue:</span> <strong className="font-mono-tech text-emerald-300">₹{forecast.rev12} Cr</strong></div>
            <div><span className="text-slate-400">12M EBITDA:</span> <strong className="font-mono-tech text-cyan-300">₹{forecast.ebitda12} Cr</strong></div>
            <div><span className="text-slate-400">36M Target ARR:</span> <strong className="font-mono-tech text-white">₹{forecast.arr36} Cr</strong></div>
          </div>
        </div>

        {/* Live Founder Inbox & JARVIS Brief */}
        <aside className="lg:col-span-4 obsidian-glass rounded-2xl p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white">JARVIS Brief &amp; Founder Inbox</h2>
            <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">LIVE RI</span>
          </div>
          <div className="flex flex-col gap-3 flex-1">
            {inbox.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                  item.severity === 'HOLD'
                    ? 'bg-orange-500/10 border-orange-400/35 text-orange-100'
                    : 'bg-emerald-500/10 border-emerald-400/25 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>{item.title}</span>
                  <span className="font-mono-tech text-[10px]">{item.severity}</span>
                </div>
                <p className="text-slate-300 mt-1">{item.detail}</p>
              </div>
            ))}
          </div>
        </aside>
      </section>

      {/* Bottom JARVIS Omnibar */}
      <footer className="flex flex-col items-center gap-2">
        {jarvisNote && (
          <div className="obsidian-glass rounded-xl px-4 py-2 text-xs text-cyan-200 max-w-2xl w-full text-center">
            {jarvisNote}
          </div>
        )}
        <div className="obsidian-glass rounded-full px-5 py-2.5 w-full max-w-2xl flex items-center gap-3">
          <span className="font-mono-tech text-xs font-bold tracking-widest text-emerald-400">JARVIS</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleOmni}
            placeholder="Ask JARVIS about 36-month cashflow, carbon frame margin, or autoclave holds…"
            className="bg-transparent flex-1 text-xs text-white placeholder-slate-400 outline-none"
          />
          <kbd className="font-mono-tech text-[10px] px-2 py-0.5 rounded bg-white/10 text-slate-300">Enter</kbd>
        </div>
      </footer>
    </div>
  );
}
