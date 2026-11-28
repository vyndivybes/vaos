# VAOS CLI harness qualification plan
Adapted from HKUDS/CLI-Anything's HARNESS.md (blob 4fd881137c280cf33fcbf9342b91629524906136). Reuse Node 22 and existing VAOS services; no package installs, REPL or new platform.

- Subprocess: --help, list --json, exercise --json (16 roles × 2 existing cases, actual VAOS prepare backend, source digests, correct fail-closed controls).
- Unknown command, role, or unsupported flag exits nonzero; no credentials in output.
- Hosted port: manifest identity/hash mismatch, authenticated receipt mismatch, failed fetch and idempotent request identity; same-origin production API only, never automatically replay.
- Existing independent expected-outcome tests and disposable HTTP/persistence tests must pass in CI.
- Operational watch: healthy roster must not falsely report WORKFORCE_RECORD_HOLD; stale and missing evidence remain HOLD.
- Hosted real founder-authenticated acceptance, independent reviewer, actual agent/model runtime and business-write commissioning are separate gates. No synthetic case awards a qualification.
