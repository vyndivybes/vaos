# Financial ingestion contract (Order 09 §4)

Status: NO verified financial inputs are present in the repository or local
environment as of 2026-12-08. Every financial lane therefore remains
`UNAVAILABLE`. This contract states exactly what must be supplied, by whom,
and through which existing qualified code path. No figure in the BI
dashboard is sourced from anywhere else.

## Lane 1 — Actuals (posted financial statements)

Code gate: `intelligence/financial-scorecard.mjs` → `projectFinanceActuals(source, {from, to})`.

Required source object (all fields mandatory; the function throws otherwise):

- `source.actionType === 'FINANCE.OBSERVE_STATEMENTS'`
- `source.sourceAuthority === 'buildFinancialStatements'` (VYNDI OS builder)
- `source.data.schemaVersion === 'VYNDI_FINANCE_STATEMENTS_V1'`
- `source.data.readOnly === true`
- `source.data.completeLedgerThroughDate === true`
- `source.data.sourceBasis === 'POSTED_GENERAL_LEDGER_AND_LATEST_PERIOD_JOB_COST'`
- `source.data.statements.period === { fromDate, toDate }` matching the query
- `statements.trading.accrual.resultInr` and rows `Net sales / product revenue`, `Less: Cost of goods sold` (must reconcile: revenue + cogs = gross result)
- `statements.profitLoss.accrual.resultInr`
- `statements.cashFlow.closingCashInr`, `directCashCapexInr`, row `Operating activities`
- `statements.costAccount.weightedUnitCostInr` + `completedQuantity > 0`
- `statements.balanceSheet.balanceDifferenceInr`, `cashFlow.reconciliationDifferenceInr`, `fundFlow.reconciliationDifferenceInr` (all finite; reconciled iff all |value| ≤ 0.01)
- `statements.fundFlow.closingWorkingCapitalInr`
- `statements.basisReconciliation.closingReceivablesInr`, `closingPayablesInr`
- `statements.trialBalance[]` accounts `1200`/`1210`/`1220` (inventory)
- `statements.evidence`: `periodJournalCount`, `periodLineCount`, `throughDateJournalCount`, `jobCostSnapshotCount` (non-negative integers)

Outputs then (and only then): revenue, COGS, gross/net profit and margins,
closing cash, operating cash flow, **direct asset-bank CAPEX only**
(`capexCoverage: DIRECT_ASSET_BANK_ONLY`, never total CAPEX), indicative
free cash flow, working capital, DSO/DIO/payables-days (COGS-based proxy,
labelled as such), cash-conversion-cycle proxy, unit manufacturing cost.
Status ladder: `RECONCILIATION_HOLD` → `NO_POSTED_ACTIVITY` → `POSTED_ACTUALS`.

Missing today: **no such pack exists** in repo, local environment, or
searched authorized sources. Test fixtures in `financial-intelligence.test.mjs`
are synthetic test data and must never be presented as actuals.

## Lane 2 — Forecast / 36-month planning

Code gate: `apps/web/lib/business-planning-cycle.mjs` → `qualifyForecastHistory({monthlyHistory, sourceQualified, reconciled, complete, asOf, scope})`.

Required inputs:

- `monthlyHistory`: 12–24 **consecutive** months, each `{ period: 'YYYY-MM', units: <safe integer ≥ 0> }`, latest month completed (before current month, within 2 months of `asOf`).
- `sourceQualified === true`, `reconciled === true`, `complete === true`; `scope` other than `'group'` for full qualification.
- Output when qualified: trailing-3-month constant run-rate projection only (6 months, labelled indicative; no seasonality/cash/capacity validation). `approved` stays `false`.

Missing today: **no signed monthly order-units history exists** in searched
sources. A 36-month startup plan can only be built when the founder supplies
≥12 months of signed history through this gate; the planner will still only
emit the labelled run-rate projection. No CAPEX schedule, pricing, or
funding-gate figures exist in authorized sources searched (repo docs,
intelligence modules, Downloads) — searched 2026-12-08, none found.

## Lane 3 — Digital-thread / enterprise records (local config)

- `GET /api/factory-digital-thread` requires founder session + `SUPABASE_URL` (present in wrangler vars) + `VAOS_DB_RPC_SECRET` (Cloudflare secret; **absent locally** — founder adds to `.dev.vars`, never shared with agents). Read-only RPC `factoryDigitalThreadRead`.
- `GET /api/enterprise-bi` requires the `VYNDI` service binding (now `remote: true` for local dev) **and** signed authoritative departmental records in the vyndios service; locally returns `ENTERPRISE_BI_HOLD` (correct fail-closed).

## Rule restated

Where any input above is absent, the lane stays `UNAVAILABLE` with the
exact missing item named. No CAPEX, OPEX, revenue, cash-flow, or production
actual is ever fabricated by this codebase.
