import test from 'node:test';
import assert from 'node:assert/strict';
import enhanced from './factory-twin-enhanced-des.mjs';
import {buildCorrectedScenarioParams,runEventDrivenSimulation} from './factory-twin-corrected-des-scenario.mjs';
import {ILLUSTRATIVE_BUFFER_CAPS} from './factory-twin-enhanced-scenarios.mjs';

// Same seed, equipment, shift, quality and gross starts. The frozen engine
// admits all orders initially; match that policy in the enhanced engine.
// A separate scheduled case measures the effect of staged admission.
test('G01 matched-input scenario comparison, not plant calibration', () => {
 const grossStarts=316;
 const dailyRelease=Array.from({length:22},(_,i)=>14+(i<8?1:0));
 assert.equal(dailyRelease.reduce((a,b)=>a+b,0),grossStarts);
 assert.ok(dailyRelease.every(n=>n<=15));
 const rows=[];
 for(const seed of [12345,117074,221803]){
   const common=()=>({...buildCorrectedScenarioParams('BASELINE',seed),grossStarts,recordEvents:false});
   const frozen=runEventDrivenSimulation(common());
   const constrained=(release)=>enhanced.runEventDrivenSimulation({...common(),dailyRelease:release,bufferCapacity:{...ILLUSTRATIVE_BUFFER_CAPS},transport:{capacity:4,durationMin:2},scenarioBom:{frameKit:1,forkKit:1,componentKit:1},openingInventory:{frameKit:grossStarts,forkKit:grossStarts,componentKit:grossStarts},productVariants:['Road']});
   const batch=constrained([grossStarts,...Array(21).fill(0)]);
   const scheduled=constrained(dailyRelease);
   for(const result of [frozen,batch,scheduled]){
     assert.equal(result.grossStarts,grossStarts);
     assert.equal(result.conserved,true);
     assert.ok(Number.isInteger(result.completedSaleableBicycles));
     assert.ok(result.completedSaleableBicycles>=0 && result.completedSaleableBicycles<=grossStarts);
   }
   for(const result of [batch,scheduled]){
     assert.equal(result.admittedGrossStarts+result.unadmittedOrders,grossStarts);
     for(const [stage,cap] of Object.entries(ILLUSTRATIVE_BUFFER_CAPS)) assert.ok(result.peakBufferOccupancy[stage]<=cap,stage);
     assert.ok(result.peakTransportInUse<=4);
   }
   rows.push({seed,frozen:frozen.completedSaleableBicycles,enhancedBatch:batch.completedSaleableBicycles,enhancedScheduled:scheduled.completedSaleableBicycles,scheduledUnadmitted:scheduled.unadmittedOrders});
 }
 console.log(JSON.stringify({status:'SCENARIO_ONLY',calibratedToPlant:false,grossStarts,target:300,rows}));
});
