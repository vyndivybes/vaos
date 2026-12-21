# VAOS feature inventory

Pinned baseline: `vyndivybes/vaos@6546fe25da8c59f06f3ea26db3775d527c4458f2`. Repository tree discovery is complete (2,327 blobs; 644 conventional test files; 97 migration paths; 75 workflow paths); body inspection is selective, not an exhaustive review. Routes below are Worker registrations, not proof of operation or permission. The private V9 candidate is outside this commit. No production credentials, private candidate assets or live records belong here.

## Architecture by top-level path
| Directory/file | Blobs |
|---|---:|
| `.agents` | 22 |
| `.editorconfig` | 1 |
| `.env.example` | 1 |
| `.gitattributes` | 1 |
| `.github` | 86 |
| `.gitignore` | 1 |
| `AGENTS.md` | 1 |
| `CODEOWNERS` | 1 |
| `CONTRIBUTING.md` | 1 |
| `DESIGN.md` | 1 |
| `README.md` | 1 |
| `SECURITY.md` | 1 |
| `VAOS_VISUAL_REDESIGN_PLAN.md` | 1 |
| `agents` | 3 |
| `apps` | 956 |
| `archive` | 3 |
| `compute` | 5 |
| `digital-thread` | 12 |
| `docs` | 156 |
| `factory-twin` | 127 |
| `governance` | 14 |
| `integrations` | 169 |
| `intelligence` | 142 |
| `knowledge` | 3 |
| `mcp` | 1 |
| `neon.ts` | 1 |
| `opencode.json` | 1 |
| `package-lock.json` | 1 |
| `package.json` | 1 |
| `packages` | 81 |
| `platform` | 264 |
| `qualification-evidence` | 45 |
| `scripts` | 115 |
| `skills` | 1 |
| `supabase` | 99 |
| `tests` | 6 |
| `workflows` | 1 |
| `wrangler.jsonc` | 1 |

## Feature areas
- Identity, SSO and sessions: BLOCKED — references/features/authentication.md
- Executive dashboard and enterprise BI: BLOCKED — references/features/dashboard.md
- Roles, tenants and authority: BLOCKED — references/features/users-roles.md
- Workspace navigation: BLOCKED — references/features/navigation.md
- Theme, motion and layout: BLOCKED — references/features/settings.md
- Data integrity and RLS: BLOCKED — references/features/database.md
- Alerts and background schedules: BLOCKED — references/features/notifications.md
- Provider adapters and VYNDI integration: BLOCKED — references/features/integrations.md
- Jarvis reports and agent exchange: BLOCKED — references/features/reporting.md
- Digital employees, missions and academy: NOT VERIFIED — references/features/workforce.md
- Jarvis conversation, investigation and voice: NOT VERIFIED — references/features/jarvis.md
- Startup and market intelligence: NOT VERIFIED — references/features/startup-market.md
- Knowledge and historical retrieval: NOT VERIFIED — references/features/knowledge.md
- Legacy factory, product and engineering: NOT VERIFIED — references/features/specialist-twins.md
- Startup, runtime and deployment: BLOCKED — references/features/deployment.md
- Private V9 workspace: NOT IMPLEMENTED — references/features/v9-candidate.md
- API registrations: 118 observed (includes special Slack route; source registration only). See API reference.

