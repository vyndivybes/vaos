# VAOS UI consolidation audit — 2026-11-30

Baseline commit: 23d383b41ed033dae068648ce60c26a37e0c8ffc. Static source review of the 24 top-level apps/web HTML templates; live authenticated browser and dynamic component inventory not yet verified.

| Group | Templates reviewed | Disposition |
|---|---|---|
| Entry | index, login | Identical-size matching login templates; verify worker and asset routing before deletion |
| Core | workspace, founder-console | One command hub; consolidate repeated voice pilots and decision UI after parity tests |
| Workforce | mission-status, agent-supervision, agent-exchange, workforce-analytics, workforce-exercise | Agent hub with specialist tabs; preserve roster, evidence, reviews and exercises |
| Intelligence | visual-intelligence, visual-command, spatial-command, market-intelligence | Intelligence hub with distinct analytical and spatial modes; do not delete unique tools |
| Factory | factory-twin, factory-command-v5, engineering-viewer | V5 canonical candidate; migrate legacy-only tools and validate before redirect |
| Knowledge | neural-knowledge | Keep graph and provenance tools |
| JARVIS | skills, jarvis-multimodal | Keep capability controls but move under one JARVIS workspace |
| Governance | jarvis-a03-canary, jarvis-a06-a10, jarvis-l5-sandbox, slack-qualification | Group as diagnostics; retain route permissions, approval gates and evidence |
| Startup | prelaunch-workspace | Keep startup functionality, surface via founder workspace |

First pass: remove exact duplicate Agent supervision entry from shared directory; suppress redundant home quick-navigation on narrow screens (all destinations still available from shared navigation); remove duplicate terminal voice status; make metrics readable on narrow screens. No API or authorization changes. No route files deleted until authenticated feature parity, direct-link checks and browser acceptance are complete.

Remaining: audit runtime-injected UI, migrate duplicate founder/JARVIS presentation, reconcile V4/legacy factory and V5 tools, consolidate intelligence and agent pages, verify bookmarks and deep links, run existing regression suite and responsive visual acceptance at 360/390/768/1366/1920 widths. Do not report production deployment until verified.
