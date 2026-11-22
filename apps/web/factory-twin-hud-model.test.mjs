import test from 'node:test';
import assert from 'node:assert/strict';
import {buildFactoryHud,FACTORY_HUD_ZONE_IDS,animatedFlowPosition} from './factory-twin-hud-model.mjs';
import {simulateMultiStageFactory} from './factory-twin-flow.mjs';
test('simulation HUD derives values from deterministic production results instead of invented live KPIs',()=>{
 const flow=simulateMultiStageFactory();
 const hud=buildFactoryHud(flow,{activeZone:'production'});
 assert.equal(hud.mode,'SIMULATION');assert.equal(hud.liveVerified,false);
 assert.equal(hud.completed,flow.completedPerShift);
 assert.equal(hud.wip,flow.wipAtShiftEnd);
 assert.equal(hud.bottleneck,flow.constraint.description);
 assert.equal(hud.stages.length,6);
 assert.ok(hud.alerts.every(a=>a.mode==='SCENARIO'));
 assert.equal(hud.qualityKpi,null);
 assert.equal(hud.oee,null);
 assert.equal(hud.robotsRunning,null);
});
test('invalid factory data cannot appear healthy or live',()=>{
 const hud=buildFactoryHud({status:'HOLD'},{activeZone:'production'});
 assert.equal(hud.status,'HOLD');assert.equal(hud.completed,null);
 assert.equal(hud.liveVerified,false);assert.equal(hud.alerts[0].severity,'hold');
});
test('zone panels align with actual factory zones, with no invented stock or machine state',()=>{
 assert.equal(FACTORY_HUD_ZONE_IDS.length,6);
 const hud=buildFactoryHud(simulateMultiStageFactory({materialStock:{frames:0,wheelsets:20,drivetrainKits:20,brakeSets:20,packingSets:20}}));
 assert.equal(hud.completed,0);
 assert.ok(hud.alerts.some(a=>a.title.includes('Material')));
 assert.ok(hud.zones.every(z=>z.status==='SIMULATED'&&z.liveTelemetry===false));
});
test('animation position is deterministic and bounded for arbitrary elapsed time',()=>{
 assert.deepEqual(animatedFlowPosition(0),{segment:0,progress:0});
 const p=animatedFlowPosition(13500);
 assert.ok(p.segment>=0&&p.segment<5);
 assert.ok(p.progress>=0&&p.progress<1);
 assert.deepEqual(animatedFlowPosition(-3),{segment:0,progress:0});
});
