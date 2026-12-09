# VAOS engineering integration sockets — V1

The existing V3 dashboard provides an Engineering Progress view. It is a versioned development snapshot, not live repository or shop-floor telemetry. Existing routes remain the working tools. A pending submission must not replace a qualified baseline.

## Antigravity handoff

Use the exact socket ID, kind and required filenames displayed in the V3 Engineering Progress card. The canonical contract is apps/web/v3-engineering-sockets.mjs. Do not change this contract merely to accommodate missing evidence. Start with a reviewed artifact revision (for example R56). Keep the original CAD masters and handoff bundle immutable.

For each socket, prepare a directory engineering-artifacts/<socket-id>/<revision>/ containing manifest.json and the exact required named files. A manifest has six fields:
- schemaVersion: VAOS_ENGINEERING_SOCKET_V1
- socketId: the existing named socket ID
- kind: the matching kind
- revision: the controlled artifact revision
- sourceCommit: full 40-character lowercase Git SHA of the producing source
- artifacts: array of objects containing only name, sha256 (64 lowercase hex characters) and bytes (positive integer)

Use actual file bytes to compute SHA-256 and lengths. No external URLs, path traversal, extra fields, secrets, executable code or asserted release permissions. CAD-derived GLB must carry the corresponding STEP and component mapping; a valid hash is not geometric qualification. JSON files must contain actual engineering evidence, not invented defaults.

After independent review of the handoff, submit a PR adding a data-only record to apps/web/v3-engineering-artifact-registry.mjs with schemaVersion, socketId, kind, revision, sha256 (the SHA-256 of manifest.json itself), manifestPath (the exact repo-relative path), and sourceCommit. One record per socket. CI checks actual manifests and artifact bytes before release; a registry record that fails integrity must not merge. Large CAD files that exceed repository limits require a separately reviewed storage transport/adapter using the existing approved resources, not a fabricated digest or inaccessible URL.

A valid record displays CANDIDATE_RECEIVED — REVIEW. It never changes productionAuthorized or physicalRelease. Invalid or duplicate records remain HOLD. The handoff contract is usable now; each specific native renderer, laminate, process, or learning adapter must independently verify the incoming artifact and its domain evidence before activation. The present dashboard deliberately does not auto-load unreviewed files or run submitted code. Provider receipts remain in their separate governed store and never enter Git.

## Required qualification before activation

- Product geometry: B-rep, dimensional, interface, clearance, material and visual qualification. Preserve representative/OEM provenance.
- Laminate: controlled material allowables, ply orientation and region mapping, CLT checks and approved analysis scope.
- Process and quality: validated station parameters, cure/inspection evidence and scenario/live separation.
- Intelligence: independent evaluation, held-out data, authorization and provider billing evidence under existing zero-cost control.
- All: exact-head CI, integration-specific browser/adapter tests, authorized release, rollback. Physical manufacturing stays HOLD until separately approved.

No new paid service, autonomous code execution or physical OT authority is introduced by this contract.
