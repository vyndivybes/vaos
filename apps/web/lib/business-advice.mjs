/** Governed, read-only founder advisory. Deliberately does not turn row
 * counts into company-wide balances or six-month production forecasts.
 */
import {VOICE_DOMAIN_ACTIONS,interpretVoiceRecords} from './voice-intelligence.mjs';
import {planAdaptiveReads} from './adaptive-read-planner.mjs';
export const ADVISORY_LANGUAGES=Object.freeze({
 en:{name:'English',speech:'en-IN',ai:null},
 ta:{name:'தமிழ்',speech:'ta-IN',ai:'tam_Taml'},
 ml:{name:'മലയാളം',speech:'ml-IN',ai:'mal_Mlym'},
 hi:{name:'हिन्दी',speech:'hi-IN',ai:'hin_Deva'},
});
const advisors=[
 {domain:'procurement',priority:['procurement','inventory','production'],re:/\b(procure|supply|supplier|purchase|shortage|material|vendor)/i},
 {domain:'commercial',priority:['commercial','production','inventory'],re:/\b(sales|orders?|customers?|demand|market|revenue|crm|pricing)/i},
 {domain:'finance',priority:['finance','commercial','procurement'],re:/\b(cash|budget|fund|profit|financ|expense|liquid|invoice)/i},
 {domain:'production',priority:['production','procurement','inventory'],re:/\b(production|manufactur|job cards?|capacity|quality|assembly)/i},
 {domain:'inventory',priority:['inventory','procurement','commercial'],re:/\b(inventory|stock|warehouse|turnover)/i},
 {domain:'people',priority:['people','production','finance'],re:/\b(hr|human resource|headcount|workforce|staff|payroll)/i},
];
const planning=/\b(plan|planning|forecast|predict|projection|scenario|what if|better way|optimis|optimiz|improv|recommend|advis|strategy|strategic|compare|benchmark|industry|market trend|business analysis|web research|research online)/i;
const deny=/\b(approve|reject|pay|transfer|execute|dispatch|submit|delete|deploy|authorize|authorise|secret|api key|password|token)\b/i;

