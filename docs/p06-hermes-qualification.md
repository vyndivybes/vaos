# P06 — Hermes CLI orchestration qualification

## Scope and reproduction

The qualification uses **installed Hermes Agent v0.23.6** (local revision `a6d60eda`, upstream `02f83f43`, OpenAI SDK 2.54.0) and Ollama's cached `qwen3.5:0.8b`. It calls the installed `hermes_cli.main` chat entry point, including the CLI's own local gateway; it does not replace the retry or provider-selection logic. The primary is a synthetic loopback HTTP server. A separate route on the same server forwards the fallback to the real Ollama localhost daemon and records the HTTP result without saving request bodies, tool fixture contents, or credentials. No paid inference, model downloads, deployment, or live config promotion.

From the repo, with the installed Hermes Python on `PATH`, an idle Ollama at `127.0.0.1:11434`, the exact model already cached, and the live Hermes root available for read-only integrity checks:

```bash
python -m hermes_cli.main --version
python scripts/qualification/hermes-p06.py --live-home "$LOCALAPPDATA/hermes" --output docs/p06-hermes-evidence.json
```

Four cases run sequentially, each in a fresh scratch profile without copied credentials or inherited provider variables. The Python socket guard is loaded through `sitecustomize` for CLI and inherited Python processes; it is not an OS-level firewall. The gateway may use ephemeral loopback ports. The fixture permits no external provider configuration, enables only the file toolset for the tool case, and installs no packages. The harness verifies live config, environment, and credential fingerprints without logging them, stops only the identified temporary gateway, and unloads the test model. Its synthetic primary advertises 64,000 tokens to satisfy Hermes admission; this does **not** qualify a 64K Ollama workload.

Official reference: Hermes Agent documentation, **Fallback Providers** (`https://hermes-agent.nousresearch.com/docs/user-guide/features/fallback-providers`), and the installed `agent.api_max_retries` / `agent.auto_recovery_cycles` configuration definitions. The configured retry value counts the outer Hermes attempts, whereas the loopback request count includes SDK-level behavior. Automatic recovery cycles are disabled in all four cases. The test ceilings are six primary HTTP requests for outer limit 2 and three for limit 1. These are acceptance thresholds for these fixtures, not a universal product guarantee: Hermes can add a non-streaming diagnostic request after a streaming failure, independently of outer attempts.

## Acceptance

- **Control:** 429 without fallback terminates without an answer or local completion, within the configured HTTP request bound.
- **429 and 503 failover:** synthetic errors precede a successful real Ollama completion and the CLI returns the requested marker, within the respective request bounds.
- **Tool:** the model calls `read_file`, the next model request contains the actual random file canary in a tool result, and the final CLI answer contains the canary. The prompt supplies only the filename, not the contents.
- **Isolation:** live configuration fingerprints match; the temporary gateway is stopped and Ollama is idle again.

## Result: PASS (isolated CLI only)

| Case | Outer limit | Primary completion requests | Ollama completion requests | CLI result | Elapsed |
|---|---:|---|---|---|---:|
| 429, no fallback | 2 | 2 × 429 | 0 | Exit 1, rate-limit report, no marker | 34.15 s |
| 429, fallback | 2 | 1 × 429 | 1 × 200 | Exit 0, `P06_READY` | 53.12 s |
| 503, fallback | 1 | 2 × 503 | 1 × 200 | Exit 0, `P06_READY` | 55.31 s |
| 429, fallback + tool | 1 | 1 × 429 | 2 × 200 | Exit 0, random canary returned | 83.93 s |

Source: [machine evidence](p06-hermes-evidence.json), cases 0–3. Hermes logged a non-streaming diagnostic request for 503, explaining the second primary HTTP request despite an outer limit of one. Each fallback also made a metadata request to `/local/api/show`; the fixture returned 404 and did not count it as inference. The local daemon showed a 4,096-token runtime window during qualification. Both the tool result forwarded to Ollama and the final CLI output contained the canary. The isolated version banner could not resolve its package version under the scrubbed home; the installed interpreter's independent `--version` probe produced the identity above.

The final run verified matching live `config.yaml`, `.env`, and `auth.json` contents, stopped its temporary gateway, and restored Ollama to idle. During fixture development, a dry run used an invalid toolset and left a detached **scratch** gateway to the installed build's automatic idle-exit lifecycle; the final harness includes explicit, PID-checked cleanup. The 4,096-token synthetic-primary attempt was rejected before inference by the installed CLI's 64,000-token minimum; only the failing synthetic primary advertises the higher window in the successful run.

No desktop, messaging, real quota exhaustion, transport-level outage, credential rotation, long-context performance, or production workflow qualification is implied. A 503 represents HTTP service unavailability, not a disconnected network.
