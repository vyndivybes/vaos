// Bounded non-secret configuration bundle for Cloudflare Workers.
// Legacy bindings take precedence during the staged migration.
const NAMES = new Set([
  'VAOS_FOUNDER_REASONING_CONTROL',
  'VAOS_FEDERATED_KNOWLEDGE_CONTROL',
  'VAOS_LANGGRAPH_CONTROL',
  'VAOS_PRODUCTION_OBSERVER_CONTROL',
  'VAOS_SLACK_AGENT_CONTROL',
  'VAOS_MULTIMODAL_CONTROL',
  'VAOS_ONTOLOGY_SOURCE_CONTROL',
  'VAOS_ONTOLOGY_INGEST_CONTROL',
  'VAOS_ONTOLOGY_AUTO_REFRESH_CONTROL',
  'VAOS_NVIDIA_ONTOLOGY_CONTROL',
  'VAOS_AURA_VOICE_CONTROL',
  'VAOS_NEURAL_KNOWLEDGE_CONTROL',
  'VAOS_HISTORICAL_INDEX_CONTROL',
  'VAOS_FIRECRAWL_RESEARCH_CONTROL',
  'VAOS_DIFY_NEURAL_READ_CONTROL',
  'VAOS_MARKET_MONITOR_CONTROL',
  'VAOS_AUTONOMOUS_INVESTIGATION_CONTROL',
  'VAOS_L5_SIMULATION_CONTROL',
  'VAOS_OPERATIONAL_WATCH_CONTROL',
  'VAOS_STARTUP_DRAFT_SYNC_CONTROL',
  'VAOS_WINDMILL_HEALTH_CONTROL',
  'VAOS_A01_ARCHIVE_CONTROL',
  'VAOS_A01_MISSION_CONTROL',
  'VAOS_DAILY_WORKFORCE_CONTROL',
  'VAOS_A03_READ_CANARY_CONTROL',
  'VAOS_A03_ARCHIVE_CONTROL',
  'VAOS_DESIGN_INTELLIGENCE',
  'ACTIVEPIECES_SYNTHETIC_QUALIFY',
  'STIRLING_SYNTHETIC_QUALIFY',
  'VAOS_GOOGLE_CONTROL',
  'VAOS_SPARK_BRIDGE_CONTROL',
  'VAOS_SPARK_DEVICE_ID',
]);

export function featureControl(env, name) {
  if (!NAMES.has(name)) return undefined;
  if (typeof env?.[name] === 'string') return env[name];
  const raw = env?.VAOS_FEATURE_FLAGS;
  if (typeof raw !== 'string' || raw.length > 4096) return undefined;
  try {
    const flags = JSON.parse(raw);
    if (flags === null || typeof flags !== 'object' || Array.isArray(flags)) return undefined;
    const value = Object.hasOwn(flags, name) ? flags[name] : undefined;
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}