/** Startup advice is a conditional plan, never an observation of actual performance. */
export function startupPlanningTopic(q){
 if(typeof q!=='string'||q.length>300||q.trim().length<5||deny.test(q))return null;
 const context=/\b(startup|start-up|prelaunch|pre-launch|(?:start|launch|grow|advance|run) (?:my|our|the) (?:company|business))\b/i;
 const intent=/\b(plan(?:s|ning)?|projections?|forecast(?:s|ing)?|strategy|roadmap|milestones?|priorities|feedback|next steps|what should (?:i|we) do)\b/i;
 const direct=/\bwhat should (?:i|we) do (?:today|next)\b.*\b(?:company|business|startup)\b/i;
 const launchHelp=/\b(?:how (?:do|can|should) (?:i|we)|help (?:me|us)(?: to)?)\s+(?:start|launch|grow|advance|run)(?:\s+and\s+run)?\s+(?:my|our|the)\s+(?:company|business)\b/i;
 if(!(direct.test(q)||launchHelp.test(q)||(context.test(q)&&intent.test(q))))return null;
 if(/\b(cash|runway|finance|funding|budget|costs?|capital)\b/i.test(q))return 'CASH';
 if(/\b(customers?|sales|demand|pricing|market|leads?)\b/i.test(q))return 'CUSTOMER';
 if(/\b(product|prototype|engineering|production|manufacturing|design)\b/i.test(q))return 'PRODUCT';
 if(/\b(operations|staffing|hiring|supplier|procurement|workforce)\b/i.test(q))return 'OPERATIONS';
 return 'GENERAL';
}
const startupActions=Object.freeze({
 CASH:{label:'Cash and funding',today:'List available cash, unavoidable expenses, supplier quotations and funding dependencies; separate confirmed funds from proposed funds.',
  milestones:['Establish opening cash, monthly burn and a spending ceiling.','Compare a lean prototype budget with a phased funding plan; resolve material cost uncertainty.','Review actual cash movement against the plan and revise the next gate.']},
 CUSTOMER:{label:'Customer validation',today:'Define the target customer, interview prospects and record willingness to pay without treating interest as an order.',
  milestones:['Validate the customer problem, positioning and price assumptions.','Compare demand signals, conversion assumptions and prototype feedback.','Review signed demand evidence before deciding how much capacity to reserve.']},
 PRODUCT:{label:'Product validation',today:'Identify the next prototype experiment and the engineering, quality and material evidence needed to run it.',
  milestones:['Complete the product requirements and risk-ranked validation plan.','Validate a prototype within the available budget and document test results.','Review design, quality and cost evidence before the next controlled engineering gate.']},
 OPERATIONS:{label:'Operational readiness',today:'Map essential roles, supplier options, dependencies and the next accountable deliverable.',
  milestones:['Define owners, processes, supplier shortlist and essential resources.','Collect lead-time evidence and compare make-or-buy alternatives.','Review readiness and cost against demand before expanding commitments.']},
});
export function buildStartupPlanningAdvice(focus){
 if(!['GENERAL',...Object.keys(startupActions)].includes(focus))throw Error('STARTUP_TOPIC_INVALID');
 const primary=focus==='GENERAL'?'CASH':focus;
 const chosen=startupActions[primary];
 return {schemaVersion:'VAOS_STARTUP_ADVISORY_V1',classification:'ASSUMPTION_BASED_PLAN',
  focus,priority:primary,today:chosen.today,
  tracks:Object.entries(startupActions).map(([id,v])=>({id,label:v.label,nextAction:v.today})),
  firstWeek:[
   {day:1,owner:'Founder / Finance',deliverable:'Opening cash and funding register: actual cash, confirmed receipts, unavoidable expenses, spending ceiling and funding gaps. Keep proposed funding separate.'},
   {day:2,owner:'Engineering / Quality',deliverable:'Product requirements, candidate BOM, prototype validation gate and missing test evidence; separate simulation from actual records.'},
   {day:3,owner:'Procurement',deliverable:'Draft supplier shortlist, material requirements, quotation and lead-time comparison; no supplier commitment.'},
   {day:4,owner:'Commercial',deliverable:'Target customer and interview plan; record price and demand evidence separately from orders.'},
   {day:5,owner:'Operations / Project',deliverable:'One accountable milestone, dependencies, resource requirements and due date; defer unvalidated expansion.'},
   {day:6,owner:'Finance / Risk',deliverable:'Compare cash runway and prototype alternatives using founder-confirmed assumptions; list risks and decisions.'},
   {day:7,owner:'Founder / JARVIS',deliverable:'Review actual evidence versus plan, mark completed only with proof, and choose the next gated milestone.'}
  ],
  milestones:chosen.milestones.map((action,i)=>({horizonDays:[30,60,90][i],action})),
  outlooks:[
   {scenario:'CONSERVATIVE',assumption:'Funding or validation is delayed and demand remains unconfirmed.',implication:'Protect cash, narrow scope and defer nonessential spending.'},
   {scenario:'BASE',assumption:'Funding and prototype validation progress in stages with credible customer feedback.',implication:'Advance one milestone at a time; reforecast after reviewing evidence.'},
   {scenario:'OPTIMISTIC',assumption:'Funding, validated prototype results and signed demand meet the planned gates.',implication:'Evaluate controlled capacity expansion; do not commit before approval.'}
  ],
  projectionInputs:['Opening cash','Confirmed funding and receipt dates','Monthly fixed expenses','Planned units by month','Unit selling price and variable cost','Collection and supplier payment timing','Capacity and validation constraints'],
  projectionMethods:['Monthly closing cash = opening cash + receipts - payments','Contribution per unit = selling price - variable cost','Break-even units = fixed costs / positive contribution per unit'],
  forecastQualified:false,actualsVerified:false,actionAuthorized:false,aiReview:null};
}
export function formatStartupPlanningAdvice(plan){
 const parts=['Startup planning — conditional advice, not verified operating performance.',
  'DO FIRST — '+plan.today,
  'FIRST WEEK — '+(plan.firstWeek||[]).map(d=>'Day '+d.day+' ['+d.owner+']: '+d.deliverable).join('\n'),
  '30/60/90-DAY PLAN — '+plan.milestones.map(m=>'Day '+m.horizonDays+': '+m.action).join(' '),
  'SIX-MONTH OPERATING OUTLOOK — '+plan.outlooks.map(o=>o.scenario+': If '+o.assumption+' '+o.implication).join(' '),
  'PROJECTION INPUTS — '+plan.projectionInputs.join('; ')+'. No numerical forecast is asserted without these founder-supplied assumptions.',
  'PROJECTION METHOD — '+plan.projectionMethods.join('; ')+'.',
  'FEEDBACK — Validate the riskiest assumption first, record the result, compare planned versus actual evidence, and revise the plan at each milestone.'];
 if(plan.aiReview)parts.push('AI REVIEW — Unverified advisory feedback. Suggested priority: '+plan.aiReview.priority+'. '+plan.aiReview.rationale+' '+plan.aiReview.feedback);
 parts.push('LIMITS — No ERP history is required for this proposal. No actual revenue, cash balance, approval or business action is claimed.');
 return parts.join('\n\n');
}


