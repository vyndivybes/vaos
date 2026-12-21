# API and error contract

**BLOCKED** — Worker registrations inspected, live endpoints not exercised. Pinned baseline: `vyndivybes/vaos@6546fe25da8c59f06f3ea26db3775d527c4458f2`. Repository tree discovery is complete (2,327 blobs; 644 conventional test files; 97 migration paths; 75 workflow paths); body inspection is selective, not an exhaustive review. Routes below are Worker registrations, not proof of operation or permission. The private V9 candidate is outside this commit. No production credentials, private candidate assets or live records belong here.

## Source
`apps/web/cloudflare-worker.mjs`, `apps/web/api/`, `apps/web/api-auth-coverage.test.mjs`, `apps/web/cloudflare-worker.test.mjs`.

## Complete observed explicit route map
| Path | Handler symbol |
|---|---|
| `/api/login` | `login` |
| `/api/email-signup/config` | `emailSignupConfig` |
| `/api/session` | `session` |
| `/api/factory-digital-thread` | `factoryDigitalThread` |
| `/api/factory-vyndi-snapshot` | `factoryVyndiSnapshot` |
| `/api/factory-telemetry-ingest` | `factoryTelemetryIngest` |
| `/api/factory-dpp-sign` | `factoryDppSign` |
| `/api/auth-cutover-readiness` | `authCutoverReadiness` |
| `/api/logout` | `logout` |
| `/api/control-plane` | `controlPlane` |
| `/api/intents` | `intents` |
| `/api/quality-register` | `qualityRegister` |
| `/api/approvals` | `approvals` |
| `/api/executions` | `executions` |
| `/api/commissioning` | `commissioning` |
| `/api/activepieces-mcp` | `activepiecesMcp` |
| `/api/dify-live-qualification` | `difyLiveQualification` |
| `/api/dify-live-reconciliation` | `difyLiveReconciliation` |
| `/api/dify-exact-verification` | `difyExactVerification` |
| `/api/stirling-qualification/status` | `stirlingQualification` |
| `/api/activepieces-mcp/start` | `activepiecesMcp` |
| `/api/activepieces-mcp/enroll/start` | `activepiecesMcp` |
| `/api/activepieces-mcp/verify` | `activepiecesMcp` |
| `/api/activepieces-mcp/callback` | `activepiecesMcp` |
| `/api/activepieces-mcp/status` | `activepiecesMcp` |
| `/api/activepieces-mcp/synthetic-evidence` | `activepiecesMcp` |
| `/api/activepieces-mcp/synthetic-diagnostic` | `activepiecesMcp` |
| `/api/activepieces-mcp/synthetic-reconciliation` | `activepiecesMcp` |
| `/api/activepieces-mcp/synthetic-preflight` | `activepiecesMcp` |
| `/api/activepieces-mcp/synthetic-repair` | `activepiecesMcp` |
| `/api/activepieces-mcp/code-recovery` | `activepiecesMcp` |
| `/api/activepieces-mcp/discovery-health` | `activepiecesMcp` |
| `/api/missions` | `missions` |
| `/api/prelaunch-workforce` | `prelaunchWorkforce` |
| `/api/prelaunch-recovery` | `prelaunchRecovery` |
| `/api/workforce-exercise` | `workforceExercise` |
| `/api/project-schedule` | `projectSchedule` |
| `/api/windmill-runtime-status` | `windmillRuntimeStatus` |
| `/api/windmill-scoped-run` | `windmillScopedRun` |
| `/api/windmill-live-do-qualification` | `windmillLiveDoQualification` |
| `/api/slack-qualification` | `slackQualification` |
| `/api/slack-agent-status` | `slackAgentStatus` |
| `/api/zapier-webhook` | `zapierWebhook` |
| `/api/google-workspace/status` | `googleWorkspace` |
| `/api/google-workspace/start` | `googleWorkspace` |
| `/api/google-workspace/callback` | `googleWorkspace` |
| `/api/google-workspace/brief` | `googleWorkspace` |
| `/api/google-workspace/events` | `googleWorkspace` |
| `/api/google-workspace/mail` | `googleWorkspace` |
| `/api/google-workspace/drive` | `googleWorkspace` |
| `/api/google-workspace/reminders` | `googleWorkspace` |
| `/api/langgraph` | `langgraph` |
| `/api/workforce-analytics` | `workforceAnalytics` |
| `/api/vyndi-department-report` | `vyndiDepartmentReport` |
| `/api/finance-scorecard` | `financeScorecard` |
| `/api/enterprise-bi` | `enterpriseBi` |
| `/api/dashboards` | `dashboards` |
| `/api/founder-inbox` | `founderInbox` |
| `/api/founder-agent-report` | `founderAgentReport` |
| `/api/founder-chat` | `founderChat` |
| `/api/design-guidance` | `designGuidance` |
| `/api/jarvis-multimodal` | `jarvisMultimodal` |
| `/api/jarvis-project-memory` | `jarvisProjectMemory` |
| `/api/founder-conversation` | `founderConversation` |
| `/api/voice-capabilities` | `voiceCapabilities` |
| `/api/voice-speech` | `voiceSpeech` |
| `/api/voice-discover` | `voiceDiscover` |
| `/api/voice-commercial` | `voiceCommercial` |
| `/api/voice-insight` | `voiceInsight` |
| `/api/spark-bridge` | `sparkBridge` |
| `/api/business-advisor` | `businessAdvisor` |
| `/api/jarvis-data-agent` | `jarvisDataAgent` |
| `/api/jarvis-autonomy-investigate` | `jarvisAutonomyInvestigate` |
| `/api/jarvis-l5-sandbox` | `jarvisL5Sandbox` |
| `/api/jarvis-operational-watch` | `jarvisOperationalWatch` |
| `/api/jarvis-converse` | `jarvisConverse` |
| `/api/market-case-studies` | `marketCaseStudies` |
| `/api/market-public-intelligence` | `marketPublicIntelligence` |
| `/api/market-case-bridge` | `marketCaseBridge` |
| `/api/adaptive-intelligence` | `adaptiveIntelligence` |
| `/api/jarvis-authority-graph` | `jarvisAuthorityGraph` |
| `/api/jarvis-source-audit` | `jarvisSourceAudit` |
| `/api/jarvis-g3-readiness` | `jarvisG3Readiness` |
| `/api/jarvis-coordination` | `jarvisCoordination` |
| `/api/jarvis-learning-review` | `jarvisLearningReview` |
| `/api/academy-evidence` | `academyEvidence` |
| `/api/durable-memory` | `durableMemory` |
| `/api/intelligence-academy` | `intelligenceAcademy` |
| `/api/agent-exchange` | `agentExchange` |
| `/api/ag-ui/agent-exchange` | `agUiExchange` |
| `/api/engineering-knowledge` | `engineeringKnowledge` |
| `/api/group-portfolio` | `groupPortfolio` |
| `/api/voice-evidence-ai` | `voiceEvidenceAi` |
| `/api/federated-knowledge` | `federatedKnowledge` |
| `/api/neural-knowledge` | `neuralKnowledge` |
| `/api/universe-repositories` | `universeRepositories` |
| `/api/historical-knowledge-index` | `historicalKnowledgeIndex` |
| `/api/historical-knowledge-search` | `historicalKnowledgeSearch` |
| `/api/ontology/source-status` | `ontologySourceStatus` |
| `/api/ontology/ingest-canary` | `ontologyIngestCanary` |
| `/api/ontology/health` | `ontologyHealth` |
| `/api/jarvis-a01` | `jarvisA01` |
| `/api/founder-md-identity` | `founderMdIdentity` |
| `/api/founder-sso-start` | `founderSsoStart` |
| `/api/founder-sso-callback` | `founderSsoCallback` |
| `/api/founder-sso-provider-health` | `founderSsoProviderHealth` |
| `/api/jarvis-a03-read-canary` | `jarvisA03ReadCanary` |
| `/api/jarvis-a03-evidence` | `jarvisA03Evidence` |
| `/api/jarvis-a06-a10-drill` | `jarvisA06A10Drill` |
| `/api/jarvis-a01-evidence` | `jarvisA01Evidence` |
| `/api/nvidia/ontology/readiness` | `nvidiaOntologyReadiness` |
| `/api/voice-ai-focus` | `voiceAiFocus` |
| `/api/skill-registry` | `skillRegistry` |
| `/api/enterprise-ontology` | `enterpriseOntology` |
| `/api/decision-queue` | `decisionQueue` |
| `/api/tenants` | `tenantsApi` |
| `/api/v8/document-versions` | `v8DocumentVersions` |
| `/api/slack/events` | `signed event path` |

## Database and roles
Trace individual handlers; service bindings, durable control RPC or local fixture may apply. Never assume a GET is safe solely by method. Founder/session, signed webhook, maker/checker and feature gates vary by handler.

## Workflows and expected behavior
Find handler and allowed methods; use isolated fixture to verify schema, response and authority. Positive: valid scoped input; negative: absent/invalid sessions, unsupported method, malformed schema, wrong signature, unknown path; edge: duplicate, stale and unavailable provider. Test 401/403/404/405/503 only where contract specifies; no blanket status assumptions. No real mutation.

## Commands
```sh
node --test apps/web/api-auth-coverage.test.mjs apps/web/cloudflare-worker.test.mjs
```
Review test imports, fixtures and network restrictions before running. Evidence: per route method/auth matrix, sanitized status, schema, no side effect and exact SHA. Live acceptance remains BLOCKED.
