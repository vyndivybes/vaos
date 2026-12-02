/** Verify internal source-content consistency only. A digest is NOT a signed DB revision. */
export const VYNDI_SOURCE_RECEIPT_ROUTES=Object.freeze({
 'INVENTORY.OBSERVE_STOCK':Object.freeze({kind:'inventory',scope:'vyndi_inventory_balance:all'}),
 'PROCUREMENT.OBSERVE_SHORTAGE':Object.freeze({kind:'shortages',scope:'vyndi_live_job_card_requirements:released_in_progress_positive_shortage'}),
 'PROCUREMENT.OBSERVE_OPEN_POS':Object.freeze({kind:'purchaseOrders',scope:'vyndi_purchase_orders:open_status_v1'}),
});
function bad(){const e=Error('VYNDI_SOURCE_RECEIPT_INVALID');e.code='VYNDI_SOURCE_RECEIPT_INVALID';throw e;}
function stable(x){
 if(Array.isArray(x))return x.map(stable);
 if(x&&typeof x==='object')return Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,stable(v)]));
 return x;
}
function iso(s){
 if(typeof s!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,3})?Z$/.test(s))return false;
 const ms=Date.parse(s);return Number.isFinite(ms)&&new Date(ms).toISOString()===s.replace(/(?:\.([0-9]{1,3}))?Z$/,(_m,f)=>'.'+(f||'').padEnd(3,'0')+'Z');
}
/** A digest alone does not establish unique business entities. Match the
 * producer's canonical keys independently, without importing producer code. */
function validIdentityPart(value,max=300){
 return typeof value==='string'&&value.length>0&&value.length<=max&&value.trim()===value&&
  !/[\u0000-\u001f\u007f-\u009f\uD800-\uDFFF]/u.test(value);
}
function canonicalSourceParts(kind,row,scope){
 if(!row||typeof row!=='object'||Array.isArray(row))bad();
 if(kind==='inventory'&&scope!=='vyndi_inventory_by_venture:observation_v2'&&Object.hasOwn(row,'venture'))bad();
 const keys=kind==='inventory'?(scope==='vyndi_inventory_by_venture:observation_v2'?['venture','sku','unit']:['sku','unit']):
  kind==='shortages'?['job_card_id','job_card_line_id','sku']:
  kind==='purchaseOrders'?['id']:null;
 if(!keys||keys.some(key=>!Object.hasOwn(row,key)||!validIdentityPart(row[key])))bad();
 // Line identity is global; parent job and stock code remain mandatory.
 const parts=kind==='shortages'?[row.job_card_line_id]:keys.map(key=>row[key]);
 // Existing persistence has a 300-character object_id bound. Inventory SQL
 // JSONB array serialization inserts one separator space; conservatively bound
 // the JS UTF-16 representation too. Do not change legacy persisted IDs.
 if((kind==='inventory'?JSON.stringify(parts).length+parts.length-1:parts[0].length)>300)bad();
 return parts;
}
function canonicalSourceIdentity(kind,row,scope){
 return JSON.stringify(canonicalSourceParts(kind,row,scope));
}
/** Logical identity reference only. Scope inputs must later be bound by a
 * trusted integration; constructing this reference proves no tenant membership,
 * receipt validity, entity equivalence, source completeness or action authority. */
export function describeVyndiEntityIdentity({tenantId,sourceInstanceId,actionType,row,sourceScope}={}){
 if(!validIdentityPart(tenantId,128)||!validIdentityPart(sourceInstanceId,128)||
  typeof actionType!=='string'||!Object.hasOwn(VYNDI_SOURCE_RECEIPT_ROUTES,actionType))bad();
 const {kind,scope:defaultScope}=VYNDI_SOURCE_RECEIPT_ROUTES[actionType];
 const scope=sourceScope??defaultScope;
 if(scope!==defaultScope&&!(kind==='inventory'&&scope==='vyndi_inventory_by_venture:observation_v2'))bad();
 const entityType=kind==='inventory'?'InventoryItem':kind==='shortages'?'Shortage':'PurchaseOrder';
 const identityKey=JSON.stringify(['VAOS_ENTITY_REF_V1',tenantId,'VYNDI_OS',sourceInstanceId,entityType,...canonicalSourceParts(kind,row,scope)]);
 return Object.freeze({schemaVersion:'VAOS_ENTITY_REF_V1',identityKey,tenantId,sourceInstanceId,
  sourceSystem:'VYNDI_OS',entityType,sourceKind:kind,sourceScope:scope,
  tenantBindingVerified:false,sourceCompletenessVerified:false,agentUsable:false,
  actionAuthorized:false,productionWriteAuthorized:false});
}
/** New VYNDI scope digest is an SQL-content observation, not a CDC revision.
 * Legacy V1 receipts omit all four fields; partial/fake claims fail closed. */
