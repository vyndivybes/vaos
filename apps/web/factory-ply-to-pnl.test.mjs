import test from 'node:test';
import assert from 'node:assert/strict';
import {projectPlyThread,reviewCureEvidence,calculateSerialEconomics} from './factory-ply-to-pnl.mjs';
const frame={serial:'DEMO-F002',lotId:'PP-101',workOrder:'WO-102',model:'Road',plyKit:'KIT-202',mouldId:'M-ROAD-R3',cureBatch:'CURE-DEMO-01',stage:'quality',sourceMode:'SCENARIO',physicalFactoryVerified:false,frameQuality:'SCENARIO_RELEASE',finalQuality:'HOLD',lot:{daysToExpiry:21,outHours:3,maxOutHours:24,reviewHold:false},qaEvents:[]};
const projection={schemaVersion:1,sourceMode:'SCENARIO',authority:'VAOS_SCENARIO',productionWriteAuthorized:false,truncated:false,frames:[frame]};
const selector={mode:'SCENARIO',kind:'serial',id:'DEMO-F002'};
test('Ply thread keeps exact selected serial and source mode, holds absent costs and release evidence',()=>{
 const r=projectPlyThread(projection,selector);
 assert.equal(r.status,'SCENARIO');assert.equal(r.frames[0].serial,frame.serial);
 assert.equal(r.frames[0].lot.outHours,3);assert.equal(r.frames[0].finalQuality,'HOLD');
 assert.equal(r.frames[0].actualUnitCostInr,null);assert.equal(r.frames[0].actualGrossMarginPct,null);
 assert.equal(r.frames[0].releaseAuthorized,false);assert.equal(r.productionWriteAuthorized,false);
 assert.equal(projectPlyThread(projection,{...selector,id:'DEMO-F003'}).status,'HOLD');
 assert.equal(projectPlyThread(projection,{...selector,mode:'VERIFIED_LIVE'}).status,'HOLD');
 assert.equal(projectPlyThread({...projection,frames:[frame,frame]},selector).status,'HOLD');
});
const packet={schemaVersion:'VAOS_LOCAL_CURE_EVIDENCE_V1',frameSerial:frame.serial,cureBatch:frame.cureBatch,units:{temperature:'C',pressure:'bar_g',vacuum:'bar_abs'},samples:[
 {seconds:0,temperatureC:25,pressureBarGauge:0,vacuumBarAbsolute:.1},
 {seconds:60,temperatureC:27,pressureBarGauge:.2,vacuumBarAbsolute:.1},
 {seconds:120,temperatureC:30,pressureBarGauge:.4,vacuumBarAbsolute:.2}
],media:[{kind:'thermal_image',sha256:'a'.repeat(64),reference:'thermal-01'},{kind:'layup_image',sha256:'b'.repeat(64),reference:'layup-01'},{kind:'operator_transcript',sha256:'c'.repeat(64),reference:'note-01'}]};
test('Local cure review derives descriptive measurements, binds selected batch, cannot predict void or certify cure',()=>{
 const r=reviewCureEvidence(packet,frame);
 assert.equal(r.status,'LOCAL_EVIDENCE_REVIEW');assert.equal(r.sampleCount,3);
 assert.equal(r.peakTemperatureC,30);assert.equal(r.maxObservedHeatingRateCPerMin,3);
 assert.equal(r.minimumVacuumAbsoluteBar,.1);assert.equal(r.maxSampleGapSeconds,60);
 assert.equal(r.mediaReferences,3);assert.equal(r.mediaBytesVerified,false);assert.equal(r.rawMediaInterpreted,false);
 assert.equal(r.predictedVoidPct,null);assert.equal(r.cureCertified,false);assert.equal(r.actuationAuthorized,false);
 assert.equal(reviewCureEvidence({...packet,cureBatch:'OTHER'},frame).status,'HOLD');
 assert.equal(reviewCureEvidence({...packet,samples:[...packet.samples,packet.samples[1]]},frame).status,'HOLD');
 assert.equal(reviewCureEvidence({...packet,units:{...packet.units,vacuum:'bar_g'}},frame).status,'HOLD');
 assert.equal(reviewCureEvidence({...packet,samples:[{...packet.samples[0],vacuumBarAbsolute:-.95},...packet.samples.slice(1)]},frame).status,'HOLD');
 assert.equal(reviewCureEvidence({...packet,media:[{kind:'thermal_image',sha256:'fake',reference:'x'}]},frame).status,'HOLD');
});
test('Explicit serial economics is assumption-only, no actual margin or fake posted cost',()=>{
 const r=calculateSerialEconomics(frame,{sellingPriceInr:80000,materialInr:20000,conversionInr:15000,otherDirectInr:5000});
 assert.equal(r.status,'SCENARIO');assert.equal(r.unitCostInr,40000);assert.equal(r.grossMarginPct,50);
 assert.equal(r.actualFinancialsVerified,false);
 assert.equal(calculateSerialEconomics(frame,{sellingPriceInr:80000,materialInr:null,conversionInr:15000,otherDirectInr:5000}).status,'HOLD');
 assert.equal(calculateSerialEconomics(frame,{sellingPriceInr:0,materialInr:0,conversionInr:0,otherDirectInr:0}).grossMarginPct,null);
});
