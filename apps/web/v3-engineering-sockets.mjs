import {ENGINEERING_SOCKET_SUBMISSIONS} from './v3-engineering-artifact-registry.mjs';
// Data-only integration descriptors. No executable code or external URLs in a submission.
// A registered candidate is not approved geometry, material data, or physical authority.
export const ENGINEERING_SOCKET_SCHEMA='VAOS_ENGINEERING_SOCKET_V1';
export const ENGINEERING_PROGRESS_BASELINE='ce63885 · 2026-12-09';
const definition=(id,kind,title,status,href,available,missing,owner,deliverables,reference)=>Object.freeze({id,kind,title,status,href,available,missing,owner,deliverables:Object.freeze(deliverables),reference});
export const SOCKETS=Object.freeze([
 definition('factory-layout','facility-assets','Facility & machinery','AVAILABLE_SCENARIO','/factory-command-v5.html','Canonical factory layout, reference equipment and machinery selection.','Validated equipment CAD and physical commissioning evidence.','Factory engineering',['asset-index.json','facility-layout.json','equipment.glb'],'PR #784'),
 definition('shared-canvas','renderer-integration','Integrated engineering canvas','AVAILABLE_SCENARIO','/factory-command-v5.html#command-product-panel','Merged shared Babylon factory/product canvas; dedicated desktop/mobile browser qualification passed.','Approved product geometry and authenticated visual acceptance before physical or legacy retirement claims.','VAOS engineering',['qualification.json','adapter-contract.json'],'PR #788 merged · isolated browser PASS'),
 definition('vaea-cad','product-geometry','VAEA precision product CAD','AWAITING_ARTIFACT','/factory-command-v5.html#command-product-panel','Current shared-canvas synthetic product viewer supports solid, wireframe, transparent and sectional inspection; it is not R56.','Accepted R56 geometry, dimension registry, component identities and CAD-derived GLB.','Antigravity',['frameset.step','complete-bicycle.step','product.glb','component-map.json','geometry-qualification.json'],'R56 engineering handoff'),
 definition('vaea-laminate','laminate','Ply book & laminate science','AWAITING_ARTIFACT','/factory-command-v5.html#command-product-clt','Shared canvas includes the canonical analytical CLT engine and synthetic ply overlay.','Approved material allowables, revision-controlled region/ply definitions and fibre orientation.','Antigravity / composites',['ply-book.json','material-allowables.json','region-map.json','laminate-qualification.json'],'PR #779 core integrated'),
 definition('factory-process','process-model','Production process & DES','AVAILABLE_SCENARIO','/factory-command-v5.html#ops-title','Existing process simulation, modeled WIP, scheduling and operations tools.','Validated work instructions, production times, material yield and measured operational inputs.','Manufacturing engineering',['process-plan.json','station-parameters.json','des-qualification.json'],'Order 12 / PR #784'),
 definition('cure-quality','process-evidence','Cure, NDT & qualification','AWAITING_ARTIFACT','/factory-command-v5.html#command-qa-form','Current inspection and modeled cure workflow remain available.','Qualified material kinetics, cure specification, inspection criteria and actual test evidence.','Composite process / QA',['cure-profile.json','inspection-plan.json','qualification.json'],'Scenario only'),
 definition('digital-thread','product-traceability','Ply-to-P&L digital thread','AVAILABLE_SCENARIO','/v8#product/2','Source-linked traceability interface and practice records.','Verified lot, serial, cure and QA records from authorized production sources.','VAOS / VYNDI OS',['traceability-contract.json','source-qualification.json'],'PR #778 core integrated'),
 definition('enterprise-bi','enterprise-source','Enterprise BI & operating plan','AWAITING_ARTIFACT','/v8#enterprise/0','Existing BI and 36-month plan views; source availability is evaluated by their own APIs.','Verified live VYNDI ledger exchange and approved source projection.','VYNDI OS',['source-contract.json','readback-evidence.json'],'Live source verification pending'),
 definition('academy-research','learning-evidence','Predictive & semantic intelligence','INTEGRATION_CANDIDATE','/v8#academy/2','Existing Academy and knowledge views; dual-loop local qualification.','Reconciled research modules, independent evaluation and versioned training evidence.','AI science',['model-card.json','evaluation.json','dataset-manifest.json'],'PR #774 / #753'),
 definition('jarvis-runtime','provider-evidence','JARVIS live intelligence','AWAITING_ARTIFACT','/v8#jarvis/0','Existing governed JARVIS workspace; live status is determined by its own controls.','Current version-specific provider authorization and live enterprise verification.','AI operations',['redacted-provider-status.json','runtime-readback.json'],'Provider receipts separately governed')
]);
const byId=new Map(SOCKETS.map(socket=>[socket.id,socket]));
const REQUIRED_KEYS=Object.freeze(['schemaVersion','socketId','kind','revision','sha256','manifestPath','sourceCommit']);
const REVISION=/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const digest=/^[0-9a-f]{64}$/;
const commit=/^[0-9a-f]{40}$/;
const exactKeys=(record,keys)=>record&&typeof record==='object'&&!Array.isArray(record)&&Object.keys(record).length===keys.length&&keys.every(k=>Object.hasOwn(record,k));
const reject=code=>({valid:false,code});
export function validateSocketSubmission(record){
 if(!exactKeys(record,REQUIRED_KEYS))return reject('INVALID_FIELDS');
 const socket=byId.get(record.socketId);
 if(!socket)return reject('UNKNOWN_SOCKET');
 if(record.schemaVersion!==ENGINEERING_SOCKET_SCHEMA||record.kind!==socket.kind)return reject('CONTRACT_MISMATCH');
 if(typeof record.revision!=='string'||!REVISION.test(record.revision)||record.revision.includes('..'))return reject('INVALID_REVISION');
 if(typeof record.sha256!=='string'||!digest.test(record.sha256)||typeof record.sourceCommit!=='string'||!commit.test(record.sourceCommit))return reject('INVALID_DIGEST');
 if(record.manifestPath!=='engineering-artifacts/'+socket.id+'/'+record.revision+'/manifest.json')return reject('INVALID_PATH');
 return {valid:true,code:'REVIEW_ONLY',socket};
}
// The registry is checked-in data, not a live feed or an authorization service.
export function resolveEngineeringSockets(submissions=[]){
 const entries=Array.isArray(submissions)?submissions:[];
 return SOCKETS.map(socket=>{
  const matching=entries.filter(item=>item?.socketId===socket.id);
  const verdict=matching.length===1?validateSocketSubmission(matching[0]):null;
  const status=matching.length>1?'CONFLICT_HOLD':matching.length===1?(verdict.valid?'CANDIDATE_RECEIVED':'INVALID_SUBMISSION_HOLD'):socket.status;
  return {...socket,status,submission:verdict?.valid?Object.freeze({...matching[0]}):null,productionAuthorized:false,physicalRelease:false};
 });
}
// Consumers may use a manifest only as review input after checking its digest
// and the referenced files. This function never invokes a renderer or enables authority.
export function validateSocketManifest(submission,manifest){
 const admission=validateSocketSubmission(submission);
 if(!admission.valid)return admission;
 const keys=['schemaVersion','socketId','kind','revision','sourceCommit','artifacts'];
 if(!exactKeys(manifest,keys))return reject('INVALID_MANIFEST_FIELDS');
 for(const key of ['schemaVersion','socketId','kind','revision','sourceCommit'])if(manifest[key]!==submission[key])return reject('MANIFEST_MISMATCH');
 if(!Array.isArray(manifest.artifacts)||manifest.artifacts.length!==admission.socket.deliverables.length)return reject('ARTIFACT_COUNT_MISMATCH');
 const seen=new Set();
 for(const item of manifest.artifacts){
  if(!exactKeys(item,['name','sha256','bytes'])||!admission.socket.deliverables.includes(item.name)||seen.has(item.name)||typeof item.sha256!=='string'||!digest.test(item.sha256)||!Number.isSafeInteger(item.bytes)||item.bytes<=0)return reject('INVALID_ARTIFACT');
  seen.add(item.name);
 }
 return {valid:true,code:'REVIEW_ONLY',productionAuthorized:false,physicalRelease:false};
}
const LABELS=Object.freeze({AVAILABLE_SCENARIO:'SCENARIO AVAILABLE',INTEGRATION_CANDIDATE:'INTEGRATION CANDIDATE',AWAITING_ARTIFACT:'AWAITING HANDOFF',CANDIDATE_RECEIVED:'CANDIDATE RECEIVED · REVIEW',CONFLICT_HOLD:'CONFLICT · HOLD',INVALID_SUBMISSION_HOLD:'INVALID · HOLD'});
export function mountEngineeringSockets(host,submissions=[]){
 if(!host?.ownerDocument)return;
 const doc=host.ownerDocument,rows=resolveEngineeringSockets(submissions);
 const el=(tag,className,value)=>{const n=doc.createElement(tag);if(className)n.className=className;if(value!==undefined)n.textContent=value;return n;};
 const summary=doc.getElementById('v3-engineering-summary');
 if(summary)summary.textContent=rows.filter(row=>row.status==='AVAILABLE_SCENARIO').length+' scenario sockets available · '+rows.filter(row=>row.status==='INTEGRATION_CANDIDATE').length+' integration candidates · '+rows.filter(row=>row.status==='AWAITING_ARTIFACT').length+' awaiting handoff · '+rows.filter(row=>row.status==='CANDIDATE_RECEIVED').length+' received for review';
 const fragment=doc.createDocumentFragment();
 for(const row of rows){
  const card=el('article','v3-card v3-glass v3-socket-card');
  card.dataset.socketId=row.id;
  const heading=el('div','v3-socket-heading');heading.append(el('h3','v3-panel-title',row.title),el('span','v3-badge '+(row.status==='AVAILABLE_SCENARIO'?'v3-badge-ok':'v3-badge-hold'),LABELS[row.status]));card.append(heading);
  card.append(el('p','v3-panel-sub','CURRENT · '+row.available),el('p','v3-panel-sub','NEXT · '+row.missing),el('p','v3-panel-sub','OWNER · '+row.owner+' · '+row.reference));
  if(row.submission)card.append(el('p','v3-panel-sub','Candidate '+row.submission.revision+' · '+row.submission.sourceCommit.slice(0,8)+' · integrity and engineering review required.'));
  const details=el('details','v3-socket-contract');details.append(el('summary',null,'Socket contract · '+row.kind));
  const list=el('ul');for(const name of row.deliverables)list.append(el('li',null,name));details.append(list,el('p','v3-panel-sub','VAOS_ENGINEERING_SOCKET_V1 · data-only · review before activation'));card.append(details);
  const link=el('a','v3-btn-sm','Open current tool');link.href=row.href;card.append(link);
  fragment.append(card);
 }
 host.replaceChildren(fragment);
}

if(typeof document!=='undefined')mountEngineeringSockets(document.getElementById('v3-engineering-sockets'),ENGINEERING_SOCKET_SUBMISSIONS);
