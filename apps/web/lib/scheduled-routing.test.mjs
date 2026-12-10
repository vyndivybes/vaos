import test from 'node:test';
import assert from 'node:assert/strict';
import { planScheduledRoutes, dispatchScheduledRoutes, CRONS } from './scheduled-routing.mjs';
const at = m => Date.UTC(2026,11,10,8,m);
const c = (cron,m) => ({cron,scheduledTime:at(m)});
test('two disjoint triggers preserve every original logical route across an hour',()=>{
 const counts = new Map(); let invocations=0;
 for(let m=0;m<60;m++) for(const cron of [CRONS.health,CRONS.a01]) {
   const routes=planScheduledRoutes(c(cron,m)); if(routes.length) invocations++;
   for(const route of routes)counts.set(route,(counts.get(route)||0)+1);
 }
 assert.equal(invocations,16);assert.deepEqual(Object.fromEntries(counts),{[CRONS.health]:12,[CRONS.hourly]:1,[CRONS.ontology]:6,[CRONS.a01]:4});
});
test('retired, unexpected or off-slot events cannot repeat work',()=>{
 for(const x of [c(CRONS.hourly,0),c(CRONS.ontology,5),c(CRONS.health,7),c(CRONS.a01,0),c('unknown',0),{cron:CRONS.health,scheduledTime:NaN},{}])assert.deepEqual(planScheduledRoutes(x),[]);
});
test('logical controllers retain timestamp and independent route identity',async()=>{
 const got=[];const env={};let registered=[];
 await dispatchScheduledRoutes(c(CRONS.health,0),env,{waitUntil:p=>registered.push(p)},async (event,e,ctx)=>{assert.equal(e,env);ctx.waitUntil(Promise.resolve().then(()=>got.push([event.cron,event.scheduledTime])));});
 assert.equal(registered.length,1);await registered[0];assert.deepEqual(got,[[CRONS.health,at(0)],[CRONS.hourly,at(0)]]);
});
test('without context all routes and waitUntil tasks settle before failure surfaces',async()=>{
 let finished=false;
 await assert.rejects(dispatchScheduledRoutes(c(CRONS.health,5),{},null,(event,e,ctx)=>{if(event.cron===CRONS.ontology){ctx.waitUntil(Promise.resolve().then(()=>{finished=true}));throw Error('ontology hold');}}),/ontology hold/);assert.equal(finished,true);
});
test('duplicate delivery is not claimed as durable deduplication',async()=>{
 let count=0;for(let i=0;i<2;i++)await dispatchScheduledRoutes(c(CRONS.a01,7),{},null,()=>{count++});assert.equal(count,2);
});
