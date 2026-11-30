import test from 'node:test';
import assert from 'node:assert/strict';
import {STARTER_EQUIPMENT_LAYOUT,validateEquipmentLayout,compareEquipmentLayouts,
 proposeEquipmentMove,createLayoutRevision,materialTravelDistance} from './factory-twin-layout-v2.mjs';
test('starter layout is valid, contains installed=false proposed assets and six zones',()=>{
 const x=validateEquipmentLayout(STARTER_EQUIPMENT_LAYOUT);
 assert.equal(x.ok,true);assert.ok(STARTER_EQUIPMENT_LAYOUT.length>=9);
 assert.ok(x.layout.every(x=>x.installed===false));
});
test('layout rejects overlapping machines, zone escape and missing physical clearance',()=>{
 const first=STARTER_EQUIPMENT_LAYOUT[0],second=STARTER_EQUIPMENT_LAYOUT[1];
 const collision=STARTER_EQUIPMENT_LAYOUT.map(x=>x.id===second.id?{...x,x:first.x,z:first.z,zoneId:first.zoneId}:x);
 assert.equal(validateEquipmentLayout(collision).ok,false);
 const escape=STARTER_EQUIPMENT_LAYOUT.map(x=>x.id===first.id?{...x,x:999}:x);
 assert.equal(validateEquipmentLayout(escape).ok,false);
 assert.equal(validateEquipmentLayout([{id:'unknown'}]).ok,false);
});
test('moving equipment validates feasibility and never approves floor plan automatically',()=>{
 const x=STARTER_EQUIPMENT_LAYOUT[0];
 const other=STARTER_EQUIPMENT_LAYOUT[1];
 const move=proposeEquipmentMove(STARTER_EQUIPMENT_LAYOUT,x.id,{x:other.x,z:other.z});
 assert.equal(move.status,'HOLD');
 const safe=proposeEquipmentMove(STARTER_EQUIPMENT_LAYOUT,x.id,{x:x.x,z:x.z});
 assert.equal(safe.status,'SCENARIO');
 assert.equal(safe.physicalClearanceApproved,false);
});
test('revisions are exportable and comparable without publishing physical layout',()=>{
 const r=createLayoutRevision(STARTER_EQUIPMENT_LAYOUT,{revision:'A',note:'Starter virtual layout'});
 assert.equal(r.status,'SCENARIO');
 assert.equal(r.revision,'A');
 assert.equal(r.physicalApproved,false);
 const d=compareEquipmentLayouts(STARTER_EQUIPMENT_LAYOUT,STARTER_EQUIPMENT_LAYOUT);
 assert.equal(d.changed.length,0);
 assert.equal(d.isPhysicalDesign,false);
 assert.ok(Number.isFinite(materialTravelDistance(STARTER_EQUIPMENT_LAYOUT)));
});

test('removed assets remain visible as changes and incomplete travel is not a shorter route',()=>{
 const before=STARTER_EQUIPMENT_LAYOUT;
 const after=before.filter(x=>x.id!=='CURE-01');
 const result=compareEquipmentLayouts(before,after);
 assert.equal(result.status,'SCENARIO');
 assert.deepEqual(result.removed,['CURE-01']);
 assert.deepEqual(result.changed,['CURE-01']);
 assert.equal(result.changeCount,1);
 assert.equal(result.travelComparable,false);
 assert.equal(result.newTravelUnits,null);
 assert.equal(result.isPhysicalDesign,false);
});
test('route comparisons identify additions and preserve conceptual units',()=>{
 const before=STARTER_EQUIPMENT_LAYOUT.filter(x=>x.id!=='CURE-01');
 const result=compareEquipmentLayouts(before,STARTER_EQUIPMENT_LAYOUT);
 assert.deepEqual(result.added,['CURE-01']);
 assert.equal(result.oldTravelUnits,null);
 assert.ok(Number.isFinite(result.newTravelUnits));
 assert.equal(result.travelComparable,false);
});
test('invalid spatial geometry and incomplete routes do not produce travel metrics',()=>{
 assert.equal(materialTravelDistance([]),null);
 assert.equal(materialTravelDistance(STARTER_EQUIPMENT_LAYOUT.map(x=>({...x,x:NaN}))),null);
 assert.equal(materialTravelDistance(STARTER_EQUIPMENT_LAYOUT.filter(x=>x.id!=='QC-01')),null);
 assert.equal(proposeEquipmentMove(null,'CUT-01',{x:0,z:0}).status,'HOLD');
});
