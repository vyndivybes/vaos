import test from 'node:test';
import assert from 'node:assert/strict';
import { createPostgresKnowledgeExchangePersistence } from './knowledge-exchange-postgres.mjs';

test('missing trusted database transaction fails closed', async()=>{
 const gate=createPostgresKnowledgeExchangePersistence();
 assert.equal((await gate({})).status,'HOLD');
});
test('invalid input never reaches a database transaction', async()=>{
 let calls=0;
 const gate=createPostgresKnowledgeExchangePersistence({withSqlTransaction:async()=>{calls++;throw Error('not reached');}});
 assert.equal((await gate(null)).status,'HOLD');
 assert.equal(calls,0);
});
test('unavailable database rolls back without exposing connection details', async()=>{
 const gate=createPostgresKnowledgeExchangePersistence({withSqlTransaction:async()=>{throw Error('private database detail');}});
 const r=await gate({});
 assert.equal(r.status,'HOLD');
 assert.doesNotMatch(JSON.stringify(r),/private database/);
});