/** Compare bounded company evidence with general practices, not an audited benchmark. */
export function isVyndiAiComparison(q){
 return typeof q==='string'&&q.length>=5&&q.length<=300&&!deny.test(q)
  &&(
   (/\b(?:vyndi\s*os|vyndi)\b/i.test(q)&&/\b(?:ai|artificial intelligence|best practices?|general knowledge)\b/i.test(q)&&/\b(?:compare|comparison|benchmark|contrast|gap analysis)\b/i.test(q))
   ||(/\b(?:vyndi\s*os|vyndi|startup|our company|my company|our business|my business)\b/i.test(q)&&/\b(?:innovation|innovate|value addition|value creation|problem.solving|improvement opportunities|continuous improvement)\b/i.test(q))
  );
}
export const VYNDI_COMPARISON_DOMAINS=Object.freeze(['finance','commercial','procurement','inventory','production']);
const comparisonGuidance=Object.freeze({
 finance:{practice:'Reconcile opening cash, cash receipts, liabilities and monthly burn before committing expenditure.',gap:'Ledger and journal counts do not establish available cash or runway.',next:'Prepare a cash-flow scenario from confirmed opening funds and dated payment obligations.'},
 commercial:{practice:'Validate customer demand, price sensitivity and conversion before scaling capacity.',gap:'Selected order records and status labels do not prove real sales or collected revenue.',next:'Separate prelaunch or test orders from signed customer demand; test willingness to pay.'},
 procurement:{practice:'Compare qualified suppliers, actual quotations, lead times and released material requirements.',gap:'Shortage lines do not establish supplier quotations, purchase commitments or approved material requirements.',next:'Reconcile shortage lines with the applicable BOM and request internal quotation comparisons.'},
 inventory:{practice:'Verify quantities, reservations, condition and traceability before relying on available stock.',gap:'Selected inventory balance records do not establish physical stock or usable released material.',next:'Reconcile the relevant physical stock and reservations against controlled material requirements.'},
 production:{practice:'Validate prototype design, process capability, capacity and quality gates before committing build dates.',gap:'Selected job cards do not establish finished units, validated yield or approved engineering release.',next:'Identify the next prototype milestone and its material, engineering and inspection dependencies.'}
});
export function buildVyndiAiComparison({observations=[],aiReview=null}={}){
 const rows=VYNDI_COMPARISON_DOMAINS.map(domain=>{
  const o=observations.find(x=>x?.domain===domain);
  const count=o?.observation?.recordsObserved;
  const observed=o?.status==='OBSERVED'&&Number.isSafeInteger(count)&&count>=0&&count<=1000
   &&typeof o.sourceAuthority==='string'&&/^[a-zA-Z][a-zA-Z0-9_]{1,100}$/.test(o.sourceAuthority);
  const g=comparisonGuidance[domain];
  return {domain,evidenceState:observed?(count===0?'NO_SELECTED_RECORDS':'OBSERVED_BOUNDED'):'SOURCE_UNAVAILABLE',
   recordsObserved:observed?count:null,sourceAuthority:observed?o.sourceAuthority:null,
   recordedEvidence:observed?(count===0?'No selected records returned; completeness is not established.':String(o.observation.summary||'Selected records observed.').slice(0,180)):'Signed source unavailable; no conclusion about actual performance.',
   guidanceClass:'GENERAL_PRACTICE_NOT_VERIFIED_BENCHMARK',generalPractice:g.practice,
   evidenceGap:g.gap,nextAction:g.next,actualsCertified:false,actionAuthorized:false};
 });
 return {schemaVersion:'VAOS_VYNDI_AI_COMPARISON_V1',classification:'CONDITIONAL_EVIDENCE_COMPARISON',
  rows,sourceCoverage:{observed:rows.filter(r=>r.evidenceState!=='SOURCE_UNAVAILABLE').length,requested:rows.length},
  aiReview,forecastQualified:false,actualsCertified:false,actionAuthorized:false};
}
export function formatVyndiAiComparison(report){
 const rows=report.rows.map(r=>r.domain.toUpperCase()+' — '+r.evidenceState+'. VYNDI OS: '+r.recordedEvidence+
  ' AI/general guidance: '+r.generalPractice+' Evidence gap: '+r.evidenceGap+' Next: '+r.nextAction);
 return ['VYNDI OS / AI KNOWLEDGE COMPARISON — Conditional review; recorded observations are bounded and may include prelaunch or simulated data.',
  ...rows,
  report.aiReview?'AI REVIEW — Model-generated advice, not independent evidence: '+report.aiReview.rationale+' '+report.aiReview.feedback:
   'AI REVIEW — Model review unavailable or not admitted; general practices and evidence-gap analysis remain available.',
  'LIMITS — No independently verified industry benchmark, actuals certification, numerical forecast or business authorization.'].join('\n\n');
}


