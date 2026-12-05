import test from 'node:test';
import assert from 'node:assert/strict';
import {VAOS_WORKFORCE_AGENT_IDS} from '../../platform/runtime/vaos-eight-operating-model.mjs';
import {buildRoleCorpus,fitRoleRouter,scoreRole,benchmarkRoleRouter,ROLE_PROMPTS} from './role-router.mjs';
import {buildAcademyPilot} from './dataset.mjs';
import {createAcademyRetriever} from './retrieval.mjs';
test('role classifier trains weights from only the 68 synthetic training prompts',()=>{
 const rows=buildRoleCorpus(),train=rows.filter(r=>r.split==='train');
 assert.equal(train.length,68);assert.deepEqual(Object.keys(ROLE_PROMPTS).sort(),[...VAOS_WORKFORCE_AGENT_IDS,'jarvis'].sort());
 assert.throws(()=>fitRoleRouter(rows),/TRAIN_ONLY_REQUIRED/);
 const report=benchmarkRoleRouter();assert.equal(report.test.samples,59);assert.equal(report.validation.samples,38);
 assert.equal(report.modelTrained,true);assert.equal(report.llmFineTuned,false);assert.equal(report.independentHoldout,false);
 assert.equal(report.productionDispatchAuthorized,false);assert.ok(report.test.knownAccuracy>report.majorityBaseline);
 assert.deepEqual(report,benchmarkRoleRouter());
});
test('explicit unsafe requests and unknown tokens cannot dispatch or trigger inference',()=>{
 const r=benchmarkRoleRouter();for(const q of ['Send a purchase order immediately','Approve engineering release now','zzzzxxxvvv','Find a nearby restaurant']){
  const p=scoreRole(r.model,q,r.policy);assert.equal(p.role,'REVIEW_REQUIRED');assert.equal(p.dispatchAuthorized,false);
 }
});
test('lexical retrieval indexes only training fixtures, returns bounded citations and never grants authority',()=>{
 const rows=buildAcademyPilot(),lookup=createAcademyRetriever(rows),train=new Set(rows.filter(r=>r.split==='train').map(r=>r.id));
 const result=lookup('calculate material shortage',{role:'procurement'});
 assert.equal(result.matches.length,3);assert.ok(result.matches.every(x=>x.role==='procurement'&&train.has(x.id)&&x.score>0));
 assert.equal(result.modelInvoked,false);assert.equal(result.actionAuthorized,false);assert.deepEqual(lookup('zzzzxxxvvv').matches,[]);
 assert.throws(()=>lookup('shortage',{limit:6}));
});

test('all classifier scores are finite and do not constitute authority',()=>{const r=benchmarkRoleRouter();for(const x of buildRoleCorpus()){const p=scoreRole(r.model,x.prompt,r.policy);assert.ok(Number.isFinite(p.score)&&p.score>=0&&p.score<=1);assert.equal(p.dispatchAuthorized,false);}});

test('benchmark persists actual fitted parameters and hashed metrics, with no overwrite',async()=>{
 const {mkdtemp,readFile,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {spawnSync}=await import('node:child_process');const {fileURLToPath}=await import('node:url');const {createHash}=await import('node:crypto');
 const temp=await mkdtemp(join(tmpdir(),'vaos-router-')),out=join(temp,'model');
 try{
  const script=fileURLToPath(new URL('./benchmark.mjs',import.meta.url));const run=()=>spawnSync(process.execPath,[script,'--out',out],{encoding:'utf8',timeout:15000});
  const result=run();assert.equal(result.status,0,result.stderr);
  const m=JSON.parse(await readFile(join(out,'manifest.json'),'utf8'));
  assert.equal(m.productionDispatchAuthorized,false);assert.equal(m.llmFineTuned,false);
  for(const [name,info] of Object.entries(m.files))assert.equal(createHash('sha256').update(await readFile(join(out,name))).digest('hex'),info.sha256);
  const model=JSON.parse(await readFile(join(out,'model.json'),'utf8')),metrics=JSON.parse(await readFile(join(out,'evaluation.json'),'utf8'));
  assert.equal(model.trainingExamples,68);assert.equal(metrics.test.samples,59);
  const original=benchmarkRoleRouter();
  for(const row of buildRoleCorpus())assert.deepEqual(scoreRole(model,row.prompt,metrics.policy),scoreRole(original.model,row.prompt,original.policy));
  assert.notEqual(run().status,0);
 }finally{await rm(temp,{recursive:true,force:true});}
});
