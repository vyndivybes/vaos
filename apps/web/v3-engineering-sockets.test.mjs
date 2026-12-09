import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,lstatSync,realpathSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {ENGINEERING_SOCKET_SUBMISSIONS} from './v3-engineering-artifact-registry.mjs';
import {SOCKETS,resolveEngineeringSockets,validateSocketSubmission,validateSocketManifest} from './v3-engineering-sockets.mjs';
const valid={schemaVersion:'VAOS_ENGINEERING_SOCKET_V1',socketId:'vaea-cad',kind:'product-geometry',revision:'R56',sha256:'a'.repeat(64),manifestPath:'engineering-artifacts/vaea-cad/R56/manifest.json',sourceCommit:'b'.repeat(40)};
test('empty sockets preserve available development and never grant production authority',()=>{
 const rows=resolveEngineeringSockets([]);
 assert.equal(rows.length,SOCKETS.length);
 assert.ok(rows.some(row=>row.status==='AVAILABLE_SCENARIO'));
 assert.ok(rows.some(row=>row.status==='AWAITING_ARTIFACT'));
 assert.ok(rows.every(row=>row.productionAuthorized===false&&row.physicalRelease===false));
});
test('a compatible Antigravity manifest connects to its named socket for review only',()=>{
 const verdict=validateSocketSubmission(valid);
 assert.equal(verdict.valid,true);
 const rows=resolveEngineeringSockets([valid]);
 const cad=rows.find(row=>row.id==='vaea-cad');
 assert.equal(cad.status,'CANDIDATE_RECEIVED');
 assert.equal(cad.submission.revision,'R56');
 assert.equal(cad.productionAuthorized,false);
});
test('unknown, mismatched, unsafe and malformed payloads remain disconnected',()=>{
 for(const changes of [{schemaVersion:'v2'},{socketId:'unknown'},{kind:'laminate'},{revision:'../R56'},{manifestPath:'https://example.org/m.json'},{manifestPath:'engineering-artifacts/vaea-cad/R56/../manifest.json'},{sha256:'bad'},{sourceCommit:'main'},{productionAuthorized:true}]){
  assert.equal(validateSocketSubmission({...valid,...changes}).valid,false,JSON.stringify(changes));
 }
 assert.equal(resolveEngineeringSockets([valid,valid]).find(x=>x.id==='vaea-cad').status,'CONFLICT_HOLD');
});
test('all current engineering navigation links refer to shipped assets and progress is in V3',()=>{
 const html=readFileSync(new URL('./v3/index.html',import.meta.url),'utf8');
 assert.match(html,/id="view-engineering"/);
 assert.match(html,/data-nav="engineering"/);
 assert.match(html,/src="\/v3-engineering-sockets.mjs"/);
 for(const socket of SOCKETS){
  const path=socket.href.split('#')[0];
  assert.ok(path.startsWith('/'));
  assert.ok(existsSync(new URL('.'+(path==='/v3/'?'/v3/index.html':path),import.meta.url)),socket.href);
 }
});

test('typed manifests contain the exact deliverables, and never grant manufacturing release',()=>{
 const socket=SOCKETS.find(x=>x.id===valid.socketId);
 const manifest={schemaVersion:valid.schemaVersion,socketId:valid.socketId,kind:valid.kind,revision:valid.revision,sourceCommit:valid.sourceCommit,artifacts:socket.deliverables.map(name=>({name,sha256:'c'.repeat(64),bytes:10}))};
 assert.equal(validateSocketManifest(valid,manifest).valid,true);
 assert.equal(validateSocketManifest(valid,manifest).physicalRelease,false);
 assert.equal(validateSocketManifest(valid,{...manifest,revision:'R57'}).valid,false);
 assert.equal(validateSocketManifest(valid,{...manifest,artifacts:manifest.artifacts.slice(1)}).valid,false);
 assert.equal(validateSocketManifest(valid,{...manifest,artifacts:manifest.artifacts.map((a,i)=>i===0?{...a,name:'../escape.step'}:a)}).valid,false);
});
test('every future registered artifact manifest and file must actually exist and match SHA-256',()=>{
 const root=realpathSync(fileURLToPath(new URL('../../',import.meta.url)));
 const registry=ENGINEERING_SOCKET_SUBMISSIONS;
 assert.ok(Array.isArray(registry));
 assert.equal(new Set(registry.map(x=>x.socketId)).size,registry.length);
 const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 function readSafe(path){
  assert.ok(path.startsWith(root+sep),'file must stay inside repository');
  assert.ok(lstatSync(path).isFile(),'regular artifact file required');
  assert.equal(realpathSync(path),path,'no symbolic links in artifact path');
  return readFileSync(path);
 }
 for(const submission of registry){
  assert.equal(validateSocketSubmission(submission).valid,true);
  const path=resolve(root,submission.manifestPath);
  const bytes=readSafe(path);
  assert.equal(hash(bytes),submission.sha256);
  const manifest=JSON.parse(bytes);
  assert.equal(validateSocketManifest(submission,manifest).valid,true);
  for(const artifact of manifest.artifacts){
   const data=readSafe(resolve(dirname(path),artifact.name));
   assert.equal(data.length,artifact.bytes,artifact.name);
   assert.equal(hash(data),artifact.sha256,artifact.name);
  }
 }
});
