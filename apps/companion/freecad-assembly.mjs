import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const execute=promisify(execFile);
const worker=fileURLToPath(new URL('../../factory-twin/cad-altitude/harness/freecad_assembly_worker.py',import.meta.url));
const ROLES=new Set(['frame','fork','seatpost','front_wheel','rear_wheel','stem','handlebar','crankset','saddle','front_brake','rear_brake','bottom_bracket']);
const REQUIRED=['frame','fork','seatpost'];
const MAX_BYTES=10_000_000;
const hash=b=>createHash('sha256').update(b).digest('hex');
function invalid(code,status=400){return Object.assign(new Error(code),{status});}
export function validateAssemblyRequest(data){
 if(data?.commonDatumConfirmed!==true)throw invalid('COMMON_DATUM_CONFIRMATION_REQUIRED');
 if(!Array.isArray(data.parts)||data.parts.length<1||data.parts.length>ROLES.size)throw invalid('ASSEMBLY_PARTS_INVALID');
 const seen=new Set();let total=0;
 const rows=data.parts.map(part=>{
  if(!ROLES.has(part?.role))throw invalid('COMPONENT_ROLE_INVALID');
  if(seen.has(part.role))throw invalid('DUPLICATE_COMPONENT_ROLE');seen.add(part.role);
  if(typeof part.filename!=='string'||part.filename.length>180||!/^[-\w .()]+\.(step|stp)$/i.test(part.filename))throw invalid('STEP_FILENAME_INVALID');
  const raw=part.contentBase64;
  if(typeof raw!=='string'||!raw.length||raw.length>Math.ceil(MAX_BYTES/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw)||raw.length%4!==0)throw invalid('STEP_BASE64_INVALID');
  const bytes=Buffer.from(raw,'base64');
  if(bytes.toString('base64')!==raw||!bytes.subarray(0,128).toString('utf8').trimStart().startsWith('ISO-10303-21;'))throw invalid('STEP_CONTENT_INVALID');
  total+=bytes.length;if(total>MAX_BYTES)throw invalid('ASSEMBLY_INPUT_TOO_LARGE',413);
  return {role:part.role,filename:part.filename,bytes,sha256:hash(bytes)};
 });
 if(REQUIRED.some(r=>!seen.has(r)))throw invalid('REQUIRED_COMPONENT_MISSING');
 return rows;
}
export function validateAssemblyReceipt(receipt){
 const positive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
 if(receipt?.worker_ok!==true||receipt.shape_valid!==true||receipt.roundtrip_valid!==true||receipt.finite!==true||!Number.isSafeInteger(receipt.solids)||receipt.solids<1||receipt.roundtrip_solids!==receipt.solids||!positive(receipt.volume_mm3)||!positive(receipt.roundtrip_volume_mm3)||!Number.isSafeInteger(receipt.component_count)||receipt.component_count<3||Math.abs(receipt.volume_mm3-receipt.roundtrip_volume_mm3)>Math.max(.01,receipt.volume_mm3*.001))throw invalid('ASSEMBLY_NATIVE_RECEIPT_INVALID',422);
 return {status:'DEVELOPMENT_CANDIDATE',productionAuthorized:false,clearanceAuthorized:false,datumAuthority:'USER_CONFIRMED_NOT_INDEPENDENTLY_VERIFIED'};
}
export async function assembleVariant({dataDir,freecadCmd,parts,run=execute}){
 const root=await mkdtemp(join(dataDir,'uploads','assembly-'));
 try{
  const manifestPath=join(root,'manifest.json'),outputPath=join(root,'candidate.step'),receiptPath=join(root,'receipt.json');
  const manifest=[];
  for(const part of parts){
   const path=join(root,part.role+'.step');await writeFile(path,part.bytes);
   manifest.push({role:part.role,path,sha256:part.sha256});
  }
  await writeFile(manifestPath,JSON.stringify(manifest));
  await run(freecadCmd,[worker,manifestPath,outputPath,receiptPath],{timeout:90000,windowsHide:true,maxBuffer:1024*1024});
  const receipt=JSON.parse(await readFile(receiptPath,'utf8'));
  const qualification=validateAssemblyReceipt(receipt);
  if(receipt.component_count!==parts.length)throw invalid('ASSEMBLY_COMPONENT_COUNT_MISMATCH',422);
  if((await stat(outputPath)).size>20_000_000)throw invalid('ASSEMBLY_OUTPUT_TOO_LARGE',413);
  const step=await readFile(outputPath);
  if(!step.subarray(0,128).toString('utf8').trimStart().startsWith('ISO-10303-21;'))throw invalid('ASSEMBLY_OUTPUT_INVALID',422);
  return {ok:true,...qualification,components:parts.map(({role,filename,sha256})=>({role,filename,sha256})),receipt,sha256:hash(step),filename:'vaea-development-candidate.step',contentBase64:step.toString('base64')};
 }finally{await rm(root,{recursive:true,force:true});}
}
