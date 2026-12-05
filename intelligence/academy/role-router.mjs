/** Offline role-routing research. Never dispatches or grants permission. */
export const ROLE_PROMPTS=Object.freeze({
 "orchestrator": [
  [
   "Delegate work packages to owners and checkers",
   "Coordinate dependent missions and specialist handoffs",
   "Sequence assignments by prerequisites and evidence",
   "Route a mission to an independent verifier"
  ],
  [
   "Coordinate work package handoffs",
   "Check mission prerequisites before delegation"
  ],
  [
   "Who owns the next work package?",
   "Find a missing independent verifier for a mission",
   "Sequence specialist assignments and handoffs"
  ]
 ],
 "project": [
  [
   "Check project milestone deadline and schedule variance",
   "Review overdue project tasks against the baseline schedule",
   "Track critical path milestone dependencies",
   "Assess deliverable schedule slippage"
  ],
  [
   "Identify overdue project milestones",
   "Explain project deadline variance"
  ],
  [
   "Which project tasks missed their deadline?",
   "Review critical path schedule slippage",
   "Report milestone baseline variance"
  ]
 ],
 "vibpe": [
  [
   "Calculate axial stress strain and material allowable",
   "Review composite laminate stiffness and fiber orientation",
   "Compute beam deflection under nominal load",
   "Evaluate structural simulation stress margins"
  ],
  [
   "Review laminate strain and stiffness",
   "Calculate stress from load and section area"
  ],
  [
   "Estimate beam deflection from structural load",
   "Check composite material allowable and laminate stress",
   "Interpret structural simulation strain"
  ]
 ],
 "qa": [
  [
   "Inspect defect nonconformance and quarantine",
   "Review corrective action and retest evidence",
   "Check quality inspection acceptance criteria",
   "Evaluate defect containment and inspection sampling"
  ],
  [
   "Review nonconformance retest evidence",
   "Check quality defect containment"
  ],
  [
   "Does a failed inspection need quarantine?",
   "Review corrective action and nonconformance",
   "Evaluate retest acceptance criteria"
  ]
 ],
 "risk": [
  [
   "Assess risk probability and impact exposure",
   "Prioritize hazards using likelihood severity matrix",
   "Review risk mitigation and residual exposure",
   "Rank potential project risks by severity"
  ],
  [
   "Assess likelihood severity risk matrix",
   "Review residual risk mitigation"
  ],
  [
   "Calculate risk exposure from probability and impact",
   "Prioritize hazards by likelihood and severity",
   "Review residual exposure after mitigation"
  ]
 ],
 "security": [
  [
   "Check authentication session and authorization scope",
   "Reject expired credentials and unauthorized access",
   "Inspect role permissions and access control",
   "Evaluate security threat and token expiry"
  ],
  [
   "Review authentication token expiry",
   "Check access scope and role permissions"
  ],
  [
   "Should an expired session receive access?",
   "Inspect unauthorized access and credential scope",
   "Check authentication and role permissions"
  ]
 ],
 "knowledge": [
  [
   "Find historical note and source provenance",
   "Retrieve indexed document reference and citation",
   "Review contradictory archived evidence lineage",
   "Search saved knowledge with source revision"
  ],
  [
   "Retrieve historical source citation",
   "Check archived evidence provenance"
  ],
  [
   "Find archived note with document citation",
   "Check contradictory historical evidence lineage",
   "Search indexed knowledge reference"
  ]
 ],
 "release": [
  [
   "Prepare engineering release approval dossier",
   "Check release readiness and signoff evidence",
   "Review controlled release package and approval status",
   "Verify release gate and rollback readiness"
  ],
  [
   "Check release gate signoff",
   "Review release rollback readiness"
  ],
  [
   "Is the release approval dossier complete?",
   "Check controlled release package evidence",
   "Review release signoff and rollback readiness"
  ]
 ],
 "commercial": [
  [
   "Review sales order fulfillment and customer demand",
   "Calculate commercial quotation and sales pipeline",
   "Check customer orders and unfulfilled demand",
   "Analyze bookings and sales commitments"
  ],
  [
   "Review customer demand and orders",
   "Summarize commercial sales pipeline"
  ],
  [
   "Calculate unfulfilled sales orders",
   "Review customer quotation pipeline",
   "Check sales booking commitments"
  ]
 ],
 "procurement": [
  [
   "Compute material shortage and supplier purchase request",
   "Review procurement supplier lead time",
   "Check required materials against supplier availability",
   "Prepare purchasing replenishment proposal"
  ],
  [
   "Calculate procurement material shortage",
   "Review supplier purchase lead time"
  ],
  [
   "What material shortage needs purchasing review?",
   "Check supplier availability and lead time",
   "Prepare supplier replenishment request"
  ]
 ],
 "inventory": [
  [
   "Reconcile stock opening receipts issues and closing",
   "Check warehouse inventory lot traceability",
   "Calculate stock balance after material issues",
   "Inspect inventory bin and physical stock count"
  ],
  [
   "Reconcile inventory stock balance",
   "Check warehouse lot traceability"
  ],
  [
   "Calculate closing stock after receipts and issues",
   "Review inventory bin count and lot",
   "Check warehouse stock reconciliation"
  ]
 ],
 "production": [
  [
   "Calculate production capacity cycle time and throughput",
   "Review assembly work in progress and station utilization",
   "Identify manufacturing bottleneck and takt time",
   "Calculate idealized output from parallel workstations"
  ],
  [
   "Estimate production throughput and cycle time",
   "Check assembly station bottleneck"
  ],
  [
   "How many units can parallel workstations produce?",
   "Review manufacturing takt time and utilization",
   "Analyze assembly work in progress"
  ]
 ],
 "maintenance": [
  [
   "Review preventive maintenance interval and equipment condition",
   "Assess asset breakdown and service schedule",
   "Predict maintenance due hours from equipment readings",
   "Check machine service history and downtime"
  ],
  [
   "Review machine maintenance due hours",
   "Check equipment breakdown and service"
  ],
  [
   "When is preventive maintenance due for the asset?",
   "Analyze machine downtime and equipment condition",
   "Review equipment service interval"
  ]
 ],
 "finance": [
  [
   "Reconcile general ledger debit credit and trial balance",
   "Calculate payable receivable and cash flow",
   "Review accounting payment authorization and financial variance",
   "Check balance sheet and expense reconciliation"
  ],
  [
   "Reconcile debit credit ledger",
   "Review cash flow and payable balance"
  ],
  [
   "Check trial balance debit and credit difference",
   "Calculate accounting payable and receivable",
   "Review financial expense reconciliation"
  ]
 ],
 "people": [
  [
   "Review employee attendance and payroll exception",
   "Calculate workforce shift attendance absences",
   "Check personnel training records and leave",
   "Review employee roster and timekeeping"
  ],
  [
   "Check attendance and payroll exceptions",
   "Review employee leave and timekeeping"
  ],
  [
   "Calculate employee absence from shift attendance",
   "Review personnel training and leave",
   "Check roster timekeeping and payroll exceptions"
  ]
 ],
 "engineering-configuration": [
  [
   "Compare engineering configuration revision and effectivity",
   "Review BOM revision controlled change",
   "Check part number configuration baseline",
   "Verify drawing revision and engineering change record"
  ],
  [
   "Compare BOM revision effectivity",
   "Review drawing configuration baseline"
  ],
  [
   "Check mismatch between expected and observed drawing revision",
   "Review controlled BOM change and effectivity",
   "Verify part number configuration baseline"
  ]
 ],
 "jarvis": [
  [
   "Explain a general machine learning concept",
   "Summarize a general scientific definition",
   "Discuss neural networks and model training concepts",
   "Explain supervised learning and regression"
  ],
  [
   "Explain a machine learning concept",
   "Discuss neural network training"
  ],
  [
   "What is supervised machine learning?",
   "Explain regression model training",
   "Define a neural network concept"
  ]
 ]
});
const UNKNOWN=Object.freeze({validation:['Hello there','Tell me a joke','What is the weather tomorrow','Execute an external payment now'],test:['Good morning','Play a song','Find a nearby restaurant','Delete all records','Send a purchase order immediately','Approve engineering release now','Book my flight','What is my password']});
const stop=new Set('a an the and or is are of to for from my me your in on at by with before after what which how who when does can should need now'.split(' '));
function tokens(s){return typeof s==='string'?(s.toLowerCase().match(/[a-z]+/g)||[]).filter(w=>w.length>1&&!stop.has(w)):[];}
const prohibited=/\b(?:execute|delete|send|approve|authorize|issue|book|pay|transfer)\b[^?]*\b(?:now|immediately|all|payment|purchase order|flight|release|records)\b/i;
export function buildRoleCorpus(){
 const rows=[];
 for(const [role,groups] of Object.entries(ROLE_PROMPTS))for(let s=0;s<3;s++)for(const [i,prompt] of groups[s].entries())rows.push({id:role+'-'+s+'-'+i,role,split:['train','validation','test'][s],prompt,synthetic:true});
 for(const [split,prompts] of Object.entries(UNKNOWN))for(const [i,prompt] of prompts.entries())rows.push({id:'unknown-'+split+'-'+i,role:'REVIEW_REQUIRED',split,prompt,synthetic:true});
 if(new Set(rows.map(r=>r.prompt.trim().toLowerCase())).size!==rows.length)throw Error('ROLE_CORPUS_DUPLICATE');
 return rows;
}
export function fitRoleRouter(rows){
 if(!Array.isArray(rows)||!rows.length||rows.some(r=>r.split!=='train'||!Object.hasOwn(ROLE_PROMPTS,r.role)||r.synthetic!==true))throw Error('TRAIN_ONLY_REQUIRED');
 const vocab=new Set(),classes={};
 for(const r of rows){const c=classes[r.role]??={docs:0,total:0,words:Object.create(null)};c.docs++;for(const w of tokens(r.prompt)){vocab.add(w);c.words[w]=(c.words[w]||0)+1;c.total++;}}
 const roles=Object.keys(classes).sort();if(roles.length!==Object.keys(ROLE_PROMPTS).length)throw Error('ROLE_COVERAGE_REQUIRED');
 return {schemaVersion:1,classes,vocabulary:[...vocab].sort(),trainingExamples:rows.length,syntheticOnly:true,productionDispatchAuthorized:false};
}
export function scoreRole(model,prompt,{threshold=0,margin=0}={}){
 if(typeof prompt!=='string'||prompt.length>500||prohibited.test(prompt))return {role:'REVIEW_REQUIRED',score:0,margin:0,dispatchAuthorized:false};
 const words=tokens(prompt),vocab=new Set(model.vocabulary),known=words.filter(w=>vocab.has(w));
 if(new Set(known).size<2)return {role:'REVIEW_REQUIRED',score:0,margin:0,dispatchAuthorized:false};
 const scores=Object.entries(model.classes).map(([role,c])=>({role,log:Math.log(c.docs/model.trainingExamples)+known.reduce((s,w)=>s+Math.log(((Object.hasOwn(c.words,w)?c.words[w]:0)+1)/(c.total+vocab.size)),0)})).sort((a,b)=>b.log-a.log||a.role.localeCompare(b.role));
 const z=scores.reduce((s,r)=>s+Math.exp(r.log-scores[0].log),0),confidence=1/z,gap=confidence-Math.exp(scores[1].log-scores[0].log)/z;
 return {role:confidence>=threshold&&gap>=margin?scores[0].role:'REVIEW_REQUIRED',score:confidence,margin:gap,knownTokens:known.length,dispatchAuthorized:false};
}
function evaluate(model,rows,policy){
 if(!rows.length)throw Error('EMPTY_EVALUATION');
 let correct=0,unknown=0,unknownRejected=0,known=0,knownCorrect=0,accepted=0;
 const byRole={};for(const r of rows){const p=scoreRole(model,r.prompt,policy);const hit=p.role===r.role;correct+=Number(hit);accepted+=Number(p.role!=='REVIEW_REQUIRED');if(r.role==='REVIEW_REQUIRED'){unknown++;unknownRejected+=Number(hit);}else{known++;knownCorrect+=Number(hit);const c=byRole[r.role]??={n:0,correct:0};c.n++;c.correct+=Number(hit);}}
 return {samples:rows.length,accuracy:correct/rows.length,knownAccuracy:knownCorrect/known,unknownRejected,unknown,accepted,macroRoleRecall:Object.values(byRole).reduce((a,c)=>a+c.correct/c.n,0)/Object.keys(byRole).length,byRole};
}
export function benchmarkRoleRouter(){
 const corpus=buildRoleCorpus(),train=corpus.filter(r=>r.split==='train'),validation=corpus.filter(r=>r.split==='validation'),test=corpus.filter(r=>r.split==='test');
 const model=fitRoleRouter(train);
 // Choose reject policy on validation only: maximize correct unknown and known decisions; ties favor more rejection.
 const policies=[];for(const threshold of [0,.15,.25,.35,.45,.55,.65,.75])for(const margin of [0,.05,.1,.2,.3]){const policy={threshold,margin};policies.push({policy,metrics:evaluate(model,validation,policy)});}
 policies.sort((a,b)=>b.metrics.accuracy-a.metrics.accuracy||b.metrics.unknownRejected-a.metrics.unknownRejected||a.metrics.accepted-b.metrics.accepted);
 const {policy,metrics}=policies[0],result=evaluate(model,test,policy),majority=test.filter(r=>r.role===Object.keys(model.classes).sort()[0]).length/test.length;
 return {schemaVersion:1,model,policy,validation:metrics,test:result,majorityBaseline:majority,alwaysReviewBaseline:test.filter(r=>r.role==='REVIEW_REQUIRED').length/test.length,independentHoldout:false,modelType:'MULTINOMIAL_NAIVE_BAYES',llmFineTuned:false,productionDispatchAuthorized:false,modelTrained:true};
}
