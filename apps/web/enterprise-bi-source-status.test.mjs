import test from 'node:test';
import assert from 'node:assert/strict';

class Element {
 constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.style={};this.attributes={};}
 append(...children){this.children.push(...children);}
 replaceChildren(...children){this.children=children;}
 addEventListener(type,fn){this.listeners[type]=fn;}
 setAttribute(name,value){this.attributes[name]=value;}
 *walk(){yield this;for(const child of this.children)yield* child.walk();}
}

test('executive BI distinguishes primary and supplemental source status without replacing provenance',async t=>{
 const elements=new Map();
 const get=id=>{if(!elements.has(id))elements.set(id,new Element('div'));return elements.get(id);};
 const from='2026-10-01',to='2026-10-31';
 get('wa-period-from').value=from;get('wa-period-to').value=to;
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({data:{
  schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',period:{from,to},departments:[{
   employeeId:'orchestrator',status:'OBSERVED',periodEventCount:0,sources:[{
    sourceTable:'test_observed_ledger',status:'OBSERVED',periodEventCount:0,undatedCount:0,excludedTrainingCount:0,unclassifiedOriginCount:0
   },{sourceTable:'test_unavailable_ledger',status:'UNAVAILABLE'}]
  }]
 }})}));
 globalThis.document={getElementById:get,createElement:tag=>new Element(tag),addEventListener(){}};
 t.after(()=>{delete globalThis.document;});
 await import('./enterprise-bi.mjs');
 await get('wa-enterprise-refresh').listeners.click();
 const [observed,missing]=get('wa-enterprise-grid').children;
 const statuses=card=>[...card.walk()].filter(n=>n.className==='enterprise-bi-source-status');
 assert.deepEqual(statuses(observed).map(n=>[n.textContent,n.attributes['data-tone']]),[
  ['Primary source: OBSERVED','observed'],['OBSERVED','observed'],['UNAVAILABLE','unavailable']
 ]);
 assert.deepEqual(statuses(missing).map(n=>[n.textContent,n.attributes['data-tone']]),[['Primary source: NOT REPORTED','unavailable']]);
 const text=[...observed.walk()].map(n=>n.textContent).filter(Boolean).join(' ');
 assert.match(text,/test_observed_ledger/);
 assert.match(text,/test_unavailable_ledger/);
 assert.match(text,/Dated source rows: 0/);
 assert.match(text,/Counts, records and forecasts unknown/);
});
