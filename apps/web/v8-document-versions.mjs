/** Immutable V8 Product Engineering source-file version rules. */
const MAX_STEP_BYTES=20*1024*1024;
const MAX_XLSX_BYTES=10*1024*1024;
const SAFE_NAME=/^[A-Za-z0-9][A-Za-z0-9._ -]{0,159}$/;
const SHA256=/^[a-f0-9]{64}$/;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);

function decodeBase64(value){
 if(typeof value!=='string'||!value.length||value.length%4!==0
  ||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(value))
  throw Error('BASE64_INVALID');
 let binary;
 try{binary=atob(value)}catch{throw Error('BASE64_INVALID')}
 const bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes;
}
async function sha256(bytes){
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
  .map(v=>v.toString(16).padStart(2,'0')).join('');
}
function fileKind(name){
 const ext=name.slice(name.lastIndexOf('.')).toLowerCase();
 if(ext==='.step'||ext==='.stp')return {kind:'CAD_STEP',extension:ext,maxBytes:MAX_STEP_BYTES};
 if(ext==='.xlsx')return {kind:'ENGINEERING_WORKBOOK',extension:ext,maxBytes:MAX_XLSX_BYTES};
 throw Error('FILE_TYPE_NOT_ALLOWED');
}

export async function validateV8EngineeringDocument(file){
 if(!record(file)||typeof file.name!=='string'||!SAFE_NAME.test(file.name.trim()))throw Error('FILE_NAME_INVALID');
 const name=file.name.trim();
 const type=fileKind(name);
 if(typeof file.base64!=='string'||file.base64.length>Math.ceil(type.maxBytes/3)*4+4)throw Error('FILE_TOO_LARGE');
 const bytes=decodeBase64(file.base64);
 if(bytes.byteLength<8||bytes.byteLength>type.maxBytes)throw Error('FILE_TOO_LARGE');
 if(type.kind==='CAD_STEP'){
  let source;
  try{source=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw Error('STEP_ENCODING_INVALID')}
  if(!/^ISO-10303-21\s*;/i.test(source.trimStart())||!/END-ISO-10303-21\s*;\s*$/i.test(source.trim()))
   throw Error('STEP_HEADER_INVALID');
  return Object.freeze({name,kind:type.kind,extension:type.extension,sizeBytes:bytes.byteLength,
   sha256:await sha256(bytes),bytes,geometryQualification:'NOT_PARSED',
   sourceBoundary:'STEP source captured and hashed; geometry is not active until supported CAD parsing and engineering qualification pass.'});
 }
 // XLSX is an OOXML ZIP package. Check the ZIP signature and workbook part name;
 // do not trust the browser-provided MIME type or extension alone.
 const signature=bytes[0]===0x50&&bytes[1]===0x4b&&bytes[2]===0x03&&bytes[3]===0x04;
 const ascii=new TextDecoder('latin1').decode(bytes);
 if(!signature||!ascii.includes('xl/workbook.xml')||!ascii.includes('[Content_Types].xml'))
  throw Error('XLSX_PACKAGE_INVALID');
 return Object.freeze({name,kind:type.kind,extension:type.extension,sizeBytes:bytes.byteLength,
  sha256:await sha256(bytes),bytes,workbookImport:'SOURCE_FILE_CAPTURED',
  sourceBoundary:'Workbook bytes are retained as an immutable source; mapped engineering values require workbook schema validation before admission.'});
}

export function nextV8DocumentVersion(existing,version){
 if(!Array.isArray(existing)||!record(version)||!/^v[0-9a-f-]{8,64}$/i.test(version.versionId||'')
  ||!SHA256.test(version.sha256||'')||typeof version.objectKey!=='string'||!version.objectKey)
  throw Error('DOCUMENT_VERSION_INVALID');
 const number=existing.reduce((max,item)=>Math.max(max,Number(item.versionNumber)||0),0)+1;
 return Object.freeze({...version,version:'V'+number,versionNumber:number,status:'RETAINED',
  references:Array.isArray(version.references)?[...version.references]:[]});
}

export function canDeleteV8DocumentVersion(version){
 if(!record(version))return {allowed:false,reason:'VERSION_NOT_FOUND'};
 if(version.status==='ACTIVE')return {allowed:false,reason:'ACTIVE_VERSION_MUST_BE_DEACTIVATED'};
 if(Array.isArray(version.references)&&version.references.length)
  return {allowed:false,reason:'VERSION_REFERENCED_BY_ENGINEERING_EVIDENCE'};
 if(version.status==='DELETED')return {allowed:false,reason:'VERSION_ALREADY_DELETED'};
 return {allowed:true,reason:null};
}
