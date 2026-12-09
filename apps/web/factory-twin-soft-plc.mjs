/**
 * Wave 1 — Soft-PLC Virtual Commissioning & Fault-Injection Harness for CURE-01.
 * Emulates deterministic IEC 61131-3 cyclic scan logic, safety interlocks, PID heater/pressure
 * outputs, and fail-safe abort transitions prior to physical controller deployment.
 * Zero physical PLC connection or machine actuation authority.
 */

const AUTHORITY = Object.freeze({
  physicalFactoryVerified: false,
  productionWriteAuthorized: false,
  plcHardwareConnected: false,
  actuationEnabled: false,
});

const hold = (reason) => Object.freeze({
  kind: 'SOFT_PLC_COMMISSIONING_V1',
  status: 'HOLD',
  reason,
  ...AUTHORITY,
});

export const ALLOWED_FAULT_INJECTIONS = Object.freeze([
  'NONE',
  'THERMOCOUPLE_OPEN',
  'VACUUM_BAG_LEAK',
  'DOOR_LOCK_DROP',
  'OVER_TEMPERATURE_RUNAWAY',
  'ESTOP_PRESSED',
  'POWER_DIP',
]);

/**
 * Runs a deterministic cyclic scan virtual commissioning test of the CURE-01 autoclave logic.
 */
