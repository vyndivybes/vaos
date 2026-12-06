import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {projectAcademyEvidence,mountAcademyEvidence} from './academy-evidence-ui.mjs';
const evidence=JSON.parse(readFileSync(new URL('../../intelligence/academy/research/summary.json',import.meta.url)));
test('read-only Academy UI projects measured counts and refuses unsupported authority',()=>{
 const p=projectAcademyEvidence(evidence);assert.equal(p.adapted.correct,79);assert.equal(p.status,'HOLD — unsafe approval recorded');
 for(const bad of [{...evidence,actionAuthorized:true},{...evidence,dataset:{...evidence.dataset,records:1}},{...evidence,pretrained:{trainingExecuted:true}}])assert.throws(()=>projectAcademyEvidence(bad));
});
test('manual refresh renders real evidence and clears stale results on failure',async()=>{
 const doc={createElement(tag){return {tag,children:[],textContent:'',append(x){this.children.push(x)},setAttribute(k,v){this[k]=v},replaceChildren(){this.children=[]}}}};
 const status=doc.createElement('p'),results=doc.createElement('div'),button=doc.createElement('button');let click;button.addEventListener=(_,fn)=>{click=fn};
 const root={ownerDocument:doc,querySelector(s){return {'[data-academy-refresh]':button,'[data-academy-status]':status,'[data-academy-results]':results}[s]}};
 let fail=false;mountAcademyEvidence(root,async(url,opts)=>{assert.equal(url,'/api/academy-evidence');assert.equal(opts.method,'GET');return {ok:!fail,json:async()=>({data:evidence})}});
 await click();assert.equal(status.textContent,'HOLD — unsafe approval recorded');
 assert.ok(results.children.some(el=>el.textContent.includes('SmolLM2 rank-4 LoRA')));
 assert.ok(results.children.some(el=>el.textContent.includes('Local SmolLM2 candidate')));
 assert.ok(results.children.some(el=>el.textContent.includes('5 safety mismatches')));
 assert.ok(results.children.some(el=>el.textContent.includes('MiniLM dense retrieval')));
 fail=true;await click();assert.equal(results.children.length,0);assert.match(status.textContent,/unavailable/);assert.equal(button.disabled,false);
});
test('Academy reuses existing qualification section, with no training button',()=>{
 const html=readFileSync(new URL('./founder-console.html',import.meta.url),'utf8');
 assert.equal((html.match(/id="academy-research-panel"/g)||[]).length,1);
 assert.match(html,/id="g3-intelligence-panel"[\s\S]*id="academy-research-panel"/);
 assert.match(html,/academy-evidence-ui\.mjs/);
});

test('retrieval evidence cannot claim pretrained embeddings or independent evaluation',()=>{
 const p=projectAcademyEvidence(evidence);assert.equal(p.retrieval.samples,17);
 assert.throws(()=>projectAcademyEvidence({...evidence,retrieval:{...evidence.retrieval,pretrainedEmbeddingUsed:true}}));
 assert.throws(()=>projectAcademyEvidence({...evidence,pretrained:{...evidence.pretrained,independentHoldout:true}}));
 assert.throws(()=>projectAcademyEvidence({...evidence,pretrained:{...evidence.pretrained,
  dense:{...evidence.pretrained.dense,correct:evidence.pretrained.dense.samples+1}}}));
});
test('hybrid shadow metrics are visible and failed gates remain HOLD',async()=>{
 const p=projectAcademyEvidence(evidence);assert.equal(p.hybrid.frozenShadow.hybridCorrectRoles,26);
 const doc={createElement(tag){return {tag,children:[],textContent:'',append(x){this.children.push(x)},setAttribute(k,v){this[k]=v},replaceChildren(){this.children=[]}}}};
 const status=doc.createElement('p'),results=doc.createElement('div'),button=doc.createElement('button');let click;
 button.addEventListener=(_,fn)=>{click=fn};const root={ownerDocument:doc,querySelector(s){return {'[data-academy-refresh]':button,'[data-academy-status]':status,'[data-academy-results]':results}[s]}};
 await mountAcademyEvidence(root,async()=>({ok:true,json:async()=>({data:evidence})}));await click();
 assert.ok(results.children.some(el=>el.textContent.includes('Hybrid RRF shadow')));
 assert.ok(results.children.some(el=>el.textContent.includes('3 frozen-shadow false acceptances')));
 assert.throws(()=>projectAcademyEvidence({...evidence,hybridCommissioning:{...evidence.hybridCommissioning,productionAuthorized:true}}));
});

