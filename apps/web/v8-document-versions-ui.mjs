/** V8-native STEP/XLSX upload and immutable revision history UI. */
export function mountV8DocumentVersions(host,{fetchImpl=globalThis.fetch,confirmImpl=globalThis.confirm}={}){
 if(!host)return null;
 const doc=host.ownerDocument;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const root=el('section','panel v8-document-versions');
 root.style.cssText='padding:16px;margin:16px 0';
 const heading=el('h3','','Engineering source files · revision history');
 const description=el('p','subtitle','Upload STEP/STP CAD sources and XLSX engineering workbooks. Every upload is stored as a separate immutable version; previous versions remain downloadable. STEP geometry parsing and XLSX cell mapping into Ply Book/BOM are separate qualification steps; activating a source selects its revision but does not claim geometry or workbook data has been imported.');
 const form=el('div','v8-document-upload');form.style.cssText='display:flex;flex-wrap:wrap;gap:10px;align-items:center';
 const picker=el('input','');picker.type='file';picker.accept='.step,.stp,.xlsx';picker.multiple=true;
 const upload=el('button','', 'Upload selected files');upload.type='button';
 const status=el('p','subtitle','No upload selected.');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const list=el('div','v8-document-history');list.style.cssText='display:grid;gap:10px;margin-top:12px';
 form.append(picker,upload);root.append(heading,description,form,status,list);host.append(root);
 const request=async(path,options={})=>{
  const response=await fetchImpl(path,{credentials:'same-origin',cache:'no-store',...options});
  const type=response.headers.get('content-type')||'';
  if(!response.ok){let message='Request failed ('+response.status+')';try{message=(await response.json()).error?.message||message}catch{}throw Error(message)}
  return type.includes('application/json')?response.json():response;
 };
 const toBase64=file=>new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onerror=()=>reject(Error('FILE_READ_FAILED'));
  reader.onload=()=>{const value=String(reader.result||'');const comma=value.indexOf(',');resolve(value.slice(comma+1))};
  reader.readAsDataURL(file);
 });
 const post=body=>request('/api/v8/document-versions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 async function refresh(){
  list.replaceChildren();
  const result=await request('/api/v8/document-versions');
  const documents=result.data?.documents||[];
  if(!documents.length){list.append(el('p','subtitle','No engineering source files uploaded yet.'));return}
  for(const item of documents){
   const card=el('article','v8-document-card');card.style.cssText='border:1px solid var(--border, #8886);border-radius:12px;padding:12px;min-width:0';
   const title=el('h4','',item.name+' · '+item.kind.replaceAll('_',' '));
   const active=item.versions?.find(v=>v.versionId===item.activeVersionId);
   card.append(title,el('p','subtitle',active?'Active: '+active.version+' · '+active.sha256:'No active version selected'));
   const table=el('div','v8-document-version-list');table.style.cssText='display:grid;gap:8px';
   for(const version of item.versions||[]){
    if(version.status==='DELETED')continue;
    const row=el('div','v8-document-version-row');row.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:8px;background:var(--surface-subtle, transparent);border-radius:8px';
    const info=el('div','');info.style.cssText='min-width:220px;flex:1';
    info.append(el('strong','',version.version+(version.versionId===item.activeVersionId?' · ACTIVE':'')),
     el('p','subtitle',new Date(version.uploadedAt).toLocaleString()+' · '+version.sizeBytes+' bytes · SHA-256 '+version.sha256.slice(0,16)+'…'));
    const actions=el('div','');actions.style.cssText='display:flex;flex-wrap:wrap;gap:6px';
    const button=(label,handler)=>{const b=el('button','',label);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{await handler()}catch(e){status.textContent=e.message||'Operation failed'}finally{b.disabled=false}});actions.append(b)};
    button('Download',async()=>{
     const response=await post({action:'download',documentId:item.documentId,versionId:version.versionId});
     const blob=await response.blob();const href=URL.createObjectURL(blob);const a=el('a','');a.href=href;a.download=version.name;a.click();URL.revokeObjectURL(href);
    });
    if(version.versionId!==item.activeVersionId)button('Set active',async()=>{
     await post({action:'activate',documentId:item.documentId,versionId:version.versionId});status.textContent=version.version+' is now active.';await refresh();
    });
    if(version.versionId!==item.activeVersionId)button('Delete version',async()=>{
     const refs=version.references||[];
     if(refs.length&&!confirmImpl?.('REFERENCE WARNING: '+version.version+' is linked to engineering evidence: '+refs.join(', ')+'. The evidence records and hashes will remain, but the original source bytes will be removed. Continue to the final confirmation?'))return;
     const warning=refs.length?' The linked evidence records will remain; only the source bytes will be removed.':' The file bytes will be permanently removed.';
     if(!confirmImpl?.('FINAL CONFIRMATION: permanently delete '+version.version+'?'+warning))return;
     await request('/api/v8/document-versions',{method:'DELETE',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'delete-version',documentId:item.documentId,versionId:version.versionId,confirm:true,confirmReferenced:refs.length>0})});
     status.textContent=version.version+' deleted; audit metadata retained.';await refresh();
    });
    row.append(info,actions);table.append(row);
   }
   const deleteAll=el('button','', 'Delete entire document history');deleteAll.type='button';
   deleteAll.addEventListener('click',async()=>{
    const refs=(item.versions||[]).flatMap(v=>(v.references||[]).map(ref=>v.version+': '+ref));
    if(refs.length&&!confirmImpl?.('REFERENCE WARNING: this document is linked to engineering evidence: '+refs.join(', ')+'. The evidence records and hashes will remain, but every original source file will be removed. Continue to the final confirmation?'))return;
    const warning=refs.length?' Linked evidence records will remain; all source bytes will be removed.':' All source file bytes will be permanently removed.';
    if(!confirmImpl?.('FINAL CONFIRMATION: permanently delete every stored version of '+item.name+'?'+warning))return;
    deleteAll.disabled=true;
    try{await request('/api/v8/document-versions',{method:'DELETE',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({action:'delete-document',documentId:item.documentId,confirm:true,confirmReferenced:refs.length>0})});
     status.textContent='Document history deleted; audit metadata retained.';await refresh();
    }catch(e){status.textContent=e.message||'Delete failed'}finally{deleteAll.disabled=false}
   });
   card.append(table,deleteAll);list.append(card);
  }
 }
 upload.addEventListener('click',async()=>{
  const files=[...(picker.files||[])];if(!files.length){status.textContent='Choose one or more .STEP, .STP or .XLSX files first.';return}
  upload.disabled=true;
  try{
   for(const file of files){
    const base64=await toBase64(file);
    const known=(await request('/api/v8/document-versions')).data.documents.find(d=>d.name.toLowerCase()===file.name.toLowerCase());
    await post({action:'upload',documentId:known?.documentId||null,file:{name:file.name,mimeType:file.type,base64}});
    status.textContent='Uploaded '+file.name+' as a new immutable version.';
   }
   picker.value='';await refresh();
  }catch(e){status.textContent=e.message||'Upload failed'}finally{upload.disabled=false}
 });
 refresh().catch(e=>{status.textContent=e.message||'Document history unavailable'});
 return ()=>root.remove();
}
