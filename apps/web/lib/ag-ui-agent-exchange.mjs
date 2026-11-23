// AG-UI 1.0 SSE encoder for archived founder evidence; not a live agent run.
// This deliberately emits no tool, state mutation, or action authorization events.
const RUN_ID=/^[A-Za-z0-9._:-]{1,128}$/;
const PERIODS=new Set(['daily','weekly','monthly']);
const safeCount=value=>Number.isSafeInteger(value)&&value>=0&&value<=1e9;

export function qualifiedAgentExchange(report){
  return report?.schemaVersion==='VAOS_AGENT_EXCHANGE_V1'
    &&PERIODS.has(report?.period?.kind)
    &&report?.readOnly===true
    &&report?.productionWriteAuthorized===false
    &&Array.isArray(report?.agents)
    &&report?.jarvis?.semanticMemoryUpdated===false
    &&safeCount(report?.summary?.observedAgents)
    &&safeCount(report?.summary?.heldAgents);
}

export function encodeAgUiEvidenceReplay({threadId,runId,report}={}){
  if(!RUN_ID.test(threadId||'')||!RUN_ID.test(runId||''))
    throw Error('AG_UI_ID_INVALID');
  if(!qualifiedAgentExchange(report))throw Error('EXCHANGE_REPORT_UNQUALIFIED');
  const observed=report.summary.observedAgents;
  const holds=report.summary.heldAgents;
  const period=report.period.kind;
  // No raw CRM/HR/finance rows, agent text, secret or executable tool payload.
  const description=`Archived ${period} VAOS/JARVIS evidence (read-only observer replay): ${observed} agent slots OBSERVED, ${holds} agent slots on HOLD. Business KPIs are not independently certified. JARVIS semantic memory is not promoted. This archive is not a live agent conversation and authorizes no business actions.`;
  const messageId=runId+':archived-evidence';
  const events=[
    {type:'RUN_STARTED',threadId,runId,protocolVersion:'1.0'},
    {type:'TEXT_MESSAGE_START',messageId,role:'assistant'},
    {type:'TEXT_MESSAGE_CONTENT',messageId,delta:description},
    {type:'TEXT_MESSAGE_END',messageId},
    {type:'RUN_FINISHED',threadId,runId}
  ];
  return events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join('');
}
