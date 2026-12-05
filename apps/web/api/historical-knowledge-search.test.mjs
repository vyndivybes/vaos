import test from 'node:test';
import assert from 'node:assert/strict';
import {validateHistorySearch,searchHistoryRecord,createHistoricalSearchHandler} from './historical-knowledge-search.mjs';

test('search requires authorized source and bounded query',()=>{
 assert.deepEqual(validateHistorySearch({source:'gmail',query:'engineering'}),{source:'gmail',query:'engineering',cursor:null});
 assert.throws(()=>validateHistorySearch({source:'gmail',query:'x'}));
 assert.throws(()=>validateHistorySearch({source:'other',query:'engineering'}));
 assert.throws(()=>validateHistorySearch({source:'drive',query:'engineering',url:'outside'}));
});
test('full text search returns only bounded source-linked excerpts',()=>{
 const found=searchHistoryRecord({source:'gmail',id:'a',subject:'Decision about design',
  text:'A recorded design decision with documented rationale.'},'design');
 assert.equal(found.id,'a');
 assert.equal(found.source,'gmail');
 assert.ok(found.excerpt.includes('design'));
 assert.equal(found.text,undefined);
 assert.equal(searchHistoryRecord({source:'gmail',id:'b',subject:'Unrelated',text:'none'},'design'),null);
});

import {sealRecord} from './historical-knowledge-index.mjs';
test('bounded cursor pages never discard matching records at the page boundary',async()=>{
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const prefix='runtime/history-index/v1/records/gmail/';
 const rows=await Promise.all(Array.from({length:20},async(_,i)=>({key:prefix+i+'.json',body:JSON.stringify(await sealRecord({source:'gmail',id:String(i),subject:'Engineering',text:'fixture'},key))})));
 const bucket={list:async({limit,cursor})=>{assert.equal(limit,15);const offset=Number(cursor||0),objects=rows.slice(offset,offset+limit);return {objects,truncated:offset+limit<rows.length,cursor:String(offset+limit)}},get:async path=>{const body=rows.find(r=>r.key===path).body;return {size:body.length,text:async()=>body}}};
 const handler=createHistoricalSearchHandler({getSession:()=>({email:'shyamsundhar1982@gmail.com'})});
 const run=async cursor=>{let output,status;await handler({method:'POST',url:'https://vaos.example/api/historical-knowledge-search',headers:{origin:'https://vaos.example'},body:{source:'gmail',query:'engineering',cursor},env:{VAOS_HISTORICAL_INDEX_CONTROL:'founder-manual-encrypted-v1',VAOS_ARTIFACTS:bucket,VAOS_GOOGLE_VAULT_KEY:key}},{setHeader(){},status(n){status=n;return this},json(v){output=v;return this}});assert.equal(status,200);return output.data;};
 const first=await run(null),second=await run(first.nextCursor);
 assert.equal(first.results.length,15);assert.equal(first.hasMore,true);assert.equal(second.results.length,5);assert.equal(second.hasMore,false);
 assert.equal(new Set([...first.results,...second.results].map(r=>r.id)).size,20);
 assert.equal(second.actionAuthorized,false);assert.equal(second.archiveComplete,false);
});
