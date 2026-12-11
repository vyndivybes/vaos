// Development-only integration. No implied material qualification or production release.
export function summarizePatchStacks(plies, analysis=null) {
  const stacks=new Map();
  for(const row of Array.isArray(plies)?plies:[]){
    const patchId=typeof row.patchId==='string'?row.patchId.trim():'';
    const quantity=Number(row.quantity),thickness=Number(row.thicknessMm);
    const side=row.side;
    if(!patchId||!Number.isSafeInteger(quantity)||quantity<1||!Number.isFinite(thickness)||thickness<=0||!['BOTH','LEFT','RIGHT'].includes(side))continue;
    for(const s of side==='BOTH'?['LEFT','RIGHT']:[side]){
      const key=JSON.stringify([patchId,s]);
      if(!stacks.has(key))stacks.set(key,{patchId,side:s,count:0,thicknessMm:0});
      const stack=stacks.get(key);
      stack.count+=quantity;stack.thicknessMm+=quantity*thickness;
    }
  }
  return [...stacks.values()].map(stack=>{
    const fi=analysis?.governing?.failure?.FI;
    const matching=analysis?.patchId===stack.patchId&&analysis?.side===stack.side&&analysis?.orderStatus==='VERIFIED_OML_TO_IML'&&typeof fi==='number'&&Number.isFinite(fi);
    return {...stack,thicknessMm:Number(stack.thicknessMm.toFixed(6)),failureIndex:matching?fi:null,status:matching?(analysis.status==='PASS'?'SCREENED / REVIEW':'REVIEW REQUIRED'):'UNSOLVED'};
  });
}
export function renderPatchRequirements(host,suite){
  if(!host)return;
  const rows=summarizePatchStacks(suite?.plyBook?.plies,suite?.laminateAnalysis);
  const doc=host.ownerDocument;
  host.replaceChildren();
  if(!rows.length){
    const empty=doc.createElement('p');
    empty.textContent='No valid patch-side ply quantities recorded. Add or import a controlled Ply Book. No required ply count is inferred.';
    host.append(empty);return;
  }
  for(const row of rows){
    const line=doc.createElement('div');line.className='ply-grid';
    const values=[row.patchId+' / '+row.side,row.count+' plies · '+row.thicknessMm.toFixed(3)+' mm',row.failureIndex===null?'—':'FI '+row.failureIndex.toFixed(3),row.status];
    for(const [i,value] of values.entries()){
      const span=doc.createElement('span');span.textContent=value;
      if(i===3)span.className='ply-status '+(row.failureIndex===null?'pending':row.status==='SCREENED / REVIEW'?'base':'reinforce');
      line.append(span);
    }
    host.append(line);
  }
}
export function evaluateFreecadInspection(data){
  const valid=data?.worker_ok===true&&data?.finite===true&&data?.shape_valid===true&&data?.roundtrip_valid===true&&data?.invalid_solids===0&&Number.isSafeInteger(data?.solids)&&data.solids>0&&Number.isSafeInteger(data?.faces)&&data.faces>0&&Number.isFinite(data?.volume_mm3)&&data.volume_mm3>0;
  return {status:valid?'GEOMETRY_SCREENED':'REVIEW_REQUIRED',productionAuthorized:false};
}
export const MAX_STEP_BYTES=10_000_000; // JSON/base64 stays below Companion's 15 MB request limit.
function encodeBytes(bytes){
  const parts=[];for(let i=0;i<bytes.length;i+=8192)parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)));
  return btoa(parts.join(''));
}
export function initFreecadInspection(doc=document){
  const byId=id=>doc.getElementById(id), health=byId('freecadHealth'), inspect=byId('freecadInspectStep'), output=byId('freecadInspectionStatus'), picker=byId('stepFile');
  if(!health||!inspect||!output||!picker)return;
  let file=null,busy=false;
  const display=message=>{output.textContent=message;};
  const token=()=>{const entered=byId('freecadPairingToken')?.value.trim();if(entered)return entered;try{return localStorage.getItem('vaos_companion_token')||'';}catch{return '';}};
  async function request(path,payload){
    const auth=token();if(!auth)throw Error('Pair VAOS Companion or enter its local pairing token.');
    const response=await fetch('http://127.0.0.1:47831/api/freecad/'+path,{method:payload?'POST':'GET',headers:{Authorization:'Bearer '+auth,...(payload?{'Content-Type':'application/json'}:{})},...(payload?{body:JSON.stringify(payload)}:{}),signal:AbortSignal.timeout(payload?75000:5000),cache:'no-store'});
    const data=await response.json();if(!response.ok||data.ok!==true)throw Error(data.error||('HTTP '+response.status));return data;
  }
  function update(){health.disabled=busy;inspect.disabled=busy||!file;}
  picker.addEventListener('change',()=>{file=picker.files?.[0]||null;display(file?'Selected '+file.name+' — inspection not run.':'Select a STEP file.');update();});
  health.addEventListener('click',async()=>{busy=true;update();try{const data=await request('health');display(data.available?'Local FreeCAD available. Select and inspect a STEP file.':'Companion reachable; FreeCAD executable or worker unavailable.');}catch(e){display('FreeCAD unavailable: '+e.message);}finally{busy=false;update();}});
  inspect.addEventListener('click',async()=>{
    if(!file||busy)return;
    const selected=file;
    if(!/\.(step|stp)$/i.test(selected.name)||selected.size<1||selected.size>MAX_STEP_BYTES){display('Select a nonempty STEP/STP file up to 10 MB. Larger files require local inspection.');return;}
    busy=true;update();display('Inspecting locally in FreeCAD…');
    try{
      const buf=await selected.arrayBuffer(), bytes=new Uint8Array(buf);
      const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join('');
      const data=await request('inspect-step',{filename:selected.name,contentBase64:encodeBytes(bytes),role:'frameset'});
      if(file!==selected){display('STEP selection changed. Inspect the current file.');return;}
      const result=evaluateFreecadInspection(data);
      display([result.status,selected.name,'SHA-256: '+sha,'Solids: '+(data.solids??'unavailable')+' · Faces: '+(data.faces??'unavailable')+' · Volume mm³: '+(data.volume_mm3??'unavailable'),'Shape valid: '+(data.shape_valid===true?'yes':'not verified')+' · Round-trip valid: '+(data.roundtrip_valid===true?'yes':'not verified'),data.worker_error||'', 'Development inspection only — no design or production release.'].filter(Boolean).join('\n'));
    }catch(e){display('FreeCAD inspection unavailable: '+e.message);}finally{busy=false;update();}
  });update();
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>initFreecadInspection(),{once:true});
  else initFreecadInspection();
}
