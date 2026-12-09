import {createCameraSession} from './live-sense.mjs';

// The media-analysis consent does not authorize sending its result to another provider.
export function formatInlineMediaReadback(kind,text,sourceHash=null){
 if(!['document','image','camera'].includes(kind)||typeof text!=='string'||!text.trim()||text.length>24000)throw Error('MEDIA_RESULT_INVALID');
 const label={document:'document',image:'image',camera:'camera snapshot'}[kind];
 if(sourceHash!==null&&(typeof sourceHash!=='string'||!(/^[a-f0-9]{64}$/.test(sourceHash))))throw Error('MEDIA_RESULT_INVALID');
 return Object.freeze({answer:text,...(sourceHash?{reference:Object.freeze({kind,sourceHash})}:{}),spokenAnswer:'I have completed the '+label+' analysis. The findings and source evidence are on your screen. They are unverified and do not authorize any business or engineering change.'});
}

// No capture, upload, or model call at initialization. All submissions are
// explicit, bounded, same-origin and read-only; this is not release authority.
export function mountInlineJarvisMedia(root,{canOpen=()=>true,beforeOpen=()=>{},onChange=()=>{},onStatus=()=>{},onResult=()=>{}}={}){
 const $=id=>root.querySelector('#'+id);
 const attach=$('vaos-media-attach'),toggle=$('vaos-media-camera'),picker=$('vaos-media-file'),
  panel=$('vaos-media-preview'),video=$('vaos-media-video'),label=$('vaos-media-label'),
  excerpt=$('vaos-media-excerpt'),remove=$('vaos-media-clear');
 if(!attach||!toggle||!picker||!panel||!video||!label||!excerpt||!remove)return null;
 const camera=createCameraSession({mediaDevices:globalThis.navigator?.mediaDevices,video});
 let mode=null,file=null,converted=null,generation=0,running=false,pending=null;
 const sync=()=>{
  panel.hidden=!mode;video.hidden=mode!=='camera';
  toggle.setAttribute('aria-pressed',String(mode==='camera'));
  toggle.textContent=mode==='camera'?'Stop camera':'Camera';
  label.textContent=mode==='camera'?'Local preview — Send authorizes one snapshot.':file?.name||'';
  excerpt.hidden=!converted;excerpt.textContent=converted?.text||'';
  onChange();
 };
 function clear(){
  generation++;pending?.abort();pending=null;camera.stop();mode=null;file=null;converted=null;running=false;picker.value='';sync();
 }
 const current=token=>token===generation&&document.visibilityState!=='hidden';
 async function capability(signal){
  const response=await fetch('/api/jarvis-multimodal',{credentials:'same-origin',cache:'no-store',signal});
  const body=await response.json();
  if(!response.ok||body.data?.enabled!==true||body.data.writeAuthorized!==false||body.data.noPersistence!==true)
   throw Error('Media analysis unavailable for this session.');
 }
 async function request(operation,payload,signal){
  const response=await fetch('/api/jarvis-multimodal',{method:'POST',credentials:'same-origin',
   headers:{'Content-Type':'application/json'},signal,body:JSON.stringify({operation,confirm:true,...payload})});
  const body=await response.json();const data=body.data;
  if(!response.ok||!data||data.actionAuthorized!==false||data.stored!==false||data.sourceAuthority!=='USER_UPLOADED_UNVERIFIED')
   throw Error('Source analysis failed or its read-only authority could not be verified.');
  return data;
 }
 async function sha(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');}
 function base64(bytes){let raw='';for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(raw);}
 async function imagePayload(source){
  const im=await createImageBitmap(source);
  try{
   if(!im.width||!im.height||im.width*im.height>60000000)throw Error('Image dimensions not suitable.');
   const scale=Math.min(1,760/Math.max(im.width,im.height)),canvas=document.createElement('canvas');
   canvas.width=Math.max(1,Math.floor(im.width*scale));canvas.height=Math.max(1,Math.floor(im.height*scale));
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image preview unavailable.');
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
   let quality=.8,image=canvas.toDataURL('image/jpeg',quality);
   while(image.length>600000&&quality>.3){quality-=.1;image=canvas.toDataURL('image/jpeg',quality);}
   if(image.length>600000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(image))throw Error('Image too large after compression.');
   return image;
  }finally{im.close?.();}
 }
 attach.addEventListener('click',()=>{if(canOpen()&&!running)picker.click();});
 picker.addEventListener('change',()=>{
  const chosen=picker.files?.[0];if(!chosen||!canOpen()||running){picker.value='';return;}
  const doc=/\.(pdf|docx|pptx)$/i.test(chosen.name),image=/\.(jpg|jpeg|png|webp)$/i.test(chosen.name);
  if((!doc&&!image)||chosen.size<1||chosen.size>(doc?1000000:18000000)){
   picker.value='';onStatus('Select a PDF, DOCX or PPTX up to 1 MB, or a supported image up to 18 MB.');return;
  }
  beforeOpen();clear();mode='file';file=chosen;sync();
  onStatus('Source selected locally. Nothing sent until you select Send and confirm.');
 });
 toggle.addEventListener('click',async()=>{
  if(mode==='camera'){clear();onStatus('Camera stopped.');return;}
  if(!canOpen()||running)return;
  beforeOpen();clear();mode='camera';running=true;const token=generation,abort=new AbortController();pending=abort;sync();
  try{
   await capability(abort.signal);if(!current(token))return;
   if(!await camera.start()||!current(token)){if(current(token))clear();return;}
   onStatus('Local camera ready. Type a question and select Send to approve one snapshot.');
  }catch{if(current(token)){clear();onStatus('Camera or media capability unavailable. Check permissions.');}}
  finally{if(current(token)){running=false;pending=null;sync();}}
 });
 remove.addEventListener('click',()=>{clear();onStatus('Source cleared. Camera off.');});
 async function submit(raw){
  if(!mode||running)return;
  const question=String(raw||'').trim()||'Describe the visible or written evidence without guessing.';
  if(question.length<5||question.length>300){onStatus('Enter a question of 5–300 characters.');return;}
  const token=generation,abort=new AbortController();pending=abort;running=true;sync();
  try{
   await capability(abort.signal);if(!current(token))return;
   if(mode==='file'&&/\.(pdf|docx|pptx)$/i.test(file.name)){
    if(!converted){
     if(!window.confirm('Send this document to Workers AI for bounded text extraction? VAOS does not store the file.'))return;
     const bytes=new Uint8Array(await file.arrayBuffer()),expected=await sha(bytes);if(!current(token))return;
     const data=await request('CONVERT_DOCUMENT',{name:file.name,base64:base64(bytes)},abort.signal);if(!current(token))return;
     if(typeof data.text!=='string'||data.text.length>12000||data.provenance?.fileSha256!==expected||
       data.provenance?.excerptSha256!==await sha(new TextEncoder().encode(data.text)))throw Error('Document provenance mismatch.');
     if(!current(token))return;
     converted={text:data.text,source:{name:data.name,fileSha256:expected,excerptSha256:data.provenance.excerptSha256}};
     sync();onStatus('Review the unverified extracted text against the original. Select Send again to ask about it.');return;
    }
    if(!window.confirm('Send the displayed extracted text and question for read-only analysis?'))return;
    const data=await request('ANSWER_DOCUMENT',{text:converted.text,source:converted.source,question},abort.signal);
    if(!current(token))return;
    if(data.provenance?.excerptSha256!==converted.source.excerptSha256||typeof data.answer!=='string')throw Error('Excerpt provenance mismatch.');
    const evidence=Array.isArray(data.evidence)?data.evidence.filter(x=>Number.isInteger(x.line)&&typeof x.text==='string').slice(0,5):[];
    onResult(formatInlineMediaReadback('document',data.answer+'\n\nUnverified excerpt SHA-256: '+data.provenance.excerptSha256+(evidence.length?'\n'+evidence.map(x=>'Line '+x.line+': '+x.text).join('\n'):''),data.provenance.excerptSha256));
   }else{
    if(!window.confirm(mode==='camera'?'Send ONE camera snapshot to Workers AI for read-only interpretation?':'Send this selected image to Workers AI for read-only interpretation?'))return;
    const image=mode==='camera'?camera.capture():await imagePayload(file);
    const expected=await sha(Uint8Array.from(atob(image.split(',')[1]),c=>c.charCodeAt(0)));if(!current(token))return;
    const data=await request('ANALYZE_IMAGE',{image,question},abort.signal);if(!current(token))return;
    if(data.provenance?.imageSha256!==expected||typeof data.answer!=='string')throw Error('Image provenance mismatch.');
    onResult(formatInlineMediaReadback(mode==='camera'?'camera':'image',data.answer+'\n\nAnalyzed image SHA-256: '+expected,expected));
   }
   onStatus('Read-only, unverified source analysis. No engineering approval or business change.');
  }catch{if(current(token))onStatus('Source analysis unavailable or provenance could not be verified.');}
  finally{if(current(token)){pending=null;running=false;sync();}}
 }
 return Object.freeze({active:()=>mode!==null,busy:()=>running,clear,submit});
}
