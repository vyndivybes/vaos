import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {SOCKETS,resolveEngineeringSockets,validateSocketSubmission} from './v3-engineering-sockets.mjs';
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
