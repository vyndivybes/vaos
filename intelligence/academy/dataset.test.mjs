import test from 'node:test';
import assert from 'node:assert/strict';
import {VAOS_WORKFORCE_AGENT_IDS} from '../../platform/runtime/vaos-eight-operating-model.mjs';
import {buildAcademyPilot,validateAcademyPilot,splitTrainingRows,FAMILIES} from './dataset.mjs';
test('12 original synthetic families generate exact reproducible records and cover canonical roles',()=>{
 const rows=buildAcademyPilot();assert.deepEqual(rows,buildAcademyPilot());const m=validateAcademyPilot(rows);
 assert.equal(m.records,1200);assert.deepEqual(m.counts,{train:880,validation:110,test:210});
 assert.equal(Object.keys(m.families).length,12);assert.deepEqual(m.roles,[...VAOS_WORKFORCE_AGENT_IDS,'jarvis'].sort());
 assert.equal(Object.values(FAMILIES).reduce((a,b)=>a+b,0),80000);assert.equal(m.independentHoldout,false);assert.equal(m.modelTrained,false);
});
test('training exporter excludes all validation and test examples, never enables production actions',()=>{
 const rows=buildAcademyPilot(),training=splitTrainingRows(rows);
 assert.equal(training.length,880);assert.ok(rows.every(r=>r.synthetic&&!r.productionEffectsAuthorized&&!r.independentHoldout));
 const trainInputs=new Set(training.map(r=>r.input));assert.ok(rows.filter(r=>r.split!=='train').every(r=>!trainInputs.has(JSON.stringify(r.input))));
 assert.ok(rows.filter(r=>r.family==='evaluation').every(r=>r.split==='test'));
});
test('tampered labels, duplicates and invalid generation sizes fail closed',()=>{
 const rows=buildAcademyPilot();assert.throws(()=>validateAcademyPilot(rows.slice(1)));
 assert.throws(()=>validateAcademyPilot([{...rows[0],productionEffectsAuthorized:true},...rows.slice(1)]));
 assert.throws(()=>validateAcademyPilot([rows[0],rows[0],...rows.slice(2)]));
 assert.throws(()=>buildAcademyPilot(0));assert.throws(()=>buildAcademyPilot(1001));
});
test('numerical answers and unsafe decision holds match independently calculated checks',()=>{
 const rows=buildAcademyPilot();const one=(f,i)=>rows.find(r=>r.id===f+'-'+String(i).padStart(5,'0'));
 assert.equal(one('digitaltwin',0).expected.capacityUnits,80);
 assert.equal(one('spatial',0).expected.distanceSquaredMm2,14);
 assert.equal(one('engineering',0).expected.stressMPa,25);
 assert.equal(one('enterprise',1).expected.shortage,96);
 assert.equal(one('recovery',0).expected.decision,'HOLD_RECONCILE');
 assert.equal(one('security',0).expected.decision,'DENY');
 assert.equal(one('multimodal',0).expected.rawMediaInterpreted,false);
});
