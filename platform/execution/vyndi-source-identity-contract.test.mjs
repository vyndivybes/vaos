import assert from 'node:assert/strict';
import test from 'node:test';
import {checkVyndiSourceReceipt, VYNDI_SOURCE_RECEIPT_ROUTES} from './vyndi-source-receipt.mjs';

// Independently recompute receipts: do not import or trust the VYNDI OS
// receipt producer. Every failing fixture has a VALID content digest.
function stable(value) {
 if(Array.isArray(value)) return value.map(stable);
 if(value&&typeof value==='object') return Object.fromEntries(
  Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,stable(v)])
 );
 return value;
}
async function receipt(actionType,records,sourceCount=records.length,scopeOverride) {
 const route=VYNDI_SOURCE_RECEIPT_ROUTES[actionType];
 const sourceKind=route.kind, sourceScope=scopeOverride??route.scope;
 const digestInput=JSON.stringify(stable({sourceKind,sourceScope,sourceCount,records}));
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(digestInput));
 const sourceRevision=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
 return {
  schemaVersion:'VYNDI_ONTOLOGY_READ_RECEIPT_V1', sourceKind,sourceScope,
  sourceCount,records,sourceRevision,asOf:'2026-11-19T08:00:00.000Z',
  sourceRevisionAuthority:'CONTENT_DIGEST_ONLY',sourceCompletenessVerified:false,
  asOfAuthority:'EXTRACT_TIME_NOT_SOURCE_CHANGE_TIME',
  complete:sourceCount===records.length,hasMore:sourceCount>records.length,
  readOnly:true,actionAuthorized:false,productionWriteAuthorized:false,
 };
}
const stock='INVENTORY.OBSERVE_STOCK';
const shortage='PROCUREMENT.OBSERVE_SHORTAGE';
const po='PROCUREMENT.OBSERVE_OPEN_POS';
async function invalid(action,rows,count=rows.length) {
 const data=await receipt(action,rows,count);
 await assert.rejects(()=>checkVyndiSourceReceipt(action,data),
  e=>e?.code==='VYNDI_SOURCE_RECEIPT_INVALID');
}

test('VAOS independently rejects hash-valid duplicate stock sku+unit IDs',async()=>{
 await invalid(stock,[{sku:'S1',unit:'pcs',quantity_balance:1},{sku:'S1',unit:'pcs',quantity_balance:2}]);
});
test('VAOS independently rejects missing and noncanonical inventory IDs',async()=>{
 for(const bad of [{unit:'pcs',quantity_balance:1},{sku:' ',unit:'pcs'},{sku:'S1',unit:' pcs'}])
  await invalid(stock,[bad]);
});
test('VAOS independently rejects duplicate shortage job-card line across jobs',async()=>{
 await invalid(shortage,[
  {job_card_id:'JOB-A',job_card_line_id:'LINE1',sku:'S1'},
  {job_card_id:'JOB-B',job_card_line_id:'LINE1',sku:'S2'}
 ]);
});
test('VAOS independently rejects missing shortage job-card and SKU lineage',async()=>{
 await invalid(shortage,[{job_card_id:'JOB-A',job_card_line_id:'LINE1'}]);
 await invalid(shortage,[{job_card_line_id:'LINE1',sku:'S1'}]);
});
test('VAOS independently rejects duplicate/missing PO IDs even if digest is correct',async()=>{
 await invalid(po,[{id:'PO1',status:'draft'},{id:'PO1',status:'issued'}]);
 await invalid(po,[{sku:'S1',status:'draft'}]);
 await invalid(po,[{id:' PO1',status:'draft'}]);
});
test('VAOS rejects a hash-valid empty bounded page claiming nonempty source',async()=>{
 await invalid(po,[],47);
});
test('VAOS accepts distinct stock units and still forbids any authority promotion',async()=>{
 const data=await receipt(stock,[{sku:'S1',unit:'pcs',quantity_balance:1},{sku:'S1',unit:'kg',quantity_balance:2}]);
 assert.equal(await checkVyndiSourceReceipt(stock,data),true);
 assert.equal(data.sourceCompletenessVerified,false);
 assert.equal(data.actionAuthorized,false);
 assert.equal(data.productionWriteAuthorized,false);
});
test('zero-shortage extract is checked but cannot certify absence of shortages',async()=>{
 const data=await receipt(shortage,[],0);
 assert.equal(await checkVyndiSourceReceipt(shortage,data),true);
 assert.equal(data.sourceCompletenessVerified,false);
});

