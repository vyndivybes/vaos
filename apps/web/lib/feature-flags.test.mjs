import { CRONS, planScheduledRoutes } from './scheduled-routing.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {featureControl} from './feature-flags.mjs';
import {readFile} from 'node:fs/promises';

const flags = {
 VAOS_FEDERATED_KNOWLEDGE_CONTROL:'founder-readonly-v1',
 VAOS_LANGGRAPH_CONTROL:'read-only-v1',
 VAOS_PRODUCTION_OBSERVER_CONTROL:'read-only-v1',
 VAOS_SLACK_AGENT_CONTROL:'founder-readonly-v1',
 VAOS_MULTIMODAL_CONTROL:'founder-preview-only-v1'
};

test('five controls retain exact expected values from consolidated configuration',()=>{
 const env={VAOS_FEATURE_FLAGS:JSON.stringify(flags)};
 for(const [name,value] of Object.entries(flags))assert.equal(featureControl(env,name),value);
});

test('legacy controls take precedence during staggered migration',()=>{
 const env={VAOS_FEATURE_FLAGS:JSON.stringify(flags),VAOS_LANGGRAPH_CONTROL:'disabled'};
 assert.equal(featureControl(env,'VAOS_LANGGRAPH_CONTROL'),'disabled');
 assert.equal(featureControl(env,'VAOS_SLACK_AGENT_CONTROL'),'founder-readonly-v1');
});

test('invalid or missing consolidated configuration fails closed',()=>{
 for(const raw of [undefined,'','{bad}','null','[]','true','123',JSON.stringify({VAOS_SLACK_AGENT_CONTROL:true})])
  assert.equal(featureControl({VAOS_FEATURE_FLAGS:raw},'VAOS_SLACK_AGENT_CONTROL'),undefined);
});

test('unapproved names cannot be resolved from the bundle',()=>{
 const env={VAOS_FEATURE_FLAGS:JSON.stringify({...flags,GOOGLE_OAUTH_CLIENT_SECRET:'not-a-secret'})};
 assert.equal(featureControl(env,'GOOGLE_OAUTH_CLIENT_SECRET'),undefined);
});

test('Workers AI voice control uses the existing bundle without adding a plain-text variable slot',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(Object.hasOwn(config.vars,'VAOS_AURA_VOICE_CONTROL'),false);
 assert.equal(Object.hasOwn(config.vars,'VAOS_GEMINI_FREE_TTS_API_KEY'),false);
 assert.equal(featureControl(config.vars,'VAOS_AURA_VOICE_CONTROL'),'founder-workers-free-v1');
 // Incident containment (#545): keep all other production controls unchanged.
 for(const [name,value] of Object.entries(flags)) {
  if(name==='VAOS_PRODUCTION_OBSERVER_CONTROL')continue;
  assert.equal(featureControl(config.vars,name),value);
 }
});

test('production observer stays in readiness-only shadow mode until upstream signed reads are qualified',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(Object.hasOwn(config.vars,'VAOS_PRODUCTION_OBSERVER_CONTROL'),false);
 assert.equal(featureControl(config.vars,'VAOS_PRODUCTION_OBSERVER_CONTROL'),'shadow-v1');
});

test('Neural founder read flag fits the existing feature bundle without consuming a new Worker variable',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(Object.hasOwn(config.vars,'VAOS_NEURAL_KNOWLEDGE_CONTROL'),false);
 assert.equal(featureControl(config.vars,'VAOS_NEURAL_KNOWLEDGE_CONTROL'),'founder-readonly-v1');
 assert.equal(featureControl({VAOS_FEATURE_FLAGS:'{}'},'VAOS_NEURAL_KNOWLEDGE_CONTROL'),undefined);
});

test('Daily market monitor uses the consolidated feature flag with no new text binding',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(Object.hasOwn(config.vars,'VAOS_MARKET_MONITOR_CONTROL'),false);
 assert.equal(featureControl(config.vars,'VAOS_MARKET_MONITOR_CONTROL'),'founder-daily-readonly-v1');
 assert.equal(featureControl({VAOS_FEATURE_FLAGS:'{}'},'VAOS_MARKET_MONITOR_CONTROL'),undefined);
});

