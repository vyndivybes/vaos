import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
const dir=new URL('./',import.meta.url);
const read=name=>readFileSync(new URL(name,dir),'utf8');
test('all frontend HTML entry points load the universal theme once before any dashboard layout',()=>{
 const pages=readdirSync(dir).filter(name=>name.endsWith('.html'));
 assert.ok(pages.length>=24);
 for(const page of pages){
  const head=read(page).split(/<\/head>/i)[0];
  const styles=[...head.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi)];
  assert.equal(styles.filter(m=>m[0].includes('/vaos-universal-theme.css')).length,1,page);
  const themeIndex=styles.findIndex(m=>m[0].includes('/vaos-universal-theme.css'));
  const overrides=styles.slice(themeIndex+1);
  assert.ok(overrides.length>=1 && overrides.length<=2,page);
  assert.ok(overrides[0][0].includes('/vaos-themes.css'),page);
  assert.ok(overrides.length===1 || overrides[1][0].includes('/vaos-dashboard.css'),page);
 }
});
test('universal design system uses local typography, dark tokens and bounded motion',()=>{
const css=read('vaos-universal-theme.css');
for(const token of ['--u-canvas','--u-surface','--u-text','--u-accent','--u-radius','--u-ease-out','--u-motion-fast','--u-motion-standard'])assert.ok(css.includes(token),token);
assert.match(css,/--u-motion-fast: 140ms/);
assert.match(css,/--u-motion-standard: 220ms/);
assert.match(css,/prefers-reduced-motion: reduce/);
assert.match(css,/scale\(\.98\)/);
assert.doesNotMatch(css,/transition:\s*all|scale\(0\)|https?:\/\//);
assert.match(css,/focus-visible/);
});

test('mission-control HUD tokens are additive, exact and scoped to factory-command-v5',()=>{
 const css=read('vaos-universal-theme.css');
 const expected={
  '--vaos-bg-void':'#060809',
  '--vaos-surface-1':'#0c1012',
  '--vaos-surface-2':'#12181b',
  '--vaos-ink-primary':'#D7D4D7',
  '--vaos-ink-secondary':'#AFB1C2',
  '--vaos-ink-muted':'#6c777c',
  '--vaos-status-nominal':'#41B238',
  '--vaos-status-warn':'#AF2B16',
  '--vaos-status-critical':'#F22210',
  '--vaos-accent-tactical':'#445650'
 };
 for(const [token,value] of Object.entries(expected)) assert.match(css,new RegExp(token.replace(/[-]/g,'\\-')+':\\s*'+value.replace(/#/g,'#')),token+' '+value);
 assert.match(css,/--vaos-surface-glass:\s*rgba\(12,\s*16,\s*18,\s*0\.78\)/);
 assert.match(css,/--vaos-border-subtle:\s*rgba\(68,\s*86,\s*80,\s*0\.38\)/);
 assert.match(css,/--vaos-border-strong:\s*rgba\(175,\s*177,\s*194,\s*0\.24\)/);
 assert.match(css,/--vaos-status-critical-bg:\s*rgba\(89,\s*28,\s*20,\s*0\.42\)/);
 // Additive: the --u-* contract must be unchanged.
assert.match(css,/--u-canvas:\s*#0b1018/);
assert.match(css,/--u-accent:\s*#62c8b9/);
// The HUD component layer lives in the dashboard override sheet (loaded after
// the universal theme so the command cockpit owns its final presentation).
const hud=read('vaos-dashboard.css');
const scopedStart=hud.indexOf('--shell-canvas: var(--vaos-bg-void)');
assert.ok(scopedStart>0,'mission-control HUD token map must be present in the dashboard layer');
const scoped=hud.slice(scopedStart);
assert.match(scoped,/color-scheme:\s*dark/);
assert.match(scoped,/font-variant-numeric:\s*tabular-nums/);
assert.match(scoped,/prefers-reduced-motion:\s*reduce/);
assert.match(scoped,/focus-visible/);
assert.doesNotMatch(scoped,/transition:\s*all/);
// Guardrails: provenance chips must never be relabeled LIVE.
assert.match(scoped,/command-scenario/);
assert.doesNotMatch(scoped,/command-truth-chip[^{]*\{[^}]*LIVE/);
});


test('P0D6 shared theme provides short-screen conversation access, bounded controls and local table scrolling',()=>{
 const css=read('vaos-universal-theme.css');
 const layout=css.slice(css.indexOf('JARVIS 3.0 — responsive comfort'));
 assert.ok(layout.length>500);
 assert.match(layout,/@media\s*\(max-height:\s*800px\)/);
 assert.match(layout,/#vaos-main-voice\s*\{max-height:none!important;overflow:visible!important\}/);
 assert.match(layout,/\.jarvis-transcript\s*\{[^}]*min-height:120px/);
 assert.match(layout,/\.mission-table-scroll[^}]*overflow-x:auto/);
 assert.match(layout,/\.va-voice-compose[^}]*min-height:var\(--vaos-control-min,44px\)/);
 assert.match(layout,/prefers-reduced-motion:\s*reduce/);
 assert.doesNotMatch(layout,/overflow-x:\s*hidden|transition:\s*all/);
});

test('command centre prioritizes sourced charts and the canonical assistant over static product imagery',()=>{
 const html=read('workspace.html');
 const dashboard=read('vaos-dashboard.css');
 const theme=read('vaos-universal-theme.css');
 const twin=html.match(/<a class="vaos-workspace-twin-card"[^>]*>[\s\S]*?<\/a>/);
 assert.ok(twin);
 assert.match(twin[0],/href="\/factory-command-v5\.html"/);
 assert.doesNotMatch(twin[0],/<img\b|<iframe\b/);
 for(const id of ['overview-agent-chart','cockpit-source-chart','vaos-main-voice','vaos-voice-question','vaos-voice-ask','cockpit-refresh']) {
  assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,id);
 }
 assert.match(dashboard,/grid-template-areas:\s*"metrics metrics"\s*"charts assistant"\s*"twin assistant"/);
 assert.match(dashboard,/@media\s*\(max-width:\s*900px\)/);
 assert.match(theme,/--u-canvas:\s*#0b1018/i);
 assert.match(theme,/--u-accent:\s*#62c8b9/i);
});

test('command rail uses the existing navigation, keeps factory immersive mode and has a mobile fallback',()=>{
 const shell=read('vaos-shell.mjs'),css=read('vaos-universal-theme.css');
 assert.match(shell,/function bindCommandRail\(\)/);
 assert.match(shell,/nav\.prepend\(railToggle\)/);
 assert.match(shell,/railToggle\.setAttribute\('aria-pressed',String\(compact\)\)/);
 assert.match(shell,/toolbar\?\.append\(context\)/);
 assert.match(css,/@media\s*\(min-width:\s*1200px\)/);
 assert.match(css,/\[data-command-rail="compact"\]/);
 assert.match(css,/\[data-workbench-v2="factory"\]:not\(\.command-immersive\)/);
 const founder=read('founder-console.html');
 const intro=founder.match(/<section class="va-command-intro[^>]*>[\s\S]*?<\/section>/);
 assert.ok(intro);
 assert.doesNotMatch(intro[0],/<img\b/);
 assert.match(intro[0],/href="\/factory-command-v5\.html"/);
});

test('VYNDI enterprise dashboard uses a distinct design target, reference plan and observed actuals',async()=>{
 const {benchmarkPlan,projectBusinessOverview,capacityAttainment}=await import('./vyndi-enterprise-dashboard.mjs');
 const plan=benchmarkPlan();
 assert.equal(plan.length,36);
 assert.equal(plan[0].month,'2026-09');
 assert.equal(plan[35].month,'2029-08');
 assert.equal(plan[12].demand,0);
 assert.equal(plan[13].demand,3);
 assert.equal(plan[35].demand,22);
 assert.equal(capacityAttainment(null),null);
 assert.equal(capacityAttainment(300),100);
 assert.equal(capacityAttainment(0),0);
 assert.equal(projectBusinessOverview(null,null,'2026-12-01','2026-12-04').revenue,null);
 const html=await read('./workspace.html');
 assert.equal(html.split('id="vyndi-enterprise-dashboard"').length-1,1);
 assert.match(html,/src="\/vyndi-enterprise-dashboard\.mjs"/);
});

test('enterprise analytics accepts only a complete source-approved scenario projection and distinguishes missing actuals',async()=>{
 const {normalizeApprovedProjection,planActualVariance,projectBusinessOverview}=await import('./vyndi-enterprise-dashboard.mjs');
 const months=Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,8+i,1)).toISOString().slice(0,7),planMonth:i+1,units:10,revenueInr:10000,closingCashInr:20000}));
 const packet={schemaVersion:'VYNDI_APPROVED_OPERATING_PROJECTION_V1',readOnly:true,status:'MODELED_APPROVED_PLAN',revision:10,planId:'PLAN-1',approvedAt:'2026-11-22T15:14:51Z',approvedScenario:'stress',horizonStart:'2026-09',horizonMonths:36,scenarios:['base','delayed','stress'].map(scenario=>({scenario,months})),closedDemandStatus:'OBSERVED',closedDemand:[{month:'2026-09',units:0,closeId:'CLOSE-1',revision:1}]};
 const result=normalizeApprovedProjection(packet);
 assert.equal(result.revision,10);
 assert.equal(result.closedDemand[0].units,0);
 assert.equal(normalizeApprovedProjection({...packet,scenarios:[{scenario:'base',months:months.slice(0,35)}]}),null);
 assert.equal(planActualVariance(null,10),null);
 assert.equal(planActualVariance(0,10),-10);
 assert.equal(planActualVariance(20,10),10);
 assert.equal(projectBusinessOverview(null,null,'2026-12-01','2026-12-04').projection,null);
});

test('executive dashboard uses canonical UTC reporting window during IST midnight crossover',async()=>{
 const {dashboardReportingWindow,projectBusinessOverview}=await import('./vyndi-enterprise-dashboard.mjs');
 assert.deepEqual(dashboardReportingWindow(new Date('2026-12-04T18:39:00Z')),{from:'2026-12-01',to:'2026-12-04'});
 assert.deepEqual(dashboardReportingWindow(new Date('2026-12-31T20:00:00Z')),{from:'2026-12-01',to:'2026-12-31'});
 const finance={schemaVersion:'VAOS_FINANCIAL_SCORECARD_V1',readOnly:true,source:'VYNDI_OS_POSTED_FINANCIAL_STATEMENTS',status:'NO_POSTED_ACTIVITY',from:'2026-12-01',to:'2026-12-04',closingCashInr:0,revenueInr:null,observedAt:'2026-12-04T18:39:00Z'};
 const p=projectBusinessOverview(finance,null,finance.from,finance.to);
 assert.equal(p.financialSourceStatus,'NO_POSTED_ACTIVITY');
 assert.equal(p.cash,0);assert.equal(p.revenue,null);
 assert.deepEqual(p.financialPeriod,{from:finance.from,to:finance.to});
 const posted={...finance,status:'POSTED_ACTUALS',revenueInr:1000,costOfGoodsSoldInr:600,grossProfitInr:400,grossMarginPct:40,workingCapitalInr:200};
 const actuals=projectBusinessOverview(posted,null,finance.from,finance.to);
 assert.deepEqual([actuals.revenue,actuals.cogs,actuals.grossProfit,actuals.grossMargin,actuals.workingCapital],[1000,600,400,40,200]);
 assert.equal(projectBusinessOverview(posted,null,finance.from,'2026-12-05').financialPeriod,null);
 assert.equal(projectBusinessOverview({...finance,status:'RECONCILIATION_HOLD'},null,finance.from,finance.to).cash,null);
 assert.equal(projectBusinessOverview(finance,null,'2026-12-01','2026-12-05').cash,null);
 const html=read('./workspace.html');
 assert.match(html,/class="ved-system-details"/);
 const mod=read('./vyndi-enterprise-dashboard.mjs');
 assert.match(mod,/if\(active===0\)[\s\S]*?projectionChart\(forecast,data\.projection,\{compact:true\}\)/);
 assert.match(mod,/Design capacity.*300/);
});

test('plan chart keeps historical management records distinct from closed actuals',async()=>{
 const {projectionSeries}=await import('./vyndi-enterprise-dashboard.mjs');
 const p={approvedScenario:'stress',scenarios:[{scenario:'stress',months:[{month:'2026-09',planMonth:1,units:10,revenueInr:100,closingCashInr:200}]},{scenario:'base',months:[{month:'2026-09',planMonth:1,units:20,revenueInr:300,closingCashInr:400}]}],closedDemand:[{month:'2026-09',units:0}],managementActuals:[{planMonth:1,verified:true,units:3,revenueInr:0,closingCashInr:150}]};
 assert.deepEqual(projectionSeries(p,'units','base')[0],{month:'2026-09',plan:10,forecast:20,actual:0,management:3});
 assert.deepEqual(projectionSeries(p,'closingCashInr','base')[0],{month:'2026-09',plan:200,forecast:400,actual:null,management:150});
 assert.equal(projectionSeries({...p,managementActuals:[{planMonth:1,verified:false,closingCashInr:150}]},'closingCashInr','base')[0].management,null);
});
test('factory planning math preserves unknowns and explicit yield assumptions',async()=>{
 const {estimateFactoryCapacity,calculateBusinessKpis}=await import('./vyndi-enterprise-dashboard.mjs');
 assert.equal(estimateFactoryCapacity({stations:4,days:22,minutesPerDay:480,cycleMinutes:90,utilization:.75,yieldRate:.9}),316);
 assert.equal(estimateFactoryCapacity({stations:4,days:22,minutesPerDay:480,cycleMinutes:0,utilization:.75,yieldRate:.9}),null);
 assert.equal(calculateBusinessKpis({revenueInr:1000,cogsInr:600,closingCashInr:3000,monthlyBurnInr:500}).grossMarginPct,40);
 assert.equal(calculateBusinessKpis({revenueInr:0,cogsInr:0}).grossMarginPct,null);
 assert.equal(calculateBusinessKpis({}).runwayMonths,null);
 assert.equal(calculateBusinessKpis({closingCashInr:3000,monthlyBurnInr:500}).runwayMonths,6);
});


test('immersive composition places command entry before transcript and the actual 3D stage before reference imagery',()=>{
 const html=read('workspace.html'),factory=read('factory-command-v5.html'),css=read('vaos-dashboard.css'),bi=read('vyndi-enterprise-dashboard.mjs');
 assert.ok(html.indexOf('class="va-voice-compose"')<html.indexOf('class="jarvis-transcript"'));
 assert.match(css,/grid-template-areas:\s*"metrics assistant"\s*"scene assistant"\s*"charts assistant"/);
 assert.ok(factory.indexOf('id="command-stage"')<factory.indexOf('class="command-photo-panel"'));
 assert.match(factory,/<details class="command-photo-panel"/);
 assert.match(factory,/<details class="command-panel command-operations"/);
 assert.match(bi,/const ledger=el\('details'/);
 assert.match(bi,/const evidence=el\('details'/);
});
