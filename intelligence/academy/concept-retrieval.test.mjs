import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildAcademyPilot} from './dataset.mjs';
import {createAcademyConceptRetriever,buildAcademyContext} from './concept-retrieval.mjs';
import {benchmarkConceptRetrieval} from './concept-benchmark.mjs';
test('concept retrieval bridges domain synonyms, returns only training references and excludes labels',()=>{
 const rows=buildAcademyPilot(),train=new Set(rows.filter(r=>r.split==='train').map(r=>r.id)),lookup=createAcademyConceptRetriever(rows);
 const result=lookup('sourcing replenishment deficit');assert.equal(result.matches[0].role,'procurement');assert.ok(result.matches.every(r=>train.has(r.id)&&!Object.hasOwn(r,'expected')&&r.score>0&&r.score<=1));
 assert.equal(result.actionAuthorized,false);assert.equal(result.modelInvoked,false);
 const context=buildAcademyContext(result);assert.match(context.context,/SYNTHETIC_REFERENCE_ONLY/);assert.equal(context.productionFactsVerified,false);assert.equal(context.actionAuthorized,false);
 assert.throws(()=>buildAcademyContext({...result,actionAuthorized:true}));assert.deepEqual(lookup('zzzzxxxxxvvvv').matches,[]);assert.throws(()=>lookup('stock',{limit:6}));
});
test('recorded development probes are reproducible, not independent semantic accuracy',()=>{
 const measured=benchmarkConceptRetrieval(),recorded=JSON.parse(readFileSync(new URL('./research/concept-retrieval-report.json',import.meta.url),'utf8'));
 assert.deepEqual(measured,recorded);assert.ok(measured.concept.top1Correct>=measured.lexical.top1Correct);assert.equal(measured.independentHoldout,false);assert.equal(measured.learnedEmbedding,false);
});
