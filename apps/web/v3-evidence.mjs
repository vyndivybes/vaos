// Read-only V3 projections. Validate the server envelope; never infer revenue,
// autonomous execution or learning from an HTTP success.
const count = value => Number.isSafeInteger(value) && value >= 0;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function registryRows(rows, field, ids) {
  if (!Array.isArray(rows) || !Array.isArray(ids) || new Set(ids).size !== ids.length || rows.length !== ids.length) return null;
  const byId = new Map();
  for (const row of rows) {
    if (!object(row) || !ids.includes(row[field]) || byId.has(row[field]) ||
      typeof row.status !== 'string' || !row.status.trim()) return null;
    byId.set(row[field], row);
  }
  return ids.map(id => byId.get(id));
}
export function summarizeV3EnterpriseBi(envelope, period, ids) {
  const p = envelope?.data;
  if (p?.schemaVersion !== 'VYNDI_ENTERPRISE_BI_V1' || p.readOnly !== true ||
    p.scope !== 'all' || !period || p.period?.from !== period.from || p.period?.to !== period.to) return null;
  const rows = registryRows(p.departments, 'employeeId', ids);
  if (!rows) return null;
  const observed = rows.filter(x => x.status === 'OBSERVED').length;
  const report = p.businessPlanComparison;
  const planActual = report?.status === 'CLOSED_PERIOD_COMPARISON' && count(report.planUnits) && count(report.actualUnits)
    ? {planUnits:report.planUnits, actualUnits:report.actualUnits} : null;
  return {observed, unavailable:rows.length-observed, period:{...period}, planActual};
}
export function summarizeV3AgentExchange(envelope, ids) {
  const p=envelope?.data;
  if (p?.schemaVersion !== 'VAOS_AGENT_EXCHANGE_V1' || p.readOnly !== true ||
    p.productionWriteAuthorized !== false || !['daily','weekly','monthly','live'].includes(p.period?.kind)) return null;
  const rows=registryRows(p.agents,'id',ids);
  if (!rows || rows.some(x=>!['OBSERVED','HOLD'].includes(x.status))) return null;
  return {kind:p.period.kind, generatedAt:typeof p.generatedAt==='string'&&Number.isFinite(Date.parse(p.generatedAt))?p.generatedAt:null,
    observed:rows.filter(x=>x.status==='OBSERVED').length,
    agents:rows.map(x=>({id:x.id,status:x.status,receipt:typeof x.jarvisReceipt==='string'?x.jarvisReceipt:'UNVERIFIED'}))};
}
export function summarizeV3Academy(envelope) {
  const p=envelope?.data,t=p?.evolutionTelemetry, j=t?.profiles?.jarvis;
  if(p?.schemaVersion!=='vaos.intelligence-academy.v1'||p.externalWriteAuthorized!==false||
    p.physicalOtAuthorized!==false||t?.schemaVersion!=='vaos.evolution-engine.v1'||
    t.externalWriteAuthorized!==false||t.physicalOtAuthorized!==false||
    ![t.cyclesCompleted,t.samplesGenerated,t.samplesAccepted,t.trainCount,t.holdoutCount,j?.remedialCyclesCompleted].every(count)||
    !Array.isArray(j?.examHistory)||typeof j.competencyLevel!=='string'||typeof j.executionAuthorityLevel!=='string'||
    typeof t.engineStatus!=='string') return null;
  const exams=j.examHistory.length;
  return {cycles:t.cyclesCompleted,generated:t.samplesGenerated,accepted:t.samplesAccepted,
    trainCount:t.trainCount,holdoutCount:t.holdoutCount,exams,remediation:j.remedialCyclesCompleted,
    competency:j.competencyLevel,authority:j.executionAuthorityLevel,status:t.engineStatus,
    lastRunAt:typeof t.lastRunAt==='string'&&Number.isFinite(Date.parse(t.lastRunAt))?t.lastRunAt:null,
    learningStatus:exams===0&&j.remedialCyclesCompleted===0?'NO_LEARNING_EVIDENCE':'EVALUATION_OR_REMEDIATION_RECORDED'};
}
