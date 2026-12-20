import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectFinanceActuals} from './financial-scorecard.mjs';
import {createFinanceScorecardHandler} from '../apps/web/api/finance-scorecard.mjs';
import {VYNDI_BRIDGE_KEY_ID} from '../platform/execution/vyndi-read-bridge-client.mjs';
function source(journals=1){
 return {
  actionType:'FINANCE.OBSERVE_STATEMENTS',sourceAuthority:'buildFinancialStatements',
  data:{schemaVersion:'VYNDI_FINANCE_STATEMENTS_V1',readOnly:true,completeLedgerThroughDate:true,
   sourceBasis:'POSTED_GENERAL_LEDGER_AND_LATEST_PERIOD_JOB_COST',observedAt:'2026-10-15T02:00:00Z',
   statements:{
    period:{fromDate:'2026-10-01',toDate:'2026-10-15'},
    evidence:{periodJournalCount:journals,periodLineCount:journals*2,throughDateJournalCount:journals,jobCostSnapshotCount:0},
    trading:{accrual:{resultInr:300,rows:[{label:'Net sales / product revenue',amountInr:1000},{label:'Less: Cost of goods sold',amountInr:-700}]}},
    profitLoss:{accrual:{resultInr:100}},
    balanceSheet:{balanceDifferenceInr:0},
    cashFlow:{closingCashInr:500,reconciliationDifferenceInr:0},
    fundFlow:{reconciliationDifferenceInr:0},
    costAccount:{weightedUnitCostInr:0,completedQuantity:0}
   }}
 };
}
const window={from:'2026-10-01',to:'2026-10-15'};
test('finance endpoint binds provenance to the admitted statement pack',async()=>{
 const pack=source().data;
 const env={
  VAOS_AI_VERSION_METADATA:{tag:'a'.repeat(40)},
  VYNDI:{async fetch(_url,{body,headers}){
   return Response.json({
    ok:true,readOnly:true,effectClass:'read',actionType:'FINANCE.OBSERVE_STATEMENTS',
    protocolVersion:JSON.parse(body).protocolVersion,
    nonce:headers['x-vaos-nonce'],bodySha256:headers['x-vaos-body-sha256'],
    sourceAuthority:'buildFinancialStatements',vyndiCommitSha:'b'.repeat(40),data:pack,
   });
  }},
 };
 const handler=createFinanceScorecardHandler({
  sessionVerifier:()=>({email:'shyamsundhar1982@gmail.com'}),
  getStore:()=>({async signVyndiBridgeRequest(){
   return {keyId:VYNDI_BRIDGE_KEY_ID,signature:'offline-fixture'};
  }}),
 });
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
 await handler({method:'GET',url:`https://vaos.local/api/finance-scorecard?from=${window.from}&to=${window.to}`,env},res);
 assert.equal(res.code,200);
 assert.equal(res.body.data.vaosCommitSha,'a'.repeat(40));
 assert.equal(res.body.data.vyndiCommitSha,'b'.repeat(40));
 assert.equal(res.body.data.observedAt,'2026-10-15T02:00:00.000Z');
 assert.equal(res.body.data.bodySha256,createHash('sha256').update(JSON.stringify(pack)).digest('hex'));
});
test('posted ledger actuals produce real accounting measures',()=>{
 const r=projectFinanceActuals(source(),window);
 assert.equal(r.status,'POSTED_ACTUALS');
 assert.equal(r.revenueInr,1000);assert.equal(r.costOfGoodsSoldInr,700);
 assert.equal(r.grossProfitInr,300);assert.equal(r.netProfitInr,100);
 assert.equal(r.grossMarginPct,30);assert.equal(r.netMarginPct,10);
 assert.equal(r.closingCashInr,500);assert.equal(r.unitManufacturingCostInr,null);
});
test('no posted period entries means no invented profit',()=>{
 const r=projectFinanceActuals(source(0),window);
 assert.equal(r.status,'NO_POSTED_ACTIVITY');
 assert.equal(r.revenueInr,null);assert.equal(r.grossProfitInr,null);assert.equal(r.netMarginPct,null);
});
test('reconciliation holds suppress financial claims',()=>{
 const s=source();s.data.statements.balanceSheet.balanceDifferenceInr=5;
 const r=projectFinanceActuals(s,window);
 assert.equal(r.status,'RECONCILIATION_HOLD');assert.equal(r.netProfitInr,null);assert.equal(r.closingCashInr,null);
});
test('forged source, date and mismatched trade are rejected',()=>{
 const a=source();a.sourceAuthority='unknown';assert.throws(()=>projectFinanceActuals(a,window),/FINANCE_AUTHORITY_MISMATCH/);
 assert.throws(()=>projectFinanceActuals(source(),{from:'2026-10-01',to:'2026-10-14'}),/FINANCE_PERIOD_MISMATCH/);
 const b=source();b.data.statements.trading.accrual.resultInr=800;
 assert.throws(()=>projectFinanceActuals(b,window),/FINANCE_TRADING_RECONCILIATION/);
});
