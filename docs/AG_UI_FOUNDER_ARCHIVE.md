# AG-UI founder evidence archive — controlled integration

This is a **read-only AG-UI 1.0 event-stream adapter** over the existing
`VAOS_AGENT_EXCHANGE_V1` daily, weekly and monthly archived observer reports.
It is not a live reasoning agent, persistent model memory, or a source of
authority to run a purchase, send an external communication, or change business
records. In particular, an `OBSERVED` slot does not prove the agent has
independently executed any task.

## Activation

The route `POST /api/ag-ui/agent-exchange` is registered but disabled by
default. Set `VAOS_AG_UI_ARCHIVE_CONTROL=founder-archive-replay-v1` **only after**
the focused and full qualification checks pass and the Cloudflare deployment
has been independently verified. Do not add paid services or new secrets.
The existing `VAOS_ARTIFACTS` binding is required.

The requester must already be signed in as the founder. Request Origin must
exactly match the VAOS origin, Content-Type must be application/json and
Accept must include text/event-stream.

Example request JSON (empty agent context is intentional):

```json
{
  "threadId": "founder-evidence-1",
  "runId": "review-1",
  "messages": [],
  "tools": [],
  "context": [],
  "state": {},
  "forwardedProps": {"period": "daily"}
}
```

The only `forwardedProps` key is `period`: `daily`, `weekly` or
`monthly`. No prompt, tool request, context, shared state or business
mutation is permitted. Client-provided run identifiers are bounded.

A successful response is `text/event-stream` with standard
`RUN_STARTED`, `TEXT_MESSAGE_START`, `TEXT_MESSAGE_CONTENT`,
`TEXT_MESSAGE_END`, and `RUN_FINISHED` events. The response describes
aggregate observed and held slots, uncertified business KPIs, unpromoted
semantic memory and lack of action authority. It contains no raw business
rows or agent tool instructions. This is an archived snapshot replay, **not
progressive live token generation**.

Missing evidence remains 404; corrupted/unqualified archives remain 503.
Missing founder session is 401, other accounts 403, inactive flag 409,
invalid payload 422. Nothing silently becomes `PASS` or `APPROVED`.

## Qualification

- `node --test apps/web/lib/ag-ui-agent-exchange.test.mjs apps/web/api/ag-ui-exchange.test.mjs`
- `npm run test:web`
- `npm test`
- Confirm protected route returns 409 with the flag absent in production.
- After enablement, check founder origin/session, an archive that exists,
  an archive that is missing, and reject all tool-enabled client requests.
- Confirm the exact deployed commit before describing it as live.

## Scope

The upstream AG-UI protocol is MIT licensed:
https://github.com/ag-ui-protocol/ag-ui

This adapter uses the standard SSE event shapes without adding a dependency
or duplicating VAOS's existing ontology, voice, agent exchange or approvals.
A full, interactive AG-UI conversational runtime requires a separate
design, human-approval transport and end-to-end qualification. Do not
describe this small archive adapter as that runtime.
