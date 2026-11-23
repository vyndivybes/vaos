import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeAgUiEvidenceReplay} from './ag-ui-agent-exchange.mjs';

const report={
  schemaVersion:'VAOS_AGENT_EXCHANGE_V1',
  period:{kind:'daily',from:'2026-11-22',to:'2026-11-22'},
  readOnly:true,productionWriteAuthorized:false,
  summary:{observedAgents:5,heldAgents:11,businessKpisCertified:false},
  agents:[],
  jarvis:{semanticMemoryUpdated:false}
};
const decode=stream=>stream.trim().split(/\n\n/).map(line=>JSON.parse(line.slice(6)));

test('valid evidence replays as AG-UI event stream without execution tools',()=>{
  const events=decode(encodeAgUiEvidenceReplay({threadId:'thread-1',runId:'run-1',report}));
  assert.deepEqual(events.map(e=>e.type),[
    'RUN_STARTED','TEXT_MESSAGE_START','TEXT_MESSAGE_CONTENT','TEXT_MESSAGE_END','RUN_FINISHED']);
  assert.equal(events[0].threadId,'thread-1');
  assert.equal(events[0].runId,'run-1');
  assert.equal(events[1].role,'assistant');
  assert.match(events[2].delta,/11.*HOLD/);
  assert.match(events[2].delta,/read-only/i);
  assert.match(events[2].delta,/not independently certified/i);
  assert.match(events[2].delta,/not promoted/i);
  assert.equal(events[4].runId,'run-1');
  assert.equal(events.some(e=>e.type.startsWith('TOOL_')),false);
});

test('unverified or potentially writable reports are not represented as successful events',()=>{
  assert.throws(()=>encodeAgUiEvidenceReplay({threadId:'t',runId:'r',report:{...report,productionWriteAuthorized:true}}),/EXCHANGE_REPORT_UNQUALIFIED/);
  assert.throws(()=>encodeAgUiEvidenceReplay({threadId:'t',runId:'r',report:{...report,jarvis:{semanticMemoryUpdated:true}}}),/EXCHANGE_REPORT_UNQUALIFIED/);
  assert.throws(()=>encodeAgUiEvidenceReplay({threadId:'t',runId:'r',report:{...report,agents:null}}),/EXCHANGE_REPORT_UNQUALIFIED/);
});

test('rejects control characters and invalid run identities',()=>{
  assert.throws(()=>encodeAgUiEvidenceReplay({threadId:'x\ny',runId:'run',report}),/AG_UI_ID_INVALID/);
  assert.throws(()=>encodeAgUiEvidenceReplay({threadId:'t',runId:'a'.repeat(200),report}),/AG_UI_ID_INVALID/);
});