function checkDatabaseScopeObservation(data){
 const names=['sourceScopeFingerprint','sourceMvccSnapshot',
  'sourceFingerprintAuthority','sourceSnapshotAuthority'];
 if(!names.some(k=>Object.hasOwn(data,k)))return;
 if(names.some(k=>!Object.hasOwn(data,k)))bad();
 if(!/^[a-f0-9]{64}$/.test(data.sourceScopeFingerprint||'')||
  data.sourceFingerprintAuthority!=='SAME_STATEMENT_SQL_CONTENT_DIGEST'||
  data.sourceSnapshotAuthority!=='PG_MVCC_SNAPSHOT_NOT_SOURCE_REVISION')
  bad();
 const token=data.sourceMvccSnapshot;
 if(typeof token!=='string'||token.length>4096)bad();
 const match=/^(\d+):(\d+):((?:\d+(?:,\d+)*)?)$/.exec(token);
 if(!match)bad();
 const low=BigInt(match[1]),high=BigInt(match[2]);
 if(low>high)bad();
 if(match[3]&&match[3].split(',').some(n=>{
   const v=BigInt(n);return v<low||v>=high;
 }))bad();
}

/** A transaction-counter observation is content bound, not independently signed. */
async function checkRevisionWitness(data){
 if(!Object.hasOwn(data,'databaseRevisionWitness'))return;
 const w=data.databaseRevisionWitness;
 if(!w||typeof w!=='object'||Array.isArray(w)||
  Object.keys(w).sort().join(',')!=='authority,bindingSha256,generationId,revision'||
  typeof w.generationId!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(w.generationId)||
  typeof w.revision!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(w.revision)||BigInt(w.revision)>9223372036854775807n||
  w.authority!=='TRANSACTIONAL_SOURCE_COUNTER_OBSERVED'||!/^[a-f0-9]{64}$/.test(w.bindingSha256||'')||
  !data.sourceScopeFingerprint||!data.sourceMvccSnapshot)bad();
 const binding=JSON.stringify(['VYNDI_A01_REVISION_BINDING_V1',w.generationId,w.revision,data.sourceKind,data.sourceScope,data.sourceRevision,data.sourceScopeFingerprint,data.sourceMvccSnapshot,data.asOf]);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(binding))),x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==w.bindingSha256)bad();
}
export async function checkVyndiSourceReceipt(actionType,data){
 const expected=typeof actionType==='string'&&Object.hasOwn(VYNDI_SOURCE_RECEIPT_ROUTES,actionType)?VYNDI_SOURCE_RECEIPT_ROUTES[actionType]:null;
 if(!expected||!data||typeof data!=='object'||data.schemaVersion===undefined)return false;
 if(data.schemaVersion!=='VYNDI_ONTOLOGY_READ_RECEIPT_V1'||
   data.sourceKind!==expected.kind||!(data.sourceScope===expected.scope||(expected.kind==='inventory'&&data.sourceScope==='vyndi_inventory_by_venture:observation_v2'))||
   data.readOnly!==true||data.actionAuthorized!==false||
   data.productionWriteAuthorized!==false||data.sourceCompletenessVerified!==false||
   data.sourceRevisionAuthority!=='CONTENT_DIGEST_ONLY'||
   data.asOfAuthority!=='EXTRACT_TIME_NOT_SOURCE_CHANGE_TIME'||
   !Array.isArray(data.records)||data.records.length>100||
   !Number.isSafeInteger(data.sourceCount)||data.sourceCount<data.records.length||
   data.complete!==(data.sourceCount===data.records.length)||
   data.hasMore!==(data.sourceCount>data.records.length)||
   !iso(data.asOf)||!/^[a-f0-9]{64}$/.test(data.sourceRevision||''))bad();
 checkDatabaseScopeObservation(data);
 // Validate identity before treating an internally consistent hash as checked.
 // An empty first page when sourceCount is nonzero is not an admissible extract.
 if(data.sourceCount>0&&data.records.length===0)bad();
 const seen=new Set();
 for(const row of data.records){
  const id=canonicalSourceIdentity(expected.kind,row,data.sourceScope);
  if(seen.has(id))bad();
  seen.add(id);
 }
 const canonical=JSON.stringify(stable({sourceKind:data.sourceKind,sourceScope:data.sourceScope,sourceCount:data.sourceCount,records:data.records}));
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical));
 const hash=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==data.sourceRevision)bad();
 await checkRevisionWitness(data);
 return true;
}