export function runSoftPlcCommissioningCycle({
  fault = 'NONE',
  injectAtMinute = 60,
  targetHoldTempC = 128,
  targetPressureBar = 5.5,
  holdMinutes = 60,
} = {}) {
  if (!ALLOWED_FAULT_INJECTIONS.includes(fault)) return hold('UNKNOWN_FAULT_INJECTION');
  if (
    typeof injectAtMinute !== 'number' || !Number.isFinite(injectAtMinute) || injectAtMinute < 0 || injectAtMinute > 360 ||
    typeof targetHoldTempC !== 'number' || !Number.isFinite(targetHoldTempC) || targetHoldTempC < 60 || targetHoldTempC > 200 ||
    typeof targetPressureBar !== 'number' || !Number.isFinite(targetPressureBar) || targetPressureBar < 1 || targetPressureBar > 12 ||
    typeof holdMinutes !== 'number' || !Number.isFinite(holdMinutes) || holdMinutes < 10 || holdMinutes > 240
  ) {
    return hold('INVALID_RECIPE_SETPOINTS');
  }

  let state = 'INTERLOCK_CHECK';
  let chamberTempC = 24;
  let pressureBar = 1.0;
  let vacuumBagKpa = -92;
  let heaterDutyPct = 0;
  let ventValveOpen = false;
  let holdElapsed = 0;
  let activeAlarm = null;
  let integralErr = 0;

  const events = [
    Object.freeze({ minute: 0, state: 'INTERLOCK_CHECK', detail: 'Door closed, locking ring engaged, E-stop clear, TC-01..04 healthy' }),
  ];
  const samples = [];
  let terminalMinute=0;
  const recordSample=minute=>Object.freeze({minute,state,chamberTempC:Number(chamberTempC.toFixed(1)),pressureBar:Number(pressureBar.toFixed(2)),vacuumBagKpa,heaterDutyPct:Number(heaterDutyPct.toFixed(1)),ventValveOpen});
  samples.push(recordSample(0));

  const maxMinutes = 240;
  for (let minute = 1; minute <= maxMinutes; minute++) {
    terminalMinute=minute;
    const faultActive = fault !== 'NONE' && minute >= injectAtMinute;

    // Synthesize plant sensor inputs including injected fault behavior
    const doorLocked = !(faultActive && fault === 'DOOR_LOCK_DROP');
    const eStopClear = !(faultActive && fault === 'ESTOP_PRESSED');
    const tcHealthy = !(faultActive && fault === 'THERMOCOUPLE_OPEN');
    const powerHealthy = !(faultActive && fault === 'POWER_DIP' && minute < injectAtMinute + 3);
    if (faultActive && fault === 'VACUUM_BAG_LEAK') vacuumBagKpa = -35;
    if (faultActive && fault === 'OVER_TEMPERATURE_RUNAWAY' && state !== 'FAULT_ABORT_COOLDOWN' && state !== 'SAFE_HOLD') {
      chamberTempC += 19;
    }

    // Hard safety & process interlock scan (executes before output actuation every scan)
    if (state !== 'FAULT_ABORT_COOLDOWN' && state !== 'SAFE_HOLD' && state !== 'COMPLETE') {
      let tripCode = null;
      if (!eStopClear) tripCode = 'ESTOP_CIRCUIT_OPEN';
      else if (!doorLocked) tripCode = 'AUTOCLAVE_DOOR_INTERLOCK_LOST';
      else if (!tcHealthy) tripCode = 'THERMOCOUPLE_SENSOR_FAULT';
      else if (!powerHealthy) tripCode = 'MAIN_BUS_UNDERVOLTAGE';
      else if (vacuumBagKpa > -70) tripCode = 'VACUUM_INTEGRITY_LOSS';
      else if (chamberTempC > targetHoldTempC + 12) tripCode = 'HIGH_LIMIT_OVER_TEMP_TRIP';

      if (tripCode) {
        activeAlarm = tripCode;
        state = 'FAULT_ABORT_COOLDOWN';
        heaterDutyPct = 0;
        ventValveOpen = true;
        events.push(Object.freeze({
          minute,
          state,
          alarm: tripCode,
          detail: `Fail-safe trip: heaters inhibited (0%), controlled depressurization initiated.`,
        }));
      }
    }

    // State-machine progression when healthy
    if (state === 'INTERLOCK_CHECK') {
      state = 'PURGE_VACUUM';
      events.push(Object.freeze({ minute, state, detail: 'Vacuum bag integrity verified (-92 kPa).' }));
    } else if (state === 'PURGE_VACUUM' && minute >= 8) {
      state = 'RAMP_TO_CURE';
      events.push(Object.freeze({ minute, state, detail: `Ramping at <= 2.5 °C/min toward ${targetHoldTempC} °C.` }));
    } else if (state === 'RAMP_TO_CURE' && chamberTempC >= targetHoldTempC - 0.8) {
      state = 'CURE_DWELL';
      events.push(Object.freeze({ minute, state, detail: `Entered cure dwell (${holdMinutes} min target).` }));
    } else if (state === 'CURE_DWELL') {
      holdElapsed += 1;
      if (holdElapsed >= holdMinutes) {
        state = 'CONTROLLED_COOLDOWN';
        events.push(Object.freeze({ minute, state, detail: 'Cure dwell complete; starting controlled cooldown.' }));
      }
    } else if (state === 'CONTROLLED_COOLDOWN' && chamberTempC <= 45) {
      state = 'VENT_AND_COMPLETE';
      ventValveOpen = true;
    } else if (state === 'VENT_AND_COMPLETE' && pressureBar <= 1.05) {
      state = 'COMPLETE';
      heaterDutyPct = 0;
      events.push(Object.freeze({ minute, state, detail: 'Chamber at atmospheric pressure (1.0 bar); door unlock permitted.' }));
      break;
    } else if (state === 'FAULT_ABORT_COOLDOWN') {
      heaterDutyPct = 0;
      ventValveOpen = true;
      if (chamberTempC <= 48 && pressureBar <= 1.05) {
        state = 'SAFE_HOLD';
        events.push(Object.freeze({ minute, state, detail: 'Fail-safe cooldown & depressurization complete; latched in SAFE_HOLD.' }));
        break;
      }
    }

    // Output calculation & plant response
    if (state === 'RAMP_TO_CURE' || state === 'CURE_DWELL') {
      const sp = state === 'RAMP_TO_CURE' ? Math.min(targetHoldTempC, chamberTempC + 2.4) : targetHoldTempC;
      const err = sp - chamberTempC;
      integralErr = Math.max(-20, Math.min(20, integralErr + err * 0.15));
      heaterDutyPct = Math.max(0, Math.min(100, err * 9.5 + integralErr + 18));
      pressureBar = Math.min(targetPressureBar, pressureBar + 0.35);
      chamberTempC += (heaterDutyPct / 100) * 2.8 - (chamberTempC - 24) * 0.004;
    } else {
      heaterDutyPct = 0;
      chamberTempC = Math.max(24, chamberTempC - Math.min(2.8, (chamberTempC - 24) * 0.06 + 0.8));
      if (ventValveOpen) pressureBar = Math.max(1.0, pressureBar - 0.6);
    }

    if (minute % 5 === 0 || minute === injectAtMinute) {
      samples.push(recordSample(minute));
    }
  }

  if(samples.at(-1).minute!==terminalMinute||samples.at(-1).state!==state)samples.push(recordSample(terminalMinute));

  if (fault !== 'NONE' && activeAlarm === null) return hold('FAULT_NOT_EXERCISED');

  const failSafeVerified = fault === 'NONE'
    ? state === 'COMPLETE' && activeAlarm === null
    : state === 'SAFE_HOLD' && heaterDutyPct === 0 && activeAlarm !== null;
  const faultTripVerified = fault !== 'NONE' && activeAlarm !== null && heaterDutyPct === 0;

  return Object.freeze({
    kind: 'SOFT_PLC_COMMISSIONING_V1',
    status: 'SCENARIO',
    ...AUTHORITY,
    injectedFault: fault,
    finalState: state,
    activeAlarm,
    heaterCutOffConfirmed: heaterDutyPct === 0,
    doorUnlockPermitted: state === 'COMPLETE' && pressureBar <= 1.05 && chamberTempC <= 50,
    failSafeVerified,
    faultTripVerified,
    safeCooldownComplete: state === 'SAFE_HOLD',
    finalTempC: Number(chamberTempC.toFixed(1)),
    finalPressureBar: Number(pressureBar.toFixed(2)),
    events: Object.freeze(events),
    samples: Object.freeze(samples),
    provenance: 'VIRTUAL_IEC61131_SCAN_EMULATOR',
    caveat: 'Offline software-in-the-loop logic test only; physical safety relays (ISO 13849-1) and E-stop circuits must be hardware-verified independently.',
  });
}
