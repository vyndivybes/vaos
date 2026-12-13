import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateStochasticFactoryDes } from './factory-twin-des-v3.mjs';
import { createFactoryDppSignHandler } from './api/factory-dpp-sign.mjs';
import { runSoftPlcCommissioningCycle } from './factory-twin-soft-plc.mjs';
import { evaluatePrepregLot, calculateReferenceSchedule } from './factory-command-v5-operations.mjs';
import { createFactoryTelemetryIngestHandler } from './api/factory-telemetry-ingest.mjs';
import { answerFactoryQuery, formatDesMaterialBalance } from './factory-command-v5-jarvis.mjs';

const founder = () => ({email:'shyamsundhar1982@gmail.com'});
const response = () => ({code:200, body:null, setHeader(){}, status(code){this.code=code;return this;},json(body){this.body=body;return this;}});
const liveRequest = {method:'POST',url:'https://vaos.local/api/factory-dpp-sign',headers:{origin:'https://vaos.local','content-type':'application/json'},body:{frameSerial:'LIVE-F900',mode:'VERIFIED_LIVE'}};

test('FT2: all released kits remain accounted for even when QA occurs beyond horizon', () => {
  const r=simulateStochasticFactoryDes({shifts:2,warmupShifts:0,shiftHours:1,kitsPerShift:12,replications:1,firstPassYield:0,maxReworkPasses:0,varianceScale:0});
  assert.equal(r.status,'SCENARIO');
  assert.equal(r.releasedKits,24);
  assert.equal(r.totalGoodOutput.mean+r.meanScrapped+r.meanEndWipCarryover,24);
  assert.equal(r.materialBalanceVerified,true);
  assert.equal(r.calibratedToPlant,false);
});
test('FT3: verified live passport requires an explicitly configured signing provider', async () => {
  const frame={serial:'LIVE-F900',sourceMode:'VERIFIED_LIVE',model:'Road',workOrder:'WO-900',lotId:'LOT-900',stage:'ASSY',physicalFactoryVerified:true,sourceReceipt:'TEST-SOURCE-RECEIPT-1'};
  const handler=createFactoryDppSignHandler({sessionVerifier:founder,readThread:async()=>({schemaVersion:1,productionWriteAuthorized:false,truncated:false,sourceMode:'VERIFIED_LIVE',authority:'VYNDI_OS',frames:[frame]})});
  const res=response();await handler({...liveRequest,env:{}},res);
  assert.equal(res.code,409);
});
test('FT3: incorrect serial and unverified source mode cannot generate a live passport', async () => {
  for(const projection of [
    {sourceMode:'VERIFIED_LIVE',authority:'VYNDI_OS',frames:[{serial:'OTHER-F900',sourceMode:'VERIFIED_LIVE'}]},
    {sourceMode:'SCENARIO',authority:'VAOS',frames:[{serial:'LIVE-F900',sourceMode:'SCENARIO'}]}
  ]) {
    const handler=createFactoryDppSignHandler({sessionVerifier:founder,readThread:async()=>projection});
    const res=response();await handler(liveRequest,res);
    assert.equal(res.code,422);
  }
});
test('FT4: a fault requested beyond the completed simulation cannot earn a commissioning pass', () => {
  const r=runSoftPlcCommissioningCycle({fault:'ESTOP_PRESSED',injectAtMinute:360,holdMinutes:45});
  assert.equal(r.status,'HOLD');
  assert.equal(r.reason,'FAULT_NOT_EXERCISED');
  assert.equal(r.actuationEnabled,false);
});
test('FT5: unknown or negative material out-time and untyped schedule status fail closed', () => {
  for(const lot of [{days:5,outHours:-1,maxOutHours:24,review:false},{days:5,outHours:1,review:false},{days:5,outHours:1,maxOutHours:24}]) {
    assert.equal(evaluatePrepregLot(lot).releaseAllowed,false);
  }
  assert.equal(calculateReferenceSchedule({queued:10,missedSlots:0,operators:10,paintDown:'false'}),null);
});
test('FT6: old historian observations do not count as current telemetry', async () => {
  const now=Date.parse('2026-11-29T15:00:00Z');
  const handler=createFactoryTelemetryIngestHandler({sessionVerifier:founder,now:()=>now,controlRpc:async()=>({registeredGateways:1,states:[
    {deviceId:'CURE-01',lastSequence:9,observedAt:new Date(now-121000).toISOString(),readings:{temperatureC:128}},
    {deviceId:'ENV-01',lastSequence:2,observedAt:new Date(now-1000).toISOString(),readings:{humidityPercent:50}}
  ]})});
  const res=response();
  await handler({method:'GET',headers:{},env:{SUPABASE_URL:'https://example.test',VAOS_DB_RPC_SECRET:'fixture'}},res);
  assert.equal(res.code,200);
  assert.equal(res.body.data.observedDevices,1);
  const old=res.body.data.devices.find(x=>x.deviceId==='CURE-01');
  assert.equal(old.status,'HOLD');assert.equal(old.reason,'STALE_FRAME');assert.equal(old.readings,null);
  assert.equal(res.body.data.actuationEnabled,false);
});
test('FT7: JARVIS answers material balance from the actual scenario and refuses unsupported writes', () => {
  const result=simulateStochasticFactoryDes({shifts:2,warmupShifts:0,replications:1,kitsPerShift:4});
  const answer=answerFactoryQuery('Hey Jarvis, material balance?',{materialBalance:()=>formatDesMaterialBalance(result)});
  assert.equal(answer.status,'SCENARIO');
  assert.match(answer.answer,/8 released kits/);
  assert.match(answer.answer,/WIP/);
  assert.equal(answer.productionWriteAuthorized,false);
  assert.equal(formatDesMaterialBalance({status:'HOLD'}),null);
  assert.equal(answerFactoryQuery('change material balance',{}).status,'HOLD');
});

test('FT6: historian rechecks equipment bounds and rejects ambiguous snapshots',async()=>{
 const now=Date.parse('2026-12-13T12:00:00Z');
 const sample={deviceId:'ENV-01',lastSequence:1,observedAt:new Date(now).toISOString(),readings:{humidityPercent:50}};
 async function read(states){
  const handler=createFactoryTelemetryIngestHandler({
   sessionVerifier:founder,now:()=>now,controlRpc:async()=>({registeredGateways:1,states})
  });
  const res=response();
  await handler({method:'GET',headers:{},env:{SUPABASE_URL:'https://example.test',VAOS_DB_RPC_SECRET:'fixture'}},res);
  return res;
 }
 for(const patch of [{lastSequence:-1},{lastSequence:1.2},{readings:{}},{readings:{spindleRpm:5}},
  {readings:{humidityPercent:101}},{readings:{humidityPercent:'50'}}]){
  const res=await read([{...sample,...patch}]);
  assert.equal(res.code,200);
  assert.equal(res.body.data.observedDevices,0);
  const device=res.body.data.devices.find(d=>d.deviceId===sample.deviceId);
  assert.equal(device.status,'HOLD');
  assert.equal(device.readings,null);
 }
 assert.equal((await read([sample,sample])).code,503);
 assert.equal((await read(null)).code,503);
 assert.equal((await read([sample])).body.data.observedDevices,1);
});