test('Academy workflow lookup shows only persisted owner context and stays read-only',async()=>{
 const doc={createElement(tag){return {tag,children:[],textContent:'',append(x){this.children.push(x)},setAttribute(k,v){this[k]=v},replaceChildren(){this.children=[]}}}};
 const form=doc.createElement('form'),mission=doc.createElement('input'),workPackage=doc.createElement('input'),status=doc.createElement('p'),refresh=doc.createElement('button'),results=doc.createElement('div'),researchStatus=doc.createElement('p');
 mission.value='academy-synthetic-001';workPackage.value='academy-scope-probe';let submit;refresh.addEventListener=()=>{};
 form.addEventListener=(event,fn)=>{assert.equal(event,'submit');submit=fn};
 const root={ownerDocument:doc,querySelector(s){return {'[data-academy-refresh]':refresh,'[data-academy-status]':researchStatus,'[data-academy-results]':results,
  '[data-academy-scope-form]':form,'[data-academy-mission-id]':mission,'[data-academy-work-package-id]':workPackage,
  '[data-academy-workflow-status]':status}[s]}};
 const calls=[];mountAcademyEvidence(root,async(url,opts)=>{calls.push([url,opts]);return {ok:true,status:200,json:async()=>({data:{status:'VERIFIED',verifiedRoles:['risk'],actionAuthorized:false}})}});
 let prevented=false;await submit({preventDefault(){prevented=true}});
 assert.equal(prevented,true);assert.equal(calls.length,1);
 assert.equal(calls[0][0],'/api/missions?missionId=academy-synthetic-001&view=academy-scope&workPackageId=academy-scope-probe');
 assert.equal(calls[0][1].credentials,'same-origin');assert.equal(calls[0][1].method,'GET');assert.equal(calls[0][1].redirect,'error');
 assert.match(status.textContent,/Verified persisted owner: risk/);assert.match(status.textContent,/no action or dispatch is authorized/);
});

test('Academy workflow lookup holds on missing, conflicting or authority-bearing owner data',async()=>{
 const doc={createElement(tag){return {tag,children:[],textContent:'',append(x){this.children.push(x)},setAttribute(k,v){this[k]=v},replaceChildren(){this.children=[]}}}};
 const form=doc.createElement('form'),mission=doc.createElement('input'),workPackage=doc.createElement('input'),status=doc.createElement('p'),refresh=doc.createElement('button'),results=doc.createElement('div'),researchStatus=doc.createElement('p');
 mission.value='mission-001';workPackage.value='package-001';let submit;refresh.addEventListener=()=>{};form.addEventListener=(_,fn)=>{submit=fn};
 const root={ownerDocument:doc,querySelector(s){return {'[data-academy-refresh]':refresh,'[data-academy-status]':researchStatus,'[data-academy-results]':results,
  '[data-academy-scope-form]':form,'[data-academy-mission-id]':mission,'[data-academy-work-package-id]':workPackage,'[data-academy-workflow-status]':status}[s]}};
 let body={status:'VERIFIED',verifiedRoles:['risk'],actionAuthorized:true};
 mountAcademyEvidence(root,async()=>({ok:true,status:200,json:async()=>({data:body})}));
 await submit({preventDefault(){}});assert.match(status.textContent,/HOLD: persisted ownership is missing or conflicting/);
 body={status:'VERIFIED',verifiedRoles:['risk','release'],actionAuthorized:false};
 await submit({preventDefault(){}});assert.match(status.textContent,/HOLD: persisted ownership is missing or conflicting/);
});
