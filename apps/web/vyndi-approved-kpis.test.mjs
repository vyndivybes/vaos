import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateApprovedKpis} from './vyndi-enterprise-dashboard.mjs';
test('approved formulas use consistent units and preserve zero numerators',()=>{
 const r=calculateApprovedKpis({availability:.8,performance:.9,quality:.95,saleable:300,availableMinutes:480,demand:8,firstPass:0,inspected:10,operatingHours:100,failures:2,repairHours:4,repairs:2,revenue:1000,cogs:400,operatingCostsExcludingDA:700,fixedCosts:100,unitContribution:20,currentAssets:500,currentLiabilities:300,cash:100,burn:20,initialInvestment:100,discountRate:0,cashFlows:[60,60],earnedValue:80,actualCost:100,plannedValue:100,actuals:[10,20],forecasts:[12,18]});
 assert.ok(Math.abs(r.oeePct-68.4)<1e-9);
 assert.equal(r.capacityPct,100);assert.equal(r.taktMinutes,60);assert.equal(r.fpyPct,0);
 assert.equal(r.mtbfHours,50);assert.equal(r.mttrHours,2);assert.equal(r.grossProfit,600);assert.equal(r.ebitda,300);assert.equal(r.breakEvenUnits,5);assert.equal(r.workingCapital,200);assert.equal(r.runwayMonths,5);assert.equal(r.npv,20);assert.equal(r.cpi,.8);assert.equal(r.spi,.8);assert.ok(Math.abs(r.wapePct-100*4/30)<1e-9);
});
test('missing inputs and invalid denominators remain unavailable',()=>{
 const r=calculateApprovedKpis({demand:0,inspected:0,actuals:[0],forecasts:[1],cash:100,burn:0,availability:2,performance:1,quality:1});
 assert.ok(Object.values(r).every(v=>v===null));
});
