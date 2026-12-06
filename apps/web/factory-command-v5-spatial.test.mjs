import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as facility from './factory-command-v5-facilities.mjs';

test('canonical conceptual boundaries match every rendered facility footprint without overlap',()=>{
 const {COMMAND_FACILITIES,COMMAND_OPERATIONAL_PLAN}=facility;
 assert.ok(COMMAND_OPERATIONAL_PLAN,'operational plan must exist');
 const {departments}=COMMAND_OPERATIONAL_PLAN;
 assert.deepEqual(departments.map(d=>d.id),COMMAND_FACILITIES.map(d=>d.id));
 for(const [i,a] of departments.entries()){
  const {x,z,w,d}=COMMAND_FACILITIES[i];
  assert.deepEqual(a.bounds,{minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  for(const b of departments.slice(i+1).map(d=>d.bounds)){
   assert.ok(a.bounds.maxX<=b.minX||b.maxX<=a.bounds.minX||a.bounds.maxZ<=b.minZ||b.maxZ<=a.bounds.minZ);
  }
 }
});

test('operational plan distinguishes depicted access from unverified physical clearance',()=>{
 const {aisles,accessPoints,envelopes}=facility.COMMAND_OPERATIONAL_PLAN;
 assert.deepEqual(aisles.map(a=>a.z),facility.COMMAND_AISLES);
 assert.deepEqual(accessPoints.filter(p=>p.kind==='dock').map(({x,z})=>[x,z]),[[-14.83,.4],[12.3,7.22]]);
 assert.ok(accessPoints.some(p=>p.kind==='opening'));
 assert.deepEqual(envelopes.map(e=>e.id),['curing','prepreg-laser','frame-dressing']);
 for(const {bounds,footprint,status} of envelopes){
  assert.equal(status,'planning-only');
  assert.ok(bounds.minX<footprint.minX&&bounds.maxX>footprint.maxX);
  assert.ok(bounds.minZ<footprint.minZ&&bounds.maxZ>footprint.maxZ);
 }
});

test('Facility layout presents the operational map with a physical verification warning',()=>{
 const html=readFileSync(new URL('./factory-command-v5.html',import.meta.url),'utf8');
 assert.match(html,/<summary>Operational spatial layer/);
 assert.match(html,/id="command-operational-map"[^>]+role="img"/);
 assert.match(html,/Not surveyed/);
 assert.match(html,/OEM service clearances/);
});
