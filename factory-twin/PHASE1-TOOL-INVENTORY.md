# Phase 1 — Discover available local resources (ACTUALLY CHECKED)

**Date:** 2026-12-04 · **Environment:** Windows 11/win32 · **Policy:** zero additional expenditure; no paid APIs/subscriptions; no bypassing provider limits; no printing secrets. **Rule honored: an installed tool is not called operational until checked.** Presence ≠ working. Everything below was actually executed/checked in this session unless marked `presence-only`.

Bounded functional test performed per order ("one bounded functional test for each relevant resource"). Platform: **OpenCode** coding agent; native Node ESM; `node:test`. No model name/provider internals disclosed here (confidential); provider wiring read from config **names only**, secrets never printed.

## Core runtime

| Resource | Check performed | Result |
|---|---|---|
| **OpenCode primary agent** | Running as primary local execution agent on branch `factory-twin/a01-a15`; edited + created files; ran shell; ran real tests | ✅ operational |
| **OpenCode subagent delegation** | `subagent` tool spawned `explore`×3 + `general`; background `<background-result>` returned; non-overlapping read-only work | ✅ operational (bounded test passed) |
| **OpenCode configured providers** | `~/.config/opencode/opencode.jsonc` + `service.json` present; `omniroute` provider configured (`omniroute-free-coding.key`); chrome-devtools MCP enabled; **secrets not printed** | ✅ present; provider internals confidential |
| **OmniRoute** (`omniroute@3.8.54`, global) | `omniroute.mjs --help/--version/status`; "Smart AI Router with Auto Fallback"; reads own `.env`; contexts; `simulate` dry-run; `OpenCode`+`Hermes`+`OpenClaw` detected; **NOT** Codex/Claude/etc. | ✅ CLI operational / ⚠ server not verified running: **`STORAGE_ENCRYPTION_KEY` not set while DB exists** at `~/.omniroute/storage.sqlite`; not restoring key; not bypassing; OpenCode already wired. **No paid provider called.** |
| **Hermes Agent** (`v0.23.6`, stable, git, Python 3.14.9, up to date) | `hermes --version`; `hermes --help`; `hermes model` read-only: current `nvidia/nemotron-3-ultra-550b-a55b:free`, provider **OpenRouter**; 46 shared skills via junctions; safe-mode/yolo; fallback; LM Studio | ✅ CLI operational / ⚠ **task execution NOT independently run** (would hit OpenRouter; can't guarantee zero-cost/rate-limit; key not shown). `:free` model name seen; **not** claiming verified free inference. Verified zero-cost path = **Ollama local**. |
| **Ollama** (`ollama.exe`, API `127.0.0.1:11434`) | API `GET /api/tags`; **real local inference** `POST /api/generate` on `qwen2.5:0.5b` → `VAOS_OK`, `eval_count=4`; CLI `ollama list` once hung but HTTP API works; not starting a second copy | ✅ **operational, zero-cost**. Local models: `qwen2.5:0.5b`, `qwen3.5:0.8b`, `spark-fast:16k`, `spark-qwen:16k`, `omniroute-qwen:64k`. Route routine JSON/CSV/manifest + lightweight processing here; no paid provider. |
| **OpenMausBot** | `~/.openmausbot` populated (bots/engines/providers/events); `OpenMausBot-main` source in `~/Downloads`; `.openmausbot-server-child`; `openmausbot` not on PATH | ⚠ **presence-only; operational NOT verified; not blocking.** |
| **Gemini access** (`@google/gemini-cli@0.71.1`) | `gemini` on PATH; `gemini --version`→0.71.1; `~/.gemini` config; **no `GEMINI_API_KEY`/`GOOGLE_API_KEY` in env**; **not calling inference** (can't guarantee zero cost/rate-limit) | ⚠ **CLI present; free-tier/auth NOT verified; NOT claimed operational for paid-free inference.** |
| **Blender** (`Blender 5.3.0`, `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`; not on PATH) | `blender --version`; **headless `blender --background --python` real test**: built reconstructed 18-part CNC trim centre → `.blend` 117908 B + `.glb` 64784 B + `.png` 366255 B + provenance; GLB **validated by VAOS `validateOfflineGltfAsset`** (gltf2.0, 19 meshes, 20 nodes, selfContainedVerified). PNG signature `89504E47…`, 256 distinct bytes. | ✅ **operational**; local Python scripting works; **cannot visually inspect output (no image input).** |
| **Blender Bridge** (`blender-bridge` v1.1.0 Codex remote plugin; `.codex/plugins/cache/openai-curated-remote/blender-bridge/1.1.0`) | `plugin.json` read; **NOT accessible from OpenCode**; `mcp.json`/`.app.json` not read; remote Blender Bridge connectivity NOT verified | ⚠ **not usable here. Fallback used: local Blender Python directly** (order-sanctioned). No "BlenderBridge" CamelCase name. |
| **CLI-Anything** (`cli-anything-hub` 0.4.1 + `cli-anything-ollama` 1.0.1; `cli-hub`; `~/CLI-Anything`; `cli-anything` skill; OpenCode `cli-anything*` commands) | `pip list`; `cli-hub --help`; `cli-hub list`; `cli-hub info blender`. **Blender harness `cli-anything-blender` `not installed`** (`cli-hub install blender` available, free; not installed to avoid duplicate installs); `cli-anything-ollama` on PATH | ✅ **CLI-Anything core operational**; `cli-anything-ollama` ✅; **`cli-anything-blender` NOT installed** → local Blender Python fallback. |
| **Firecrawl** | no `FIRECRAWL_API_KEY`; `firecrawl` not on PATH; no verified self-hosted server; `firecrawl`+`firecrawl-deep-research` skill only in a `.codex` cache (not OpenCode; not read for secrets) | ❌ **not available.** Use **permitted public manufacturer sources** + plain public fetch where accessible; no paid Firecrawl. |
| **REA** (`rea-agents@6.10.1`, `rea` MCP) | global; `reverse-engineer-anything` skill; `docs/rea-local-engineering.md` | ✅ present (not needed for core twin work this session). |
| **chrome-devtools-mcp** (`@…/chrome-devtools-mcp@1.14.0`; VAOS pins `npx -y …@1.13.0 --isolated --no-usage-statistics --no-performance-crux`) | Chrome running; MCP enabled in VAOS `opencode.json`; no live page driven this session | ✅ present; **screenshot capture produced programmatically where possible; cannot self-inspect images.** |
| **Browser testing** (in-app browser; `agent-browser`; `chrome-devtools-mcp`; Chrome) | Chrome processes running; CDP port 9222 listening | ✅ available; renders/screenshots can be produced for independent acceptance; **not self-verified visually.** |

## CLI-Anything relevant skills present

`cli-anything`, `cli-hub-meta-skill`, `cli-anything-ollama`, `cli-anything-blender` (skill, CLI not installed), `reverse-engineer-anything`. **No duplicate installations or junctions created.**

## SPARK local tools

**Not a `SKILL.md` skill; separate project; NOT modified.** `C:\Users\shyam\spark`, `C:\Users\shyam\spark-2`, `~/.spark-workspace`, `%LOCALAPPDATA%\SPARK`, `%LOCALAPPDATA%\spark-qualification`, `%APPDATA%\spark`. SPARK local tools `AppData\Local\SPARK\tools` = `github-cli`, `google-workspace`; `opencode-tools` node pkg; 5 shared skills. Ollama local models `spark-fast:16k` / `spark-qwen:16k`. **Presence-only; SPARK test suite NOT run here; no SPARK source changed.** VAOS has `test:spark:bridge` + `docs/SPARK_READONLY_DEVICE_BRIDGE.md` + `apps/web/api/spark-bridge.mjs` (read-only bridge; not run/modified).

## Everything Engineering Code

**Not found by that name.** Closest: **`worldflowai/everything-claude-code`** checkout (`~/Downloads/everything-claude-code-main`, `~/Documents/Codex/…/https-github-com-worldflowai-everything-claude`) — skills/agents/rules bundle; **not a runnable engineering tool; not adopted.** VAOS's own engineering is realized via `apps/web/factory-*`, `platform`, `digital-thread`, `governance`, `docs`. The **46 discovered engineering skills** were inventoried; only relevant ones used (CLI-Anything, reverse-engineer-anything, Cloudflare security, VAOS design intelligence, etc.). No duplicate skill installs/junctions.

## Existing engineering skills (46 unique; activate only relevant)

`~/.agents/skills` (36) + `vaos/.agents/skills` (10); junctions in `~/.claude`, `~/.hermes`, `~/skills`. Relevant here: `cli-anything`, `cli-hub-meta-skill`, `reverse-engineer-anything`, `cloudflare-security-audit`, `stitch-design-workflow`, `vaos-design-intelligence`, `shared-design-intelligence`, `modern-web-guidance-governed`, `open-code-review-delegate`, `plannotator-review`, `break-ui`, `accessibility`-style (`mobile-native`, `review-animations`, …). VAOS `skills/production-skills.json` 16-entry production registry (read-only ops + engineering/QA/risk/release; `productionAccepted`/authority preserved).

## Git / Node / Python / browser testing

- **Git 2.56.1.windows.1**; `gh` (GitHub CLI) logged in `vyndivybes`, scopes `gist read:org repo workflow`; **token not printed.** Network to github.com 200.
- **Node v26.13.1** (README wants 22; `apps/companion` wants ≥24); **npm 11.20.0**; no pnpm/yarn/bun/deno; `@opencode/cli`; `cf@1.0.0-rc.6`; **wrangler 4.165.0 (repo devDep)**; no separate `wrangler` shim. **Node `node:test`.**
- **Python 3.12.10** (`python`,`py`,`pip`); system **no PIL**; Blender ships own Python; `cli-anything` on pip; `python-docx` for companion tested separately; not modifying proprietary anything.
- **Browser testing:** `chrome-devtools-mcp`, in-app browser, Chrome; `playwright-wave1.spec.mjs` exists; `@electric-sql/pglite`; `VAOS_CHROME_PATH`. 

## OmniRoute zero-cost note

OmniRoute `simulate` (dry-run routing) + local `omniroute-qwen` Ollama model + `spark-*` local models = genuinely zero-cost routing paths. **No paid provider invoked; no limits bypassed; no key printed; `omniroute auth` NOT run (would print decrypted creds); `STORAGE_ENCRYPTION_KEY` gap reported, not bypassed.**

## Cloudflare free-tier compatibility

VAOS targets **Cloudflare Worker + free tier** (`apps/web/cloudflare-worker.mjs`, `wrangler.jsonc`, `.github/workflows/jarvis-controlled-release.yml`, `docs/STAGE8-PRODUCTION-READINESS.md`, `cloudflare-security-audit` skill). `wrangler` available via repo devDep/`cf`. **No new runtime/framework added** (my addition is pure JS, no I/O, no Node builtins in app code, no paid bindings). **No deploy.** L0–L5 server-side authority + auth + tenant isolation are existing VAOS controls; **not weakened.** Full Cloudflare free-tier qualification NOT re-run this session (A15 HOLD).

## Honest bottom line

Real + verified this session: OpenCode (+subagents), **Ollama local inference**, Blender 5.3 headless + Python + real GLB/PNG output + VAOS GLB validation, CLI-Anything `cli-hub`, OmniRoute CLI, `cli-anything-ollama`, git/`gh`, Node test runner, `test:factory-twin`/`test:web`/`test:platform`/`lint`. Not verified / not available: OmniRoute server (key gap), Hermes inference, Gemini free inference, OpenMausBot, Firecrawl, Blender Bridge (Codex-only), `cli-anything-blender`, SPARK suite, "Everything Engineering Code", image viewing. **No tool failure blocks independent workstreams.**
