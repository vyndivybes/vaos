import test from 'node:test';
import assert from 'node:assert/strict';
import {buildExecutiveDesParams,runExecutiveScenario,normalizeExecutiveDemand,calculateExecutiveCash} from './factory-command-v5-executive-scenario.mjs';
const economics={priceInr:80000,prepregPerStartInr:15000,otherPerStartInr:10000,perSaleInr:5000,fixedMonthlyInr:500000,openingCashInr:4000000,unitBCapexInr:1200000,unitBMonthlyInr:50000,prepregChangePct:12};
const months=[{month:'2027-01',units:0},{month:'2027-02',units:30},{month:'2027-03',units:30}];
test('Unit B adds a distinct autoclave and operator without changing base stage cycle, gross starts or release calendar',()=>{
 const a=buildExecutiveDesParams(300,123,false),b=buildExecutiveDesParams(300,123,true);
 assert.equal(a.grossStarts,316);assert.equal(b.grossStarts,316);
 assert.equal(b.equipment.length,a.equipment.length+1);
 assert.equal(b.operators.length,a.operators.length+1);
 assert.ok(b.equipment.some(x=>x.equipmentId==='AUTOCLAVE-2'));
 assert.ok(b.operators.some(x=>x.operatorId==='OP-AUTOCLAVE-2'));
 assert.deepEqual(a.stages,b.stages);assert.deepEqual(a.dailyRelease,b.dailyRelease);
 assert.deepEqual(a.openingInventory,b.openingInventory);
 assert.equal(buildExecutiveDesParams(600,123,false).grossStarts,350);
 assert.equal(buildExecutiveDesParams(0,123,false),null);
 assert.throws(()=>buildExecutiveDesParams(-1,123,false),/DEMAND/);
});
test('Cash scenario counts material spend on planned kit purchases, caps cash sales at demand, charges capex once',()=>{
 const cash=calculateExecutiveCash({demand:30,grossStarts:32,saleable:35,openingCash:4000000,economics,unitB:true,firstMonth:true});
 assert.equal(cash.sold,30);assert.equal(cash.revenue,2400000);
 assert.equal(cash.materialSpend,32*(16800+10000));assert.equal(cash.variableSpend,150000);
 assert.equal(cash.fixedSpend,550000);assert.equal(cash.capex,1200000);
 assert.equal(cash.closingCash,4000000+2400000-32*26800-150000-550000-1200000);
 assert.equal(cash.fulfillmentPct,100);
 const zero=calculateExecutiveCash({demand:0,grossStarts:0,saleable:0,openingCash:0,economics,unitB:false,firstMonth:false});
 assert.equal(zero.fulfillmentPct,null);assert.equal(zero.closingCash,-500000);
});
test('Approved demand requires freshness and a contiguous forward plan, never treats closed sales as demand',()=>{
 const now=Date.parse('2026-12-07T15:00:00Z');
 const plan=Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,8+i,1)).toISOString().slice(0,7),planUnits:i,closedSalesUnits:999}));
 const source={plan,planRevision:2,observedAt:new Date(now).toISOString()};
 const d=normalizeExecutiveDemand({source,now});
 assert.equal(d.kind,'APPROVED_DEMAND_REFERENCE');assert.equal(d.months.length,32);
 assert.deepEqual(d.months[0],{month:'2027-01',units:4});
 assert.throws(()=>normalizeExecutiveDemand({source,now:now+16*60000}),/PLAN/);
 assert.throws(()=>normalizeExecutiveDemand({source:{...source,plan:plan.slice(1)},now}),/PLAN/);
 assert.throws(()=>normalizeExecutiveDemand({source:{...source,plan:plan.map((r,i)=>i===4?{...r,planUnits:null}:r)},now}),/PLAN/);
 assert.equal(normalizeExecutiveDemand({manualUnits:0,now}).months.length,36);
});
test('Paired actual DES calculations are reproducible and keep financial assumptions and authority separate',async()=>{
 const demand={kind:'USER_ASSUMPTIONS',months};
 const result=await runExecutiveScenario({demand,economics});
 const repeat=await runExecutiveScenario({demand,economics});
 assert.deepEqual(result,repeat);assert.equal(result.months.length,3);
 assert.equal(result.simulationRuns,6); // 3 seeds x 2 arms, one unique nonzero demand
 assert.equal(result.months[0].baseline.grossStarts,0);
 assert.equal(result.months[0].variant.capex,1200000);
 assert.equal(result.months[1].variant.capex,0);
 assert.equal(result.months[1].baseline.openingCash,result.months[0].baseline.closingCash);
 assert.equal(result.months[1].variant.openingCash,result.months[0].variant.closingCash);
 assert.ok(result.months.every(m=>m.baseline.sold<=m.demand&&m.variant.sold<=m.demand));
 assert.equal(result.productionWriteAuthorized,false);assert.equal(result.procurementAuthorized,false);assert.equal(result.physicalOtAuthorized,false);
 assert.equal(result.actualFinancialsVerified,false);assert.equal(result.deliverySlaVerified,false);
 await assert.rejects(runExecutiveScenario({demand,economics:{...economics,priceInr:null}}),/ECONOMICS/);
 console.log('VAOS_EXECUTIVE_DES_DEVELOPMENT '+JSON.stringify(result));
});