test('A01 read-only cron and founder-controlled investigation/archive gates are scoped in production config',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(featureControl(config.vars,'VAOS_A01_MISSION_CONTROL'),'signed-readonly-v1');
 assert.equal(featureControl({VAOS_FEATURE_FLAGS:'{}'},'VAOS_A01_MISSION_CONTROL'),undefined);
 assert.deepEqual(config.triggers.crons,[CRONS.a01,CRONS.health]);
 for(const minute of [7,22,37,52])assert.deepEqual(planScheduledRoutes({cron:CRONS.a01,scheduledTime:Date.UTC(2026,11,10,0,minute)}),[CRONS.a01]);
 assert.equal(featureControl(config.vars,'VAOS_AUTONOMOUS_INVESTIGATION_CONTROL'),'founder-manual-readonly-v1');
 assert.equal(featureControl(config.vars,'VAOS_A01_ARCHIVE_CONTROL'),'founder-manual-archive-v1');
 assert.equal(featureControl(config.vars,'VAOS_A03_ARCHIVE_CONTROL'),'founder-manual-archive-v1');
 assert.equal(Object.hasOwn(config.vars,'VAOS_AUTONOMOUS_INVESTIGATION_CONTROL'),false);
 assert.equal(Object.hasOwn(config.vars,'VAOS_A01_ARCHIVE_CONTROL'),false);
 assert.equal(Object.hasOwn(config.vars,'VAOS_A03_ARCHIVE_CONTROL'),false);
 assert.ok(config.vars.VAOS_FEATURE_FLAGS.length<4096);
 assert.equal(featureControl(config.vars,'VAOS_L5_SIMULATION_CONTROL'),'founder-l5-simulation-v1');
 assert.equal(featureControl(config.vars,'VAOS_OPERATIONAL_WATCH_CONTROL'),'hourly-evidence-v1');
 assert.equal(Object.hasOwn(config.vars,'VAOS_L5_SIMULATION_CONTROL'),false);
 assert.equal(Object.hasOwn(config.vars,'VAOS_DESIGN_INTELLIGENCE'),false);
 assert.equal(featureControl(config.vars,'VAOS_DESIGN_INTELLIGENCE'),'advice-v1');
 assert.equal(Object.hasOwn(config.vars,'ACTIVEPIECES_SYNTHETIC_QUALIFY'),false);
 assert.equal(featureControl(config.vars,'ACTIVEPIECES_SYNTHETIC_QUALIFY'),'approved-20261009');
 assert.equal(Object.hasOwn(config.vars,'STIRLING_SYNTHETIC_QUALIFY'),false);
 assert.equal(featureControl(config.vars,'STIRLING_SYNTHETIC_QUALIFY'),'approved-20261010');
 assert.equal(Object.hasOwn(config.vars,'VAOS_GOOGLE_CONTROL'),false);
 assert.equal(featureControl(config.vars,'VAOS_GOOGLE_CONTROL'),'founder-oauth-readonly-v1');
});

test('daily workforce reuses the idle A01 tick with no new cron or variable binding',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(featureControl(config.vars,'VAOS_DAILY_WORKFORCE_CONTROL'),'daily-readonly-v1');
 assert.equal(Object.hasOwn(config.vars,'VAOS_DAILY_WORKFORCE_CONTROL'),false);
 assert.equal(featureControl({},'VAOS_DAILY_WORKFORCE_CONTROL'),undefined);
 assert.equal(config.triggers.crons.length,2);
 assert.deepEqual(planScheduledRoutes({cron:CRONS.a01,scheduledTime:Date.UTC(2026,11,10,0,7)}),[CRONS.a01]);
});


test('manual encrypted historical index admits only its explicit approved control',async()=>{
 const config=JSON.parse(await readFile(new URL('../../../wrangler.jsonc',import.meta.url),'utf8'));
 assert.equal(featureControl(config.vars,'VAOS_HISTORICAL_INDEX_CONTROL'),'founder-manual-encrypted-v1');
 assert.equal(featureControl({},'VAOS_HISTORICAL_INDEX_CONTROL'),undefined);
 assert.equal(featureControl({VAOS_HISTORICAL_INDEX_CONTROL:'off',VAOS_FEATURE_FLAGS:config.vars.VAOS_FEATURE_FLAGS},'VAOS_HISTORICAL_INDEX_CONTROL'),'off');
});
