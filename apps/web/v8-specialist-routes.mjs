// Explicit route reconciliation for inventory tiles. No routing by keyword,
 // no automatic read, compute, write, signoff or execution when opening.
const native=(hash,anchor,options={})=>({kind:'native',hash,anchor,...options});
const workspace=(tool,anchor=null,options={})=>({kind:'workspace',tool,anchor,...options});
const hold=reason=>({kind:'hold',reason});
const provider=id=>native('#systems/4','m10-provider',{selection:id});
const probe=id=>native('#systems/5','data-m10-probe="'+id+'"',{selector:true,sourcePattern:'data-m10-probe='});
const group=(domain,rows)=>Object.fromEntries(rows.map((r,i)=>['locked-'+domain+'-'+String(i+1).padStart(2,'0'),r]));
export const SLOT_ROUTES=Object.freeze({
 ...group('command',[
  workspace('founder-console','founder-decision-queue'),
  workspace('prelaunch','launch-brief'),
  native('#workforce/4','m7-period'),
  workspace('visual-intelligence','graphify-code-lens-analytics'),
  native('#command/1','36-month operating projection',{heading:true}),
  workspace('founder-console','g3-source-heading'),
 ]),
 ...group('enterprise',[
  native('#enterprise/2','Department source coverage',{heading:true}),
  native('#enterprise/0','Posted financial scorecard',{heading:true}),
  native('#enterprise/1','data-m2-dept="procurement"',{selector:true,sourcePattern:'data-m2-dept='}),
  native('#factory/8','m6-id'),
  native('#factory/5','m3-invest'),
  native('#workforce/4','m7-source-status'),
 ]),
 ...group('market',[
  workspace('market-intelligence','public-intel-title'),
  workspace('market-intelligence','private-case-heading'),
  workspace('market-intelligence','market-indicator-backtests'),
 ]),
 ...group('product',[
  workspace('engineering-viewer'),
  workspace('vaea-cad'),
  workspace('engineering-thread'),
  workspace('vaea-clt'),
  workspace('vaea-cad',null,{view:'qualification'}),
  workspace('vaea-architecture'),
 ]),
 ...group('factory',[
  native('#factory/5','Equipment reconciliation',{heading:true}),
  native('#factory/6','v8-utility-planning',{sourcePattern:'m34-result'}),
  native('#factory/6','v8-tooling-practice',{sourcePattern:'m34-result'}),
  native('#factory/5','Directed material process routes',{heading:true}),
  native('#factory/6','m34-scenario'),
  native('#factory/6','command-dispatch-trial',{sourcePattern:'m34-result'}),
  native('#factory/6','m34-replay'),
  native('#factory/6','v8-maintenance-planning',{sourcePattern:'m34-result'}),
  native('#factory/5','m3-energy'),
  native('#factory/7','m5-board'),
  native('#factory/7','m5-method'),
  native('#factory/8','Manufacturing genealogy & recall',{heading:true}),
  native('#factory/6','data-m34-native="1"',{selector:true}),
 ]),
 ...group('workforce',[
  native('#workforce/4','m7-mission-id'),
  native('#workforce/4','m7-exchange-output'),
  workspace('workforce-analytics'),
  workspace('workforce-exercise'),
  workspace('skills'),
 ]),
 ...group('jarvis',[
  native('#jarvis/4','m8-ledger-agent'),
  native('#jarvis/6','m8-speech-text'),
  native('#jarvis/6','m8-file'),
  native('#jarvis/4','m8-role-detail'),
  native('#jarvis/7','A01–A10 autonomy qualification',{heading:true}),
  workspace('l5-lab'),
  native('#academy/6','Independent holdout and promotion',{heading:true}),
 ]),
 ...group('academy',[
  workspace('neural-knowledge','historical-knowledge'),
  workspace('neural-knowledge','graphify-code-lens-neural'),
  workspace('neural-knowledge','brain-source-summary'),
  native('#academy/5','m9-split'),
  native('#academy/7','m9-episodes'),
 ]),
 ...group('governance',[
  native('#governance/4','Identity and session assurance',{heading:true}),
  native('#governance/5','Governed authority graph',{heading:true}),
  workspace('founder-console','g3-intelligence-panel'),
  workspace('founder-console','g3-action-heading'),
  native('#governance/5','m10-maker'),
 ]),
 ...group('systems',[
  native('#systems/4','Integration and connector registry',{heading:true}),
  probe('windmill'),
  provider('dify'),
  provider('activepieces'),
  workspace('slack-qualification',null,{partial:'Slack is available; document service qualification remains separate.'}),
  workspace('neural-knowledge','brain-source-summary',{partial:'Source readiness view; NVIDIA-specific live qualification remains unverified.'}),
  native('#systems/5','Infrastructure and deployment',{heading:true}),
 ]),
});
export const GENERIC_ROUTES=Object.freeze({
 // Every route is a real functional view or a deliberately unresolved capability.
 pnl:native('#enterprise/0','data-kpi-card="m2f_grossProfitInr"',{selector:true,sourcePattern:'grossProfitInr'}),
 cash:native('#enterprise/0','data-kpi-card="m1_cash"',{selector:true,sourcePattern:"m1Money('cash')"}),
 budget:native('#enterprise/0','data-kpi-card="m2f_directCashCapexInr"',{selector:true,sourcePattern:'directCashCapexInr'}),
 cost:native('#enterprise/0','data-kpi-card="m1_unitCost"',{selector:true,sourcePattern:"m1Money('unitCost')"}),
 fpa:workspace('prelaunch','fpa-18m-panel'),ledger:native('#enterprise/0','Source reconciliation',{heading:true}),
 purchase:native('#enterprise/1','data-m2-dept="procurement"',{selector:true,sourcePattern:'data-m2-dept='}),
 grn:native('#enterprise/1','data-m2-dept="procurement"',{selector:true,sourcePattern:'data-m2-dept='}),
 inventory:native('#factory/8','m6-kind'),sales:native('#factory/6','v8-sales-evidence',{sourcePattern:'m34-result'}),dispatch:native('#factory/6','command-dispatch-trial',{sourcePattern:'m34-result'}),
 invoices:native('#enterprise/1','data-m2-dept="procurement"',{selector:true,sourcePattern:'data-m2-dept='}),
 mes:native('#factory/8','m6-id'),people:workspace('workforce-analytics'),projects:native('#command/1','36-month operating projection',{heading:true}),maintenance:native('#factory/6','v8-maintenance-planning',{sourcePattern:'m34-result'}),wip:native('#factory/8','m6-status'),reports:workspace('agent-exchange'),
 market:workspace('market-intelligence','public-intel-title'),competitors:workspace('market-intelligence','public-intel-title'),pricing:workspace('market-intelligence','model-title'),
 case1:workspace('market-intelligence','private-case-heading'),case2:workspace('market-intelligence','private-case-heading'),case3:workspace('market-intelligence','private-case-heading'),
 series:workspace('market-intelligence','market-indicator-backtests'),conformal:workspace('market-intelligence','market-indicator-backtests'),backtest:workspace('market-intelligence','market-indicator-backtests'),
 ply:workspace('vaea-architecture'),clt:workspace('vaea-clt'),materials:workspace('vaea-clt',null,{view:'materials'}),cure:native('#factory/7','m5-fault'),fea:workspace('vaea-analysis'),changes:workspace('vaea-cad',null,{view:'revision'}),
 plc:native('#factory/7','m5-fault'),can:native('#factory/7','m5-board'),pcb:native('#factory/7','m5-pcb'),robot:native('#factory/7','Robotics · three offline cells',{heading:true}),hmi:native('#factory/7','m5-board'),telemetry:native('#factory/6','v8-equipment-status',{sourcePattern:'m34-result'}),
 ...Object.fromEntries(Array.from({length:7},(_,i)=>['lab'+(i+3),native('#factory/7','m5-method',{selection:String(i)})])),
 missions:workspace('missions'),exchange:workspace('agent-exchange'),receipts:native('#workforce/4','m7-mission-output'),competency:native('#academy/4','Role learning station',{heading:true}),exercises:workspace('workforce-exercise'),learning:native('#academy/5','Canonical dataset explorer',{heading:true}),
 memory:native('#jarvis/5','m8-history-q'),conversation:native('#jarvis/4','m8-ledger-agent'),voice:native('#jarvis/6','m8-speech-text'),multimodal:native('#jarvis/6','m8-file'),
 autonomy:native('#jarvis/7','A01–A10 autonomy qualification',{heading:true}),sandbox:workspace('l5-lab'),providers:native('#jarvis/7','Unified model gateway',{heading:true}),
 graph:workspace('neural-knowledge','brain-source-graph'),library:workspace('neural-knowledge','brain-repository-search'),graphify:workspace('neural-knowledge','graphify-code-lens-neural'),
 retrieval:native('#jarvis/5','m8-memory-q'),lora:native('#academy/7','Recorded model adaptation and safety failures',{heading:true}),rl:native('#academy/7','m9-episodes'),evaluation:native('#academy/6','m9-pairs'),
 approvals:workspace('founder-console','founder-decision-queue'),risk:hold('No dedicated V8 risk register has been independently identified. The G3 corrective-action workspace is not a substitute.'),identity:native('#governance/4','Identity and session assurance',{heading:true}),
 ncr:hold('Dedicated NCR/CAPA workflow is not qualified in V8. Source discrepancies are not an NCR register.'),inspection:workspace('vaea-analysis'),release:workspace('founder-console','g3-action-heading'),dpp:native('#factory/8','m6-id'),commission:native('#factory/5','Equipment reconciliation',{heading:true}),
 audit:workspace('founder-console','g3-source-heading'),qualification:workspace('founder-console','g3-intelligence-panel'),recovery:workspace('prelaunch','launch-brief'),schedule:native('#factory/6','v8-schedule-planning',{sourcePattern:'m34-result'}),
 vyndi:provider('vyndi'),windmill:probe('windmill'),automation:provider('activepieces'),spark:provider('spark'),google:probe('google'),slack:workspace('slack-qualification'),ontology:workspace('neural-knowledge','brain-source-summary'),dify:provider('dify'),github:provider('github'),
 workers:provider('cloudflare'),r2:provider('cloudflare'),db:provider('supabase'),secrets:provider('infisical'),obs:provider('grafana'),ci:native('#systems/5','Infrastructure and deployment',{heading:true}),
});
export function slotRoute(key,domain){if(typeof key!=='string')return null;if(key==='providers'&&domain==='systems')return native('#systems/4','m10-provider');return Object.hasOwn(SLOT_ROUTES,key)?SLOT_ROUTES[key]:Object.hasOwn(GENERIC_ROUTES,key)?GENERIC_ROUTES[key]:null;}
export function slotHash(key,domain){const r=slotRoute(key,domain);return r?.kind==='native'?r.hash+'/'+key:r?.kind==='workspace'?'#tool/'+r.tool+'/'+key:null;}
export function focusNativeSlot(doc,r){
 if(r?.kind!=='native')return false;
 let target;
 if(r.heading)target=[...doc.querySelectorAll('#view h2,#view h3')].find(el=>el.textContent.trim()===r.anchor);
 else if(r.selector)target=doc.querySelector?.('['+r.anchor+']');
 else target=doc.getElementById(r.anchor);
 if(!target)return false;
 if(r.selection!==undefined&&target.tagName==='SELECT'){
  if(![...target.options].some(o=>o.value===r.selection)&&r.anchor==='m10-provider'){const filter=doc.getElementById('m10-filter');if(filter){filter.value='all';filter.dispatchEvent(new Event('change',{bubbles:true}));target=doc.getElementById(r.anchor);}}
  if(!target||![...target.options].some(o=>o.value===r.selection))return false;
  target.value=r.selection;target.dispatchEvent(new Event('change',{bubbles:true}));
 }
 target.scrollIntoView?.({block:'start',behavior:'auto'});if(!['BUTTON','INPUT','SELECT','TEXTAREA','A'].includes(target.tagName))target.setAttribute?.('tabindex','-1');target.focus?.({preventScroll:true});
 return true;
}
