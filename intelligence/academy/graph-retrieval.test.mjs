import test from 'node:test';
import assert from 'node:assert/strict';
import {buildAcademyPilot} from './dataset.mjs';
import {createAcademyGraphRetriever,createAcademyGroundingReader} from './graph-retrieval.mjs';
import {benchmarkAcademyRetrieval} from './retrieval-benchmark.mjs';
test('authored paraphrases retrieve intended roles, without claiming pretrained embeddings or independent evidence',()=>{
 const r=benchmarkAcademyRetrieval();assert.equal(r.samples,17);assert.equal(r.conceptTop1,17);assert.equal(r.independentHoldout,false);assert.equal(r.pretrainedEmbeddingUsed,false);assert.equal(r.actionAuthorized,false);
});
test('one-hop graph stays within explicit role scope and cites train-only source IDs',()=>{
 const rows=buildAcademyPilot(),get=createAcademyGraphRetriever(rows),train=new Set(rows.filter(r=>r.split==='train').map(r=>r.id));
 const found=get('component deficit',{expand:true});assert.deepEqual(found.matches.map(x=>x.role),['procurement','inventory']);
 assert.equal(found.links.length,1);assert.equal(found.links[0].kind,'AUTHORED_TEACHING_RELATION');assert.ok(found.matches.every(x=>train.has(x.id)));assert.equal(found.liveGraphVerified,false);
 assert.deepEqual(get('component deficit',{role:'procurement',expand:true}).matches.map(x=>x.role),['procurement']);
 assert.equal(get('component deficit',{limit:1,expand:true}).links.length,0);assert.deepEqual(get('quantum banana',{expand:true}).matches,[]);
 assert.throws(()=>get('stock balance',{role:'other'}));assert.throws(()=>get('stock balance',{limit:6}));
});
test('tampered data is rejected and input or result mutation cannot modify the index',()=>{
 const rows=buildAcademyPilot();assert.throws(()=>createAcademyGraphRetriever([{...rows[0],productionEffectsAuthorized:true},...rows.slice(1)]));
 const get=createAcademyGraphRetriever(rows),r=get('component deficit'),id=r.matches[0].id;
 r.matches[0].input.required=-999;rows.find(x=>x.id===id).input.required=-888;
 assert.notEqual(get('component deficit').matches[0].input.required,-999);assert.notEqual(get('component deficit').matches[0].input.required,-888);
});

test('grounding packets are bounded, source-linked synthetic teaching context, not model answers',()=>{
 const read=createAcademyGroundingReader(buildAcademyPilot()),p=read('component deficit',{expand:true,limit:2});
 assert.equal(p.references.length,2);assert.equal(p.relationships.length,1);assert.match(p.instruction,/not current business facts/);assert.equal(p.modelInvoked,false);assert.equal(p.actionAuthorized,false);assert.equal(p.liveSourceVerified,false);
 assert.equal(read('quantum banana').status,'NO_TEACHING_REFERENCE');assert.deepEqual(read('quantum banana').references,[]);
});
