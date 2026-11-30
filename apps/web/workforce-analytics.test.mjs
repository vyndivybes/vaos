import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {buildWorkforceAnalytics} from '../../intelligence/workforce-analytics.mjs';
import {workActivityReport,periodBounds} from './lib/workforce-period-report.mjs';
const source=(await readFile(new URL('./workforce-analytics.mjs',import.meta.url),'utf8'))
 .replace(/\r\n/g,'\n').replace(/^import.*\n/gm,'');
const html=await readFile(new URL('./workforce-analytics.html',import.meta.url),'utf8');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.style={};this.events={};this._text='';}
 set textContent(value){this._text=String(value);this.children=[];}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this._text='';this.children=items;}
 setAttribute(){}
 addEventListener(name,fn){this.events[name]=fn;}
 set innerHTML(value){throw Error('Unsafe HTML interpolation: '+value);}
}
const raw={schemaVersion:'VAOS_WORKFORCE_OVERVIEW_V1',readOnly:true,observedAt:'2026-10-13T10:00:00Z',employees:[{
 id:'qa',name:'QA fixture',work:{planned:0,ready:0,inProgress:0,completed:1,blocked:0,failed:0,cancelled:0,total:1},
 workItems:[{id:'wp1',missionId:'<img src=x onerror=attack()>',actionType:'QA.CHECK',status:'COMPLETED',updatedAt:'2026-10-12T00:00:00Z'}],
 verifiedClosures:[],departmentReviews:[],planBaselines:[],forecastQualifications:[],capaCounts:{OPEN:1},capaCases:[{id:'c1',status:'OPEN',openedAt:'2026-10-10T00:00:00Z'}],capaEvents:[],employeeReports:[]
}]};
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('employee selection renders unknown evidence as holds and failed refresh removes stale details',async()=>{
 const nodes=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element('div')]));
 let fail=false;
 const document={getElementById:id=>{assert.ok(nodes.has(id),'HTML contains '+id);return nodes.get(id);},createElement:tag=>new Element(tag)};
 runInNewContext(source,{document,workActivityReport,periodBounds,fetch:async()=>fail?{ok:false,status:503}:{ok:true,status:200,json:async()=>({data:buildWorkforceAnalytics(raw)})},location:{assign(){throw Error('Unexpected redirect');}},Date,URL,Math,Number,String,Object});
 await flush();
 nodes.get('wa-select').events.change({target:{value:'qa'}});
 assert.match(nodes.get('wa-profile').textContent,/QA fixture/);
 assert.match(nodes.get('wa-overview-work').textContent,/Marked completed/);
 assert.match(nodes.get('wa-overview-heartbeat').textContent,/Recent record/);
 assert.match(nodes.get('wa-forecast').textContent,/NOT_QUALIFIED/);
 assert.match(nodes.get('wa-progress-coverage').textContent,/NO_APPROVED_BASELINE/);
 assert.match(nodes.get('wa-report-status').textContent,/NO_VERIFIED_EMPLOYEE_REPORTS/);
 assert.match(nodes.get('wa-work').textContent,/<img src=x onerror=attack\(\)>/,'untrusted text rendered literally');
 fail=true;await nodes.get('wa-refresh').events.click();await flush();
 assert.match(nodes.get('wa-status').textContent,/source unavailable/);
 for(const id of ['wa-period-work','wa-period-audits','wa-period-reports','wa-period-forecasts','wa-period-kpis','wa-profile','wa-work','wa-forecast','wa-capa-cases','wa-audit-pages','wa-progress','wa-reports','wa-overview-work','wa-overview-heartbeat'])
  assert.equal(nodes.get(id).textContent,'',id+' must not retain stale metrics');
 assert.equal(nodes.get('wa-refresh').disabled,false);
});

for(const [employee,expected] of [['qa','QA fixture'],['unknown-id','orchestrator']]){
 test('employee deep link selects a recorded employee or safely falls back: '+employee,async()=>{
  const nodes=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element('div')]));
  const document={getElementById:id=>nodes.get(id),createElement:tag=>new Element(tag)};
  runInNewContext(source,{document,workActivityReport,periodBounds,fetch:async()=>({ok:true,status:200,json:async()=>({data:buildWorkforceAnalytics(raw)})}),location:{href:'https://vaos.example/workforce-analytics.html?employee='+employee,assign(){throw Error('Unexpected redirect');}},Date,URL,Math,Number,String,Object});
  await flush();
  assert.match(nodes.get('wa-profile').textContent,new RegExp(expected));
 });
}

test('visual overview precedes collapsed detail table without hiding governed evidence',()=>{
 assert.ok(html.indexOf('id="wa-overview-work"')<html.indexOf('id="wa-roster"'));
 assert.ok(html.indexOf('aria-labelledby="employee-title"')<html.indexOf('aria-labelledby="wa-commissioning-title"'));
 assert.match(html,/<details class="wa-accordion wa-records-disclosure"><summary>Search all employee records/);
});

test('actual period reporting provides date, employee, audit and forecast controls',()=>{
 for(const id of ['wa-period-presets','wa-period-from','wa-period-to','wa-period-employee',
  'wa-period-work','wa-period-audits','wa-period-reports','wa-period-forecasts'])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.ok(html.indexOf('id="wa-actual-title"')<html.indexOf('id="workforce-title"'));
});


test('business history dates remain selectable beyond the workforce observation window',async()=>{
 const nodes=new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element('div')]));
 const document={getElementById:id=>nodes.get(id),createElement:tag=>new Element(tag)};
 const context={document,workActivityReport,periodBounds,fetch:async()=>({ok:true,status:200,json:async()=>({data:buildWorkforceAnalytics(raw)})}),location:{assign(){}},Date,URL,Math,Number,String,Object};
 runInNewContext(source,context);await flush();
 nodes.get('wa-period-from').value='2026-01-01';nodes.get('wa-period-to').value='2026-02-01';
 await nodes.get('wa-refresh').events.click();await flush();
 assert.equal(nodes.get('wa-period-from').value,'2026-01-01');assert.equal(nodes.get('wa-period-from').min,'');
 assert.match(nodes.get('wa-period-status').textContent,/departmental business records use the selected historical dates/);
 assert.equal(nodes.get('wa-period-kpis').textContent,'');
});
