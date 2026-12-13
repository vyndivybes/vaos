import {ORDER08_ASSUMPTIONS as plan} from './factory-twin-assumptions.mjs';
import {readPlyThread} from './factory-ply-to-pnl.mjs';

// The R56 review addendum identifies the exchanged STEP as an open shell.
export const diagnosticStep='790e1d33e14aca0197295569f49b1a5ba51ef2843c3504f41ea6341f0257b2c1';
export async function identifyCad(file,expected){
 if(!expected)throw Error('Snapshot has no CAD digest');
 if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>200*1024*1024)throw Error('Select a CAD file up to 200 MiB');
 const data=await file.arrayBuffer();
 if(data.byteLength!==file.size)throw Error('Incomplete CAD read');
 const hash=await crypto.subtle.digest('SHA-256',data);
 const sha256=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 if(sha256===diagnosticStep)throw Error('R56 v29 STEP is diagnostic only. Main frame shell is open.');
 if(sha256!==expected)throw Error('CAD digest differs from the candidate revision');
 return {status:'MATCHED_BYTES',sha256,bytes:file.size,geometryApproved:false};
}

export function productionReview(des,manufacturing){
 const {grossStartBaseline, grossStartCeiling,acceptedTargetMonthly}=plan;
 const {grossStarts,completedSaleableBicycles:completed}=des.candidate;
 if(!des.candidate.conserved||des.targetSaleable!==acceptedTargetMonthly||
    grossStarts!==des.baseline.grossStarts||!Number.isSafeInteger(completed)||completed<0||
    !Number.isSafeInteger(grossStarts)||grossStarts<1||completed>grossStarts)throw Error('Inconsistent DES planning basis');
 const cost=manufacturing.monthlyMaterialCostInr;
 return {grossStartBaseline,grossStartCeiling,acceptedTargetMonthly,grossStarts,completed,
  basis:grossStarts>grossStartCeiling?'EXPERIMENT_ABOVE_CEILING':grossStarts===grossStartBaseline?'BASELINE':'CUSTOM_SCENARIO',
  shortfall:Math.max(0,acceptedTargetMonthly-completed),
  componentMaterialInrPerSaleable:completed&&Number.isFinite(cost)&&cost>=0?cost/completed:null,
  actualsVerified:false,productionAuthorized:false};
}

export async function lookupSerial(serial,reader=readPlyThread){
 if(typeof serial!=='string'||!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(serial))throw Error('Enter a valid frame serial');
 const result=await reader({kind:'serial',id:serial,mode:'VERIFIED_LIVE'});
 const frame=result.frames?.[0];
 if(result.status!=='SOURCE_RECORD'||result.authority!=='VYNDI_OS'||result.truncated!==false||
    result.frames?.length!==1||frame.serial!==serial||!frame.sourceReceipt||frame.sourceMode!=='VERIFIED_LIVE'){
  throw Error('Complete signed serial record unavailable');
 }
 return [frame.serial,frame.lotId,frame.stage,frame.cureBatch||'cure batch unavailable',frame.finalQuality||'quality unavailable'].join(' · ');
}

export function mountReview(root,getPacket,reset){
 const doc=root.ownerDocument;
 const panel=doc.createElement('div');
 panel.className='revision-review';
 panel.innerHTML=`<details><summary>Check candidate CAD and inspect a production serial</summary>
 <p>Local byte comparison only. CAD stays on this device. A matching digest does not approve geometry.</p>
 <label>Candidate STEP or FreeCAD file <input type="file" accept=".step,.stp,.FCStd" data-cad></label>
 <button type="button" data-remove>Clear CAD selection</button>
 <p role="status" data-match></p>
 <label>VYNDI OS frame serial <input maxlength="64" data-serial></label>
 <button type="button" data-read>Read signed record</button>
 <p role="status" data-record></p>
 <p>Serial records are separate from simulated genealogy. No revision association or live equipment telemetry is inferred.</p></details>
 <p>Monthly planning reference · ${plan.acceptedTargetMonthly} saleable target · ${plan.grossStartBaseline} baseline gross starts · ${plan.grossStartCeiling} gross planning ceiling</p>`;
 root.querySelector('#threadRun').before(panel);
 panel.style.overflowWrap='anywhere';
 for(const input of panel.querySelectorAll('input'))input.style.maxWidth='100%';
 const find=s=>panel.querySelector(s);
 const input=find('[data-cad]'),match=find('[data-match]'),serial=find('[data-serial]'),record=find('[data-record]');
 let epoch=0,request=0,cad=null;
 function clear(){
  epoch++;request++;cad=null;input.value='';serial.value='';record.textContent='';
  match.textContent=getPacket()?.definition.cadSha256===diagnosticStep?
   'HOLD — R56 v29 STEP is diagnostic only. Main frame shell is open.':'CAD bytes not checked';
 }
 find('[data-remove]').addEventListener('click',()=>{
  epoch++;cad=null;input.value='';reset();match.textContent='CAD bytes not checked';
 });
 input.addEventListener('change',async()=>{
  const id=++epoch,packet=getPacket();
  reset();cad={status:'PENDING'};match.textContent='Checking file…';
  try{
   const value=await identifyCad(input.files[0],packet?.definition.cadSha256);
   if(epoch!==id||packet!==getPacket())return;
   cad=value;match.textContent='CAD bytes match the declared revision';
  }catch(e){if(epoch===id){cad={status:'HOLD'};match.textContent='HOLD — '+e.message;}}
 });
 serial.addEventListener('input',()=>{request++;record.textContent='';});
 find('[data-read]').addEventListener('click',async()=>{
  const id=++request;
  record.textContent='Checking signed source…';
  try{const value=await lookupSerial(serial.value.trim());if(id===request)record.textContent=value;}
  catch{if(id===request)record.textContent='HOLD — signed serial unavailable. Check serial and access.';}
 });
 return {clear,read(){
  if(getPacket()?.definition.cadSha256===diagnosticStep)throw Error('R56 v29 open STEP shell is diagnostic only');
  if(cad&&cad.status!=='MATCHED_BYTES')throw Error('Resolve CAD check or clear file selection');
  return cad??{status:'NOT_CHECKED'};
 }};
}
