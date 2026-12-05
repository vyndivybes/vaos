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

test('each role appears in all development splits, except the separately test-only evaluation family',()=>{
 const rows=buildAcademyPilot();
 for(const role of [...VAOS_WORKFORCE_AGENT_IDS,'jarvis'])for(const split of ['train','validation','test']){
  assert.ok(rows.some(r=>r.role===role&&r.split===split&&r.family!=='evaluation'),role+' '+split);
 }
});
test('offline exporter writes verified shard counts, hashes and refuses overwrite',async()=>{
 const {mkdtemp,readFile,readdir,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 const {fileURLToPath}=await import('node:url');
 const {createHash}=await import('node:crypto');
 const temp=await mkdtemp(join(tmpdir(),'vaos-academy-')),out=join(temp,'release');
 try{
  const script=fileURLToPath(new URL('./export.mjs',import.meta.url));
  const run=()=>spawnSync(process.execPath,[script,'--out',out],{encoding:'utf8',timeout:15000});
  const result=run();assert.equal(result.status,0,result.stderr);
  const m=JSON.parse(await readFile(join(out,'manifest.json'),'utf8'));
  assert.equal(m.records,1200);assert.equal(m.modelTrained,false);assert.equal(Object.keys(m.files).length,15);
  for(const [name,info] of Object.entries(m.files)){
   const data=await readFile(join(out,name),'utf8');
   assert.equal(createHash('sha256').update(data).digest('hex'),info.sha256);
   assert.equal(data.trimEnd().split('\n').length,info.records);
  }
  assert.equal((await readdir(out)).length,16);assert.notEqual(run().status,0);
 }finally{await rm(temp,{recursive:true,force:true});}
});

test('every accepted pilot size is duplicate-free through the 1000-record bound',()=>{
 for(let n=10;n<=1000;n+=10){const rows=buildAcademyPilot(n);assert.equal(validateAcademyPilot(rows,n).records,n*12);assert.equal(splitTrainingRows(rows).length,n*88/10);}
});
