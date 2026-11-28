import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runHostedExercises} from './cli-anything-vaos.mjs';
import {exerciseManifest,exerciseSource,EXERCISE_ORDER} from '../../platform/qualification/workforce-exercise-cases.mjs';
import {executePreparedRole} from '../../agents/workforce/prepare-executor.mjs';
const script=fileURLToPath(new URL('./cli-anything-vaos.mjs',import.meta.url));
const cli=(...args)=>spawnSync(process.execPath,[script,...args],{encoding:'utf8',timeout:10000});
test('CLI help, list, and actual local prepare backend cover all sixteen roles',()=>{
 assert.equal(cli('--help').status,0);
 const list=cli('list','--json');assert.equal(list.status,0,list.stderr);
 assert.equal(JSON.parse(list.stdout).roles.length,16);
 const run=cli('exercise','--json');assert.equal(run.status,0,run.stderr);
 const report=JSON.parse(run.stdout);
 assert.equal(report.results.length,32);assert.equal(report.qualificationGranted,false);
 assert.equal(report.modelInvoked,false);assert.equal(report.productionWriteAuthorized,false);
 for(const row of report.results){
  const actual=executePreparedRole({employeeId:row.employeeId,source:exerciseSource(row.employeeId,row.variant)});
  assert.deepEqual(row.output,actual);
 }
 assert.equal(cli('exercise','--role','unknown').status,1);
 assert.equal(cli('shell','whoami').status,1);
});
const fake=({badManifest=false,badReceipt=false}={})=>{
 const calls=[];
 const fetchImpl=async (url,options)=>{
  calls.push({url,options});
  if(options.method==='GET')return {ok:true,json:async()=>({data:{schemaVersion:'VAOS_WORKFORCE_EXERCISE_CATALOG_V1',order:EXERCISE_ORDER,cases:badManifest?[]:exerciseManifest(),qualificationGranted:false,modelInvoked:false}})};
  const b=JSON.parse(options.body);
  return {ok:true,json:async()=>({data:{schemaVersion:'VAOS_PRELAUNCH_RUN_V1',requestId:b.requestId,operation:'RUN_ROLE_EXERCISE',variant:b.variant,persistenceVerified:true,qualificationGranted:false,businessEffectsExecuted:false,outputs:[badReceipt?{}:executePreparedRole({employeeId:b.employeeId,source:exerciseSource(b.employeeId,b.variant)})]}})};
 };
 return {calls,fetchImpl};
};
test('hosted runner verifies manifest and each receipt, stops on mismatch, and uses stable request IDs',async()=>{
 const runId='12345678-1234-4234-8234-123456789abc';
 const a=fake(),b=fake();
 for(const f of [a,b]){
  const r=await runHostedExercises({cookie:'vaos_session=test-only',runId,roles:['security'],fetchImpl:f.fetchImpl});
  assert.equal(r.results.length,2);assert.equal(r.qualificationGranted,false);assert.equal(r.status,'HOSTED_SYNTHETIC_EXERCISES_VERIFIED');
  assert.ok(f.calls.every(c=>c.url==='https://vaos.vayushastr.workers.dev/api/workforce-exercise'&&c.options.redirect==='error'));
 }
 assert.deepEqual(a.calls.slice(1).map(c=>JSON.parse(c.options.body).requestId),b.calls.slice(1).map(c=>JSON.parse(c.options.body).requestId));
 const wrong=fake({badManifest:true});await assert.rejects(()=>runHostedExercises({cookie:'vaos_session=test-only',runId,roles:['security'],fetchImpl:wrong.fetchImpl}),/MANIFEST/);assert.equal(wrong.calls.length,1);
 const corrupt=fake({badReceipt:true});await assert.rejects(()=>runHostedExercises({cookie:'vaos_session=test-only',runId,roles:['security'],fetchImpl:corrupt.fetchImpl}),/RECEIPT/);assert.equal(corrupt.calls.length,2);
});
