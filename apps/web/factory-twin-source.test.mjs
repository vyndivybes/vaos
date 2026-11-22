import test from 'node:test';
import assert from 'node:assert/strict';
import {readFactorySourceHealth,summarizeFactorySourceRead} from './factory-twin-source.mjs';
test('empty or unverified enterprise source is HOLD, not zero dispatch records',()=>{
 const x=summarizeFactorySourceRead(null);
 assert.equal(x.status,'HOLD');assert.equal(x.dispatchRecords,null);
 assert.equal(x.physicalFactoryVerified,false);assert.equal(x.productionWriteAuthorized,false);
});
test('valid signed aggregate is not represented as factory telemetry',()=>{
 const x=summarizeFactorySourceRead({schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,
 executiveSignals:{schemaVersion:'VYNDI_EXECUTIVE_SIGNALS_V1',readOnly:true,
 datasets:{dispatch:{status:'OBSERVED',source:'VYNDI_OS_COMPLETE_CANONICAL_AGGREGATE',
 total:2,rows:[{category:'shipped',status:'complete',record_count:2}]}}}});
 assert.equal(x.dispatchStatus,'OBSERVED');assert.equal(x.dispatchRecords,2);
 assert.equal(x.physicalFactoryVerified,false);assert.equal(x.liveMesVerified,false);
});
test('network errors fail closed',async()=>{
 const x=await readFactorySourceHealth(async()=>{throw Error('offline')});
 assert.equal(x.status,'HOLD');assert.equal(x.dispatchRecords,null);
});