const innovationExperiments=Object.freeze({
 finance:{owner:'finance',idea:'Stage-gated cash allocation',hypothesis:'Funding timing or untracked commitments may constrain the prototype more than the headline budget.',experiment:'Use the existing budget worksheet to compare a lean prototype path with phased funding; include dated receipts and obligations.',metric:'Lowest projected monthly closing cash and funding gap',expectedValue:'Earlier detection of cash shortfalls and avoidable commitments.',alternative:'Defer optional scope and compare a milestone-funded plan.'},
 commercial:{owner:'commercial',idea:'Customer discovery before capacity investment',hypothesis:'Product positioning or price may not yet match a validated buyer need.',experiment:'Compare two value propositions in founder-approved customer interviews; record stated willingness to pay separately from orders.',metric:'Qualified interest and willingness-to-pay responses per interview',expectedValue:'Better product-market fit and reduced premature inventory investment.',alternative:'Test a narrower rider segment before a wider launch.'},
 procurement:{owner:'procurement',idea:'Material yield and sourcing alternatives',hypothesis:'Material utilization or supplier constraints may affect prototype cost and readiness.',experiment:'Compare proposed composite cut nesting and qualified material/supplier alternatives in a worksheet; verify equivalence through engineering review.',metric:'Calculated scrap fraction, quoted cost and dated lead time for equivalent requirements',expectedValue:'Potential material waste reduction and more resilient supply.',alternative:'Compare smaller qualified batches with consolidated sourcing.'},
 inventory:{owner:'inventory',idea:'Lean traceability and point-of-use kits',hypothesis:'Unclear location, lot status or reservation may cause avoidable search and handling.',experiment:'Create a sample digital kit and lot traceability workflow using existing records or a clearly synthetic fixture; test retrieval and reconciliation.',metric:'Retrieval time and stock-to-kit discrepancy count',expectedValue:'Potential reduction in search effort and traceability errors.',alternative:'Compare a centralized store with staged point-of-use kits.'},
 production:{owner:'production',idea:'Digital twin bottleneck and quality experiments',hypothesis:'Station imbalance, material delay or inspection rework may limit future throughput; the actual constraint is not yet established.',experiment:'Use the existing digital twin to simulate baseline, station balancing and inspection-gate placement under declared assumptions; do not alter production.',metric:'Simulated throughput, queue time and utilization; later compare measured prototype yield',expectedValue:'Better capacity decisions and lower risk of investing in the wrong bottleneck.',alternative:'Compare staged prototype cells with parallel assembly and earlier quality checks.'}
});
export function buildStartupInnovation(comparison){
 const opportunities=comparison.rows.map(row=>{
  const e=innovationExperiments[row.domain];
  return {domain:row.domain,sourceEvidenceState:row.evidenceState,...e,
   classification:'PROPOSED_EXPERIMENT',firstStep:row.evidenceState==='SOURCE_UNAVAILABLE'?'Obtain the relevant baseline or use a labelled synthetic scenario.':'Verify the selected records and establish the baseline.',
   baseline:null,measuredResult:null,estimatedSavingsINR:null,rootCauseVerified:false,actionAuthorized:false};
 });
 return {schemaVersion:'VAOS_STARTUP_INNOVATION_V1',opportunities,
  method:'Define problem, establish baseline, test causal hypotheses, compare alternatives, measure results, review and revise.',
  benefitsVerified:false,experimentsExecuted:false,actionAuthorized:false};
}
export function formatStartupInnovation(innovation){
 return ['INNOVATION OPPORTUNITIES — Proposed low-cost experiments; benefits and causes remain unverified.',
  ...innovation.opportunities.map(o=>o.idea.toUpperCase()+' — '+o.hypothesis+' Test: '+o.experiment+' Measure: '+o.metric+'. Potential value: '+o.expectedValue+' Alternative: '+o.alternative+' Owner: '+o.owner+'.'),
  'VALIDATION — Establish the baseline, compare results and retain evidence before claiming savings or adopting a change.'].join('\n\n');
}

