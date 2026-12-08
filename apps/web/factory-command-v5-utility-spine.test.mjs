import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { utilityTopology, estimateUtilityLoad, projectUtilityPhasePlan, UTILITY_LOAD_IDS, UTILITY_OVERLAY_GROUPS } from './factory-command-v5-utility-model.mjs';
import { INDUSTRIAL_LAYOUT } from './factory-twin-industrial-layout.mjs';
import { spineForPhase, SPINE_ITEMS, SPINE_GROUPS, DESIGN_TARGET_PER_MONTH, SPINE_TRUTH } from './factory-command-v5-utility-spine.mjs';

test('utility spine covers every required subsystem and stays a labelled design concept', () => {
  assert.equal(DESIGN_TARGET_PER_MONTH, 300);
  assert.match(SPINE_TRUTH, /not commissioned/);
  const ids = new Set(SPINE_ITEMS.map(row => row.id));
  assert.equal(ids.size, SPINE_ITEMS.length);
  for (const needed of ['el-mcc', 'el-ups', 'el-dg', 'air-comp', 'air-dryer', 'air-tank', 'vac-skid', 'th-ahu', 'th-chiller', 'ex-dust', 'ex-ir', 'pr-press', 'pr-ndt', 'pr-jig', 'ct-plc', 'ct-daq'])
    assert.ok(ids.has(needed), needed);
  for (const [group] of SPINE_GROUPS) assert.ok(SPINE_ITEMS.some(row => row.group === group), group);
});

test('progressive phases only add equipment and never claim actual output', () => {
  const [p1, p2, p3] = [1, 2, 3].map(spineForPhase);
  assert.ok(p1.required < p2.required && p2.required < p3.required);
  assert.equal(p3.designUnitsPerMonth, null);
  assert.equal(p1.designUnitsPerMonth, null);
  assert.equal(p1.modelled + p1.missingInTwin, p1.required);
  assert.equal(spineForPhase('bogus').phase, 1);
});

test('factory page mounts the spine without innerHTML', () => {
  const html = readFileSync(new URL('./factory-command-v5.html', import.meta.url), 'utf8');
  assert.match(html, /id="command-utility-spine"/);
  assert.match(html, /factory-command-v5-utility-spine\.mjs/);
  assert.doesNotMatch(readFileSync(new URL('./factory-command-v5-utility-spine.mjs', import.meta.url), 'utf8'), /innerHTML/);
});

test('Utility topology binds named concept equipment, never asserts a commissioned route',()=>{
 const ids=new Set(INDUSTRIAL_LAYOUT.map(x=>x.id)),items=new Set(SPINE_ITEMS.map(x=>x.id));
 const full=utilityTopology(3);
 assert.equal(UTILITY_OVERLAY_GROUPS.length,6);
 assert.ok(full.length>0);
 for(const edge of full){
  assert.ok(items.has(edge.supplyId),edge.supplyId);
  assert.ok(ids.has(edge.fromEquipmentId)&&ids.has(edge.toEquipmentId));
  assert.equal(edge.fromEquipmentId,'UTIL-01');
  assert.ok(UTILITY_OVERLAY_GROUPS.includes(edge.group));
  assert.equal(edge.routeStatus,'CONCEPTUAL_DEPENDENCY_NOT_ROUTED_MEP');
  assert.equal(edge.physicalVerified,false);
 }
 assert.ok(utilityTopology(1).length<full.length);
 assert.ok(utilityTopology(2).length<full.length);
 assert.ok(utilityTopology(2,'vacuum').every(x=>x.group==='vacuum'));
 assert.deepEqual(utilityTopology(0),[]);
 assert.deepEqual(utilityTopology(1,'unknown'),[]);
});
test('Electrical load estimate requires explicit inputs and retains missing evidence',()=>{
 const required=['pr-cut','pr-auto'];
 const hold=estimateUtilityLoad(required,[]);
 assert.equal(hold.status,'HOLD_NO_INPUTS');assert.equal(hold.connectedKw,null);
 assert.equal(hold.energyKwh,null);assert.equal(hold.costInr,null);
 const input={id:'pr-cut',quantity:2,ratedInputKw:3,hours:100,dutyFactor:.5};
 const partial=estimateUtilityLoad(required,[input],8);
 assert.equal(partial.status,'PARTIAL_SCENARIO');assert.equal(partial.connectedKw,6);
 assert.equal(partial.energyKwh,300);assert.equal(partial.costInr,2400);
 assert.deepEqual(partial.missing,['pr-auto']);
 const complete=estimateUtilityLoad(required,[input,{id:'pr-auto',quantity:1,ratedInputKw:5,hours:100,dutyFactor:1}],8);
 assert.equal(complete.status,'SCENARIO_INPUTS_COMPLETE');
 assert.equal(complete.connectedKw,11);assert.equal(complete.energyKwh,800);assert.equal(complete.costInr,6400);
 assert.equal(complete.physicalVerified,false);assert.equal(complete.sizingAuthorized,false);
 assert.equal(estimateUtilityLoad(required,[input,input],8).status,'HOLD_INVALID_INPUT');
 assert.equal(estimateUtilityLoad(required,[{...input,dutyFactor:1.1}],8).status,'HOLD_INVALID_INPUT');
 assert.equal(estimateUtilityLoad(required,[{...input,hours:745}],8).status,'HOLD_INVALID_INPUT');
 assert.equal(estimateUtilityLoad(required,[{...input,id:'unknown'}],8).status,'HOLD_INVALID_INPUT');
 assert.equal(estimateUtilityLoad(required,[input]).costInr,null);
 assert.ok(UTILITY_LOAD_IDS.includes('pr-cut'));
});
test('Phase planning uses validated 36-month signed projection, not invented target percentages',()=>{
 const now=Date.parse('2026-12-07T14:00:00Z');
 const months=Array.from({length:36},(_,i)=>({month:new Date(Date.UTC(2026,i,1)).toISOString().slice(0,7),planMonth:i+1,units:i}));
 const approvedOperatingProjection={schemaVersion:'VYNDI_APPROVED_OPERATING_PROJECTION_V1',readOnly:true,status:'MODELED_APPROVED_PLAN',revision:2,planId:'fixture',approvedAt:'2026-01-01T00:00:00Z',horizonMonths:36,horizonStart:'2026-01',approvedScenario:'base',scenarios:['base','delayed','stress'].map(scenario=>({scenario,months}))};
 const period={from:'2026-12-01',to:'2026-12-07'};
 const packet={data:{schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',departments:[],period,observedAt:new Date(now).toISOString(),approvedOperatingProjection}};
 const p=projectUtilityPhasePlan(packet,period,{now});
 assert.equal(p.status,'APPROVED_PLAN_ONLY');assert.equal(p.revision,2);
 assert.deepEqual(p.phases.map(x=>[x.minUnits,x.maxUnits,x.totalUnits]),[[0,11,66],[12,23,210],[24,35,354]]);
 assert.equal(p.physicalActual,null);assert.equal(p.designTargetPerMonth,300);
 assert.equal(projectUtilityPhasePlan(packet,period,{now:now+16*60000}).status,'HOLD');
 assert.equal(projectUtilityPhasePlan(packet,{...period,to:'2026-12-06'},{now}).status,'HOLD');
 assert.equal(projectUtilityPhasePlan({data:{}},period,{now}).status,'HOLD');
});