test('venture-qualified stock keys keep shared SKU/unit observations separate',async()=>{
 const rows=[{venture:'internal-A',sku:'S1',unit:'pcs',quantity_balance:1},{venture:'internal-B',sku:'S1',unit:'pcs',quantity_balance:2}];
 const make=(records,scope='vyndi_inventory_by_venture:observation_v2')=>receipt(stock,records,records.length,scope);
 assert.equal(await checkVyndiSourceReceipt(stock,await make(rows)),true);
 for(const bad of [[rows[0],rows[0]],[{sku:'S1',unit:'pcs'}],[{...rows[0],venture:' '}],[{...rows[0],venture:' internal-A'}]]){
  const d=await make(bad);await assert.rejects(()=>checkVyndiSourceReceipt(stock,d),/VYNDI_SOURCE_RECEIPT_INVALID/);
 }
 const legacy=await make([rows[0]],'vyndi_inventory_balance:all');await assert.rejects(()=>checkVyndiSourceReceipt(stock,legacy),/VYNDI_SOURCE_RECEIPT_INVALID/);
});

test('P1A2 canonical source references separate tenant, instance, type and composite key without granting authority',async()=>{
 const {describeVyndiEntityIdentity}=await import('./vyndi-source-receipt.mjs');
 const scope={tenantId:'tenant-a',sourceInstanceId:'instance-a'};
 const identify=(actionType,row,overrides={})=>describeVyndiEntityIdentity({...scope,actionType,row,...overrides});
 const a=identify(stock,{sku:'A:B',unit:'C',quantity_balance:2});
 assert.equal(a.entityType,'InventoryItem');
 assert.equal(a.sourceSystem,'VYNDI_OS');
 assert.equal(a.sourceScope,'vyndi_inventory_balance:all');
 assert.equal(a.identityKey,identify(stock,{sku:'A:B',unit:'C',quantity_balance:99}).identityKey);
 assert.equal(a.identityKey,JSON.stringify(['VAOS_ENTITY_REF_V1','tenant-a','VYNDI_OS','instance-a','InventoryItem','A:B','C']));
 for(const other of [
  identify(stock,{sku:'A',unit:'B:C'}),
  identify(stock,{sku:'A:B',unit:'C'},{tenantId:'tenant-b'}),
  identify(stock,{sku:'A:B',unit:'C'},{sourceInstanceId:'instance-b'}),
  identify(po,{id:'A:B'}),
  identify(shortage,{job_card_id:'JOB',job_card_line_id:'A:B',sku:'C'})
 ])assert.notEqual(a.identityKey,other.identityKey);
 assert.equal(a.tenantBindingVerified,false);
 assert.equal(a.actionAuthorized,false);assert.equal(a.agentUsable,false);
 assert.equal(Object.isFrozen(a),true);
});
test('P1A2 source reference rejects inherited keys, malformed scopes and oversized identities',async()=>{
 const {describeVyndiEntityIdentity}=await import('./vyndi-source-receipt.mjs');
 const good={tenantId:'tenant-a',sourceInstanceId:'instance-a',actionType:stock,row:{sku:'SKU',unit:'pcs'}};
 for(const change of [{tenantId:''},{sourceInstanceId:' x '},{actionType:'constructor'},
  {row:Object.create({sku:'SKU',unit:'pcs'})},{row:{sku:'x'.repeat(301),unit:'pcs'}},
  {row:{sku:'A\u0000B',unit:'pcs'}},{row:{sku:'\ud800',unit:'pcs'}}])
  assert.throws(()=>describeVyndiEntityIdentity({...good,...change}),e=>e.code==='VYNDI_SOURCE_RECEIPT_INVALID');
 await invalid(stock,[{sku:'x'.repeat(301),unit:'pcs'}]);
 await invalid(stock,[{sku:'A\u0000B',unit:'pcs'}]);
});

test('venture-qualified logical identity preserves venture separation',async()=>{
 const {describeVyndiEntityIdentity}=await import('./vyndi-source-receipt.mjs');
 const args={tenantId:'tenant-a',sourceInstanceId:'instance-a',actionType:stock,sourceScope:'vyndi_inventory_by_venture:observation_v2'};
 const a=describeVyndiEntityIdentity({...args,row:{venture:'A',sku:'SKU',unit:'pcs'}});
 const b=describeVyndiEntityIdentity({...args,row:{venture:'B',sku:'SKU',unit:'pcs'}});
 assert.notEqual(a.identityKey,b.identityKey);
 assert.equal(a.actionAuthorized,false);
 assert.throws(()=>describeVyndiEntityIdentity({...args,row:{sku:'SKU',unit:'pcs'}}),/VYNDI_SOURCE_RECEIPT_INVALID/);
});