export function isAdvisoryQuestion(q){return typeof q==='string'&&q.trim().length>=5&&q.length<=300&&!deny.test(q)&& (isVyndiAiComparison(q)||startupPlanningTopic(q)!==null||planning.test(q)||planAdaptiveReads(q).domains.length>=2);}
export function chooseAdviceSources(question){
 const adaptive=planAdaptiveReads(question);
 // Compound questions query multiple relevant signed business sources, even if
 // phrased without the old rigid group/finance/procurement priority keywords.
 if(adaptive.state==='PLANNED'&&adaptive.domains.length>=2){
  return adaptive.domains.filter(domain=>domain!=='engineering'&&VOICE_DOMAIN_ACTIONS[domain])
   .map(domain=>({domain,actionType:VOICE_DOMAIN_ACTIONS[domain]}));
 }
 if(/\b(group|all divisions|whole company|business analysis|enterprise|company.wide)\b/i.test(question||''))
  return ['finance','commercial','procurement','production'].map(domain=>({domain,actionType:VOICE_DOMAIN_ACTIONS[domain]}));
 const match=/\b(manufactur|production|job cards?|capacity|assembly|shop floor)\b/i.test(question||'')
  ?advisors.find(x=>x.domain==='production')
  :advisors.find(x=>x.re.test(question||''))||advisors[0];
 return match.priority.map(domain=>({domain,actionType:VOICE_DOMAIN_ACTIONS[domain]}));
}
// External industry news is separate from the company's signed business data.
export function isPublicIndustryResearchQuestion(q){
 return typeof q==='string'&&q.length<=300
  &&/\b(?:news|headlines|latest|recent|current|trends?|industry)\b/i.test(q)
  &&/\b(?:industry|market|sector|aerospace|aviation|avionics|composites?|carbon\s+(?:fiber|fibre)|retail\s+automation|supermarket|software|saas)\b/i.test(q)
  &&!/\b(?:our|my|vaos|vyndi|production|inventory|purchase|supplier|sales|finance|cash|job cards?)\b/i.test(q);
}
export function externalTopic(question){
 // A strict, public topic: never send founder questions, prices, project
 // names or any ERP data to unauthenticated internet services.
 const q=question||'';
 if(/\b(software|saas|agentic|erp|cloud|ai service)\b/i.test(q))return 'India small business software market';
 if(/\b(aerospace|aviation|avionics|aircraft|mro|airlines?)\b/i.test(q))return 'India aerospace avionics and aircraft maintenance industry';
 if(/\b(composites?|carbon fiber|carbon fibre|prepreg|resin systems?)\b/i.test(q))return 'India carbon fiber composites materials industry';
 if(/\b(supermarket|grocery retail|retail automation)\b/i.test(q))return 'India supermarket retail automation industry';
 return 'India bicycle manufacturing market';
}
export function extractScenario(q){
 const m=String(q||'').match(/(?:growth?|grows?|increas(?:e|es)|uplift|higher|rise)[^%\n]{0,28}?(\d{1,4})\s*%|(\d{1,4})\s*%[^.\n]{0,30}?(?:growth?|grows?|increas(?:e|es)|uplift|higher|rise)/i);
 const pct=Number(m?.[1]||m?.[2]);
 return {increasePct:Number.isInteger(pct)&&pct>0&&pct<=100?pct:null};
}
export function observeAdviceDomain(domain,data){
 if(!Object.hasOwn(VOICE_DOMAIN_ACTIONS,domain))throw Error('ADVISORY_SOURCE_INVALID');
 // Interpret validates the bounded signed contract before any summarization.
 const observed=interpretVoiceRecords(domain,data,{limit:50});
 let confirmedUnits=null,summary='',details={};
 const label=(count,thing)=>count+' '+thing+(count===1?'':'s');
 const rows=observed.recordsObserved;
 if(domain==='commercial'){
  const records=data.records;
  if(records.every(x=>Number.isSafeInteger(Number(x.units))&&Number(x.units)>=0)){
   confirmedUnits=records.filter(x=>String(x.status||'').toLowerCase()==='confirmed')
    .reduce((t,x)=>t+Number(x.units),0);
   if(!Number.isSafeInteger(confirmedUnits))confirmedUnits=null;
  }
  const confirmed=records.filter(x=>String(x.status||'').toLowerCase()==='confirmed').length;
  summary=label(rows,'sales order')+' ('+confirmed+' confirmed); '+
   (confirmedUnits===null?'confirmed unit total unverified':confirmedUnits+' confirmed ordered units');
  details={confirmedOrders:confirmed};
 }else if(domain==='procurement')summary=label(rows,'shortage line')+' (material)';
 else if(domain==='production')summary=label(rows,'production job card');
 else if(domain==='inventory')summary=label(rows,'inventory-balance record');
 else if(domain==='finance'){
  const ledger=data.ledger.length,journals=data.journals.length;
  summary=ledger+' general-ledger entries and '+journals+' journals';
 }else if(domain==='people')summary=rows+' HR personnel records (not verified active headcount)';
 else if(domain==='maintenance')summary=(data.workOrders?.length||0)+' maintenance work orders';
 else summary=rows+' verified '+domain+' records';
 return {recordsObserved:rows,confirmedUnits,summary,...details};
}
const alternatives={
 procurement:['First reconcile shortage lines against reserved stock and approved BOM requirements; prioritize materials blocking active job cards.','Then compare supplier lead time and qualification evidence before deciding whether to source alternatives.'],
 commercial:['First confirm which customer orders are genuinely committed before increasing capacity or purchasing stock.','Then compare demand assumptions against the controlled material and manufacturing plan.'],
 finance:['First reconcile journal postings and cash/bank evidence before forecasting runway or committing expenditure.','Then stress-test expenditure delays and payment timing against an approved opening cash position.'],
 production:['First reconcile open job cards against material availability and engineering release gates.','Then compare capacity or outsourcing scenarios only after yield, takt time and tooling readiness are verified.'],
 inventory:['First reconcile stock balances and reservations against production shortage demand.','Then test replenishment cadence and material aging before raising procurement requests.'],
 people:['First confirm role readiness and skills coverage for the approved production plan.','Then compare staff workload and qualification requirements before recommending additional hiring.'],
};
export function checkTranslation(original,translated){
 if(typeof original!=='string'||typeof translated!=='string'||translated.length<12||translated.length>3800
 ||/\b(approved and paid|certified for release|execute payment|automatic approval)\b/i.test(translated))return false;
 const numbers=s=>(s.match(/\d+(?:\.\d+)?/g)||[]).sort().join(',');
 return numbers(original)===numbers(translated);
}
export function buildAdvisoryReport({question,sources=[],web=[]}={}){
 const q=String(question||'');
 const group=/\b(group|all divisions|whole company|business analysis|enterprise|company.wide)\b/i.test(q);
 // Specific operating-domain terms win over generic "market" and "compare".
 const selected=/\b(manufactur|production|job cards?|capacity|assembly|shop floor)\b/i.test(q)?advisors.find(x=>x.domain==='production'):
  advisors.find(x=>x.re.test(q))||advisors[0];
 const active=sources.filter(x=>x&&x.status==='OBSERVED'&&x.observation);
 const missing=sources.filter(x=>!x||x.status!=='OBSERVED').map(x=>x?.domain).filter(Boolean);
 const byDomain=new Map(active.map(x=>[x.domain,x.observation]));
 const scenario=extractScenario(q);
 const evidence=active.slice(0,4).map(x=>String(x.observation.summary||'').slice(0,110))
  .filter(Boolean);
 const fallback='No qualified live business observation was returned. I cannot assert current performance.';
 const headline=group?'Reconcile finances, operating constraints and division attribution before committing resources.':
  selected.domain==='procurement'?'Clear production-critical shortage lines first.':
  selected.domain==='production'?'Confirm what blocks job cards before expanding capacity.':
  selected.domain==='commercial'?'Verify committed orders before raising production or inventory.':
  selected.domain==='finance'?'Reconcile cash evidence before committing spending.':
  selected.domain==='inventory'?'Reconcile stock, reservations and actual shortages.':
  'Verify workforce skills and approved staffing needs.';
 const [first,second]=group?[
  'Reconcile company-wide accounting and tag transactions, stock and jobs to the relevant division; rank material shortages by the job cards they block.',
  'Compare staffing, lead times, validated engineering release gates and capacity before adding expense or committing delivery dates.'
 ]:alternatives[selected.domain]||alternatives.procurement;
 const known=active.length?evidence.join('; ')+'.':fallback;
 const parts=['Business review (read-only)','DECISION — '+headline,
  'KEY EVIDENCE — '+known,'DO FIRST — '+first,'ALTERNATIVE — '+second];
 let forecastQualified=false;
 let scenarioSummary='';
 if(scenario.increasePct!==null){
  const base=byDomain.get('commercial')?.confirmedUnits;
  if(Number.isSafeInteger(base)&&base>=0){
   const projected=+(base*(1+scenario.increasePct/100)).toFixed(2);
   scenarioSummary=base+' confirmed ordered units with '+scenario.increasePct+
    '% growth imply '+projected+' units (illustrative only). Period, conversion, supply and capacity are unverified.';
   parts.push('WHAT-IF — What-if scenario, not an approved forecast: '+scenarioSummary);
  }else{
   scenarioSummary='What-if scenario cannot be quantified because qualified confirmed order-unit data is unavailable.';
   parts.push('WHAT-IF — '+scenarioSummary);
  }
 }else if(/\bforecast|predict|projection|next (?:six|6|three|3|twelve|12) months?\b/i.test(q)){
  scenarioSummary='I cannot verify a six-month forecast from bounded rows without period history, a baseline and verified capacity.';
  parts.push('FORECAST — '+scenarioSummary);
 }
 const webSources=Array.isArray(web)?web.filter(x=>x&&typeof x.title==='string'
  &&/^https:\/\/news\.google\.com\/rss\/articles\/[A-Za-z0-9_-]+/.test(x.url||'')).slice(0,3):[];
 const asksWeb=/\b(compare|market|web|industry|benchmark|research online)\b/i.test(q);
 if(webSources.length)
  parts.push('WEB CHECK — '+webSources.map((x,i)=>'['+(i+1)+'] '+x.title.slice(0,95)).join('; ')+
   '. headline-level context only: independently verify underlying reports before comparing suppliers or prices.');
 else if(asksWeb)
  parts.push('WEB CHECK — No independently qualifying current public sources were retrieved. This is not a verified market comparison.');
 if(missing.length)parts.push('DATA GAPS / HOLD — '+missing.join(', ')+'. Unavailable sources do not imply zero risk.');
 const cautions=group?'Division attribution, internal-transfer elimination, cash, revenue and group profit remain unqualified.':
  selected.domain==='finance'?'Entry counts do not establish cash, revenue, profit or budget variance.':
  selected.domain==='procurement'?'Shortage lines are not distinct material quantities or confirmed production stoppages.':
  selected.domain==='production'?'Job-card counts do not establish finished output, capacity or release approval.':
  'Observed order, stock or headcount rows are not a complete audited total.';
 parts.push('LIMITS — '+cautions+' These are recent/selected records, not a certified forecast. Advisory only; no business changes made.');
 const spokenAnswer=(active.length?headline+' '+evidence.slice(0,2).join('; ')+'. ':'I cannot verify current business performance. ')+
  (scenarioSummary?scenarioSummary+' ':'')+'First step: '+first;
 return {status:active.length?'OBSERVED':'HOLD',answer:parts.join('\n\n'),
  spokenAnswer:spokenAnswer.slice(0,330),keyEvidence:evidence,decisionHeadline:headline,
  sourceSystem:'BUSINESS_ADVISORY',advisoryOnly:true,readOnly:true,actionAuthorized:false,
  forecastQualified,scenario,sourceCoverage:{observed:active.length,requested:sources.length},
  webSources,webEvidenceClass:'UNVERIFIED_HEADLINE_CONTEXT',decision:'HUMAN_REVIEW_REQUIRED'};
}
