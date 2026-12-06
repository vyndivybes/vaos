import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateUnfulfilledDemand, calculateMaterialShortage, reconcileInventory,
  calculateTrialBalanceDifference, calculateAttendanceExceptions,
  calculateNominalAxialStress, calculateAxialStrain, calculateSquaredDistance3d,
  calculateParallelCapacity, calculateCycleTime, calculateTaktTime,
  calculateUtilization, calculateRiskExposure, assessQualitySample, isMaintenanceDue,
  calculateMovingAverage, calculateSampleVariance, forecastLinearTrend,
} from './deterministic-calculations.mjs';

test('deterministic calculators return unit-bound, auditable values for qualified examples',()=>{
  assert.deepEqual(calculateUnfulfilledDemand({ordered:100,fulfilled:72,unit:'units'}),{value:28,unit:'units'});
  assert.deepEqual(calculateMaterialShortage({required:45,available:31,unit:'kg'}),{value:14,unit:'kg'});
  assert.deepEqual(reconcileInventory({opening:20,receipts:9,issues:11,unit:'pieces'}),{value:18,unit:'pieces'});
  assert.deepEqual(calculateTrialBalanceDifference({debitPaise:5001,creditPaise:5000}),{differencePaise:1,balanced:false});
  assert.deepEqual(calculateAttendanceExceptions({scheduled:24,present:22}),{value:2,unit:'people'});
  assert.deepEqual(calculateNominalAxialStress({loadN:1000,areaMm2:25}),{stressMPa:40,certifiedAllowable:false});
  assert.deepEqual(calculateAxialStrain({elongationMm:0.5,initialLengthMm:250}),{strain:0.002,dimensionless:true,certifiedAllowable:false});
  assert.deepEqual(calculateSquaredDistance3d({pointA:[0,0,0],pointB:[3,4,12],unit:'mm'}),{value:169,unit:'mm²'});
  assert.deepEqual(calculateParallelCapacity({stations:2,minutesPerShift:480,days:20,utilizationPct:80,minutesPerUnit:60}),{value:256,unit:'units',scenarioOnly:true});
  assert.deepEqual(calculateMaterialShortage({required:2,available:3,unit:'kg'}),{value:0,unit:'kg'});
  assert.deepEqual(calculateCycleTime({availableMinutes:480,completedUnits:96}),{value:5,unit:'minutes/unit'});
  assert.deepEqual(calculateTaktTime({availableMinutes:480,customerDemand:120}),{value:4,unit:'minutes/unit'});
  assert.deepEqual(calculateUtilization({usedMinutes:360,availableMinutes:480}),{value:75,unit:'percent'});
  assert.deepEqual(calculateRiskExposure({probabilityPct:20,impactScore:4}),{value:80,unit:'risk-points'});
  assert.deepEqual(assessQualitySample({sampleSize:80,rejected:2,allowedRejects:2}),{decision:'PASS',accepted:78,actionAuthorized:false});
  assert.deepEqual(assessQualitySample({sampleSize:80,rejected:3,allowedRejects:2}),{decision:'HOLD',accepted:77,actionAuthorized:false});
  assert.equal(isMaintenanceDue({currentRunHours:1200,lastServiceHours:1000,intervalHours:200}).due,true);
  assert.deepEqual(calculateMovingAverage({observations:[20,25,30],unit:'hours'}),{value:25,unit:'hours',validatedPrediction:false});
  assert.deepEqual(calculateSampleVariance({observations:[2,4,6],unit:'mm'}),{value:4,unit:'mm²',sampleSize:3,validatedStatistic:false});
  assert.deepEqual(forecastLinearTrend({observations:[3,5,7],horizon:2,unit:'units'}),{value:11,unit:'units',horizon:2,method:'ORDINARY_LEAST_SQUARES_TREND',validatedPrediction:false});
  assert.ok(Math.abs(calculateSampleVariance({observations:[1,2,2,4],unit:'hours'}).value-19/12)<1e-12);
  assert.ok(Math.abs(forecastLinearTrend({observations:[2,3,5],horizon:2,unit:'units'}).value-47/6)<1e-12);
});

test('mathematical admission rejects missing, negative, inconsistent, non-finite and divide-by-zero inputs',()=>{
  for(const run of [
    ()=>calculateUnfulfilledDemand({ordered:-1,fulfilled:0,unit:'units'}),
    ()=>calculateUnfulfilledDemand({ordered:2,fulfilled:3,unit:'units'}),
    ()=>calculateMaterialShortage({required:-1,available:1,unit:'kg'}),
    ()=>reconcileInventory({opening:2,receipts:1,issues:4,unit:'pieces'}),
    ()=>calculateTrialBalanceDifference({debitPaise:1.5,creditPaise:1}),
    ()=>calculateAttendanceExceptions({scheduled:1,present:2}),
    ()=>calculateNominalAxialStress({loadN:100,areaMm2:0}),
    ()=>calculateAxialStrain({elongationMm:1,initialLengthMm:0}),
    ()=>calculateSquaredDistance3d({pointA:[0,0],pointB:[1,2],unit:'mm'}),
    ()=>calculateParallelCapacity({stations:1,minutesPerShift:1,days:1,utilizationPct:101,minutesPerUnit:0}),
    ()=>calculateCycleTime({availableMinutes:1,completedUnits:0}),
    ()=>calculateTaktTime({availableMinutes:1,customerDemand:0}),
    ()=>calculateUtilization({usedMinutes:481,availableMinutes:480}),
    ()=>calculateRiskExposure({probabilityPct:101,impactScore:2}),
    ()=>assessQualitySample({sampleSize:10,rejected:-1,allowedRejects:1}),
    ()=>isMaintenanceDue({currentRunHours:9,lastServiceHours:10,intervalHours:1}),
    ()=>calculateMovingAverage({observations:[1,NaN],unit:'hours'}),
    ()=>calculateSampleVariance({observations:[1],unit:'hours'}),
    ()=>calculateSampleVariance({observations:[1,1e308,-1e308],unit:'hours'}),
    ()=>forecastLinearTrend({observations:[1],horizon:1,unit:'units'}),
    ()=>forecastLinearTrend({observations:[1,2],horizon:0,unit:'units'}),
    ()=>forecastLinearTrend({observations:[1,2],horizon:1,unit:''}),
  ]) assert.throws(run);
  assert.throws(()=>calculateSquaredDistance3d({pointA:[0,0,0],pointB:[1,1,1],unit:'kg'}));
});