## Navigation registry observed
- `vaea('vaea-cad','CAD & FreeCAD','cad'),`
- `vaea('vaea-components','Component swapping','components'),`
- `vaea('vaea-architecture','Ply architecture','ply-architecture'),`
- `vaea('vaea-layup','Ply book & layup','layup'),`
- `vaea('vaea-clt','Composite calculator / CLT','clt'),`
- `vaea('vaea-analysis','FEA & CFD analysis','analysis'),`
- `vaea('vaea-history','Historical engineering archive','history'),`
- `vaea('vaea-bom','BOM & manufacturing','bom'),`
- `tool('product-engineering','Product Engineering · V8','product','/vaos-v8.html#product-engineering'),`
- `tool('factory-native','Factory Twin · Native 3D','factory','/factory-command-v5.html'),`
- `tool('factory-ops','Operations Control Room (44×28m)','factory','/factory-command-v5.html#command-integrated-ops'),`
- `{...tool('factory-controls','PLC, PCB and CAN simulation','factory','/factory-command-v5.html#command-machine-controls'),slotAnchor:'command-machine-controls'},`
- `{...tool('factory-robotics','Robot workcells','factory','/factory-command-v5.html#command-robotics'),slotAnchor:'command-robotics'},`
- `{...tool('factory-utilities','Utilities and control spine','factory','/factory-command-v5.html#command-utility-spine-panel'),slotAnchor:'command-utility-spine-panel'},`
- `tool('founder-console','Founder decision & evidence console','command','/founder-console.html'),`
- `tool('engineering-viewer','Engineering artifact viewer','product','/engineering-viewer.html'),`
- `tool('engineering-thread','Engineering digital thread','product','/factory-command-v5.html#engineeringThreadFactory'),`
- `tool('missions','Mission status','workforce','/mission-status.html'),`
- `tool('agent-supervision','Agent supervision','workforce','/agent-supervision.html'),`
- `tool('workforce-analytics','Workforce analytics','workforce','/workforce-analytics.html'),`
- `tool('visual-intelligence','Visual intelligence & BI','command','/visual-intelligence.html'),`
- `tool('market-intelligence','Market intelligence','market','/market-intelligence.html'),`
- `tool('neural-knowledge','Neural knowledge','academy','/neural-knowledge.html'),`
- `tool('prelaunch','Prelaunch workspace','enterprise','/prelaunch-workspace.html'),`
- `tool('agent-exchange','Agent exchange','workforce','/agent-exchange.html'),`
- `tool('multimodal','Camera & files','jarvis','/jarvis-multimodal.html'),`
- `tool('skills','Skills & voice','jarvis','/skills.html'),`
- `tool('tenants','Tenant administration','governance','/tenants.html'),`
- `tool('slack-qualification','Slack qualification','systems','/slack-qualification.html'),`
- `tool('source-canary','A03 source canary','systems','/jarvis-a03-canary.html'),`
- `tool('agent-drills','A06–A10 drills','academy','/jarvis-a06-a10.html'),`
- `tool('l5-lab','L5 autonomy laboratory','academy','/jarvis-l5-sandbox.html'),`
- `tool('workforce-exercise','Workforce exercise','workforce','/workforce-exercise.html'),`

## Root scripts and deployment
- `npm run build:email-signup`
- `npm run test`
- `npm run test:visual-theme`
- `npm run test:design-intelligence`
- `npm run test:factory-twin`
- `npm run lint`
- `npm run test:web`
- `npm run test:market`
- `npm run test:workforce-exercise`
- `npm run test:workforce-prelaunch`
- `npm run test:fireflies:read`
- `npm run test:spark:bridge`
- `npm run test:platform`
- `npm run verify:web`
- `npm run test:bi`
- `npm run test:startup`
- `npm run test:insight-providers`
- `npm run test:langgraph`
- `npm run test:department-audit`
- `npm run test:g3-sandbox`
- `npm run test:jarvis-evaluation`
- `npm run test:jarvis-coordination`
- `npm run test:jarvis-learning-review`
- `npm run qualify:workforce-software`
- `npm run test:workforce-role-training`
- `npm run test:workforce-training-postgres`
- `npm run test:workforce-local-login`
- `npm run test:prelaunch`
- `npm run companion`
- `npm run test:hosted-voice`
- `npm run prepare:companion`
- `npm run test:companion`
- `npm run test:neural-knowledge`
- `npm run test:five-phase`
- `npm run test:vaos-next`
- `npm run test:synthetic-workforce`
- `npm run test:jarvis-advanced-synthetic`
- `npm run test:intelligence-academy`
- `npm run test:academy`
- `npm run academy:benchmark`
- `npm run test:order11:e2e`
- `npm run test:order11`
- `npm run test:order11:p6`
- `npm run test:v3-commissioning`
- `npm run test:composite-laminate`
- `npm run test:all`
No start/dev script in root or web package. Worker entry and remote service binding in wrangler; scheduled routing in worker.mjs and scheduled-routing.mjs. CI Node 22. No claim every script safe: inspect before invoking.

## Coverage gap
Complete path tree, selective source bodies. Recursively review unresolved component internals, all API method guards, table/role mapping, migration semantics, dependency versions and workflow definitions in full local checkout. No unknown feature is classified as implemented merely by filename.
