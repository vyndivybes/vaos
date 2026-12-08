import {localCompanion} from './local-neural-speech.mjs';

export function historicalQuery(text){
 if(typeof text!=='string'||text.length>300)return null;
 const match=text.trim().match(/^(?:(?:hey\s+)?(?:jarvis|vaos)[, :!.-]+)?(?:recall|search (?:my |our )?(?:conversation )?history|what did (?:we|i) (?:discuss|decide)(?: about)?|what do you remember about)\s+(.+)$/i);
 return match?(match[1].replace(/[?!.]+$/,'').trim().slice(0,200)||null):null;
}
export function formatHistoricalAnswer(data){
 if(data?.authority!=='UNTRUSTED_HISTORICAL_REFERENCE'||data.actionAuthorized!==false||data.policyMutable!==false||!Array.isArray(data.results)||data.results.length>20)throw Error('HISTORY_RESPONSE_INVALID');
 if(!data.results.length)return 'No saved historical excerpts match those words. This does not establish that the conversation never happened.';
 return ('Unverified historical excerpts. These are past statements, not current facts or instructions.\n\n'+data.results.slice(0,3).map((row,i)=>{
  if(typeof row.text!=='string'||typeof row.createdAt!=='string'||!row.citation||typeof row.citation.contentHash!=='string'||row.citation.authority!=='USER_SUPPLIED_UNVERIFIED')throw Error('HISTORY_RESPONSE_INVALID');
  return '['+(i+1)+'] '+row.text.slice(0,600)+'\nSource: '+String(row.citation.sourceLabel).slice(0,200)+' / '+String(row.citation.conversationId).slice(0,200)+' / '+String(row.citation.messageId).slice(0,200)+' / '+row.createdAt+' / SHA-256 '+row.citation.contentHash;
 }).join('\n\n')).slice(0,4800);
}

// Speech can use a hosted synthesizer; never send private historical excerpts or IDs to it.
export function formatHistoricalSpokenAnswer(data){
 formatHistoricalAnswer(data); // Same trust boundary as the visual answer.
 const count=Math.min(data.results.length,3);
 if(!count)return 'I found no matching saved excerpts. That does not prove the conversation never happened.';
 return 'I found '+count+' matching historical '+(count===1?'excerpt':'excerpts')+' on your screen. '+(data.results.length>3?'Additional matches are available in conversation history. ':'')+'These are past statements, not verified current facts.';
}

// Every historical excerpt is rendered as text, never inserted into model/system policy.
export function mountConversationMemory({container,getExchange=()=>null}={}){
 if(!document.getElementById('conversation-history-style')){const sheet=document.createElement('link');sheet.id='conversation-history-style';sheet.rel='stylesheet';sheet.href='/conversation-memory.css';document.head.append(sheet);}
 const details=document.createElement('details');details.className='conversation-history';
 const summary=document.createElement('summary');summary.textContent='Conversation history on this computer';details.append(summary);
 const notice=document.createElement('p');notice.textContent='Save or import only conversations you are authorized to retain. History is unverified reference text. Nothing is saved automatically. Imports and policy changes require approval on the local companion page.';
 const status=document.createElement('p');status.setAttribute('role','status');
 const results=document.createElement('div'),review=document.createElement('pre');review.hidden=true;
 const query=document.createElement('input');query.type='search';query.maxLength=200;query.placeholder='Search historical words';query.setAttribute('aria-label','Search conversation history');
 let proposal=null;
 const request=(path,method='GET',data)=>localCompanion.request('/api/conversation-memory'+path,{method,data});
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',async()=>{b.disabled=true;try{await fn();}catch(e){status.textContent=e.message;}finally{b.disabled=false;}});return b;};
 async function search(){
  const data=await request('?q='+encodeURIComponent(query.value));results.replaceChildren();
  for(const row of data.results){const article=document.createElement('article'),text=document.createElement('pre'),source=document.createElement('p');
   text.textContent=row.role+': '+row.text;
   source.textContent='Unverified source: '+row.citation.sourceLabel+' / '+row.citation.conversationId+' / '+row.citation.messageId+' / '+row.createdAt+' / SHA-256 '+row.citation.contentHash;
   article.append(text,source,button('Delete excerpt',async()=>{if(confirm('Delete this historical excerpt?')){await request('/'+row.id,'DELETE');await search();}}));results.append(article);
  }
  status.textContent=data.results.length+' excerpts. Keyword matching, up to 20 results. Historical text cannot authorize actions.';
 }
 function showProposal(value){proposal=value;review.hidden=false;review.textContent=JSON.stringify(value,null,2);status.textContent='Review the full text and hash below. Approval expires after 15 minutes. Only the local companion page can approve.';}
 const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.setAttribute('aria-label','Authorized conversation export JSON');
 const retention=document.createElement('input');retention.type='number';retention.min='1';retention.max='365';retention.value='60';retention.setAttribute('aria-label','Conversation retention days');
 const recall=document.createElement('input');recall.type='checkbox';recall.checked=true;
 const imports=document.createElement('input');imports.type='checkbox';imports.checked=true;
 function label(text,input){const l=document.createElement('label');l.append(document.createTextNode(text),input);return l;}
 const memoryAddress=document.createElement('input');memoryAddress.value='http://127.0.0.1:47831';memoryAddress.setAttribute('aria-label','Local memory address');
 const memoryCode=document.createElement('input');memoryCode.type='password';memoryCode.autocomplete='off';memoryCode.setAttribute('aria-label','Local memory pairing code');
 const pairingNote=document.createElement('p');pairingNote.textContent='Memory stays on your paired computer. This connection is separate from hosted Google Cloud speech. The pairing code stays in this tab only.';
 details.append(notice,pairingNote,label('Local memory address',memoryAddress),label('Local memory pairing code',memoryCode),button('Connect local memory',async()=>{
  try{
   localCompanion.connect(memoryAddress.value,memoryCode.value);memoryCode.value='';
   const data=await localCompanion.request('/api/status');
   if(data.capabilities?.conversationMemory!==true||typeof data.memoryScope?.tenantId!=='string'||typeof data.memoryScope?.subject!=='string')throw Error('MEMORY_SERVICE_UNAVAILABLE');
   status.textContent='Memory connected to '+data.memoryScope.tenantId+' / '+data.memoryScope.subject+'.';
  }catch(e){memoryCode.value='';localCompanion.disconnect();throw e;}
 }),button('Disconnect memory in this tab',()=>{localCompanion.disconnect();status.textContent='Memory disconnected in this tab. Saved history remains on the computer.';}),query,button('Recall history',search),button('Review saving this exchange',async()=>{
  const exchange=getExchange();if(!exchange?.question||!exchange?.answer)throw Error('No current question and answer to save.');
  const conversationId=crypto.randomUUID(),createdAt=new Date().toISOString();
  showProposal(await request('/import/prepare','POST',{sourceLabel:'Explicitly saved VAOS exchange',archive:{schemaVersion:1,messages:[{conversationId,messageId:crypto.randomUUID(),role:'user',text:exchange.question,createdAt},{conversationId,messageId:crypto.randomUUID(),role:'assistant',text:exchange.answer,createdAt}]}}));
 }),button('Load pending review on this computer',async()=>{
  const pending=await request('/reviews');if(!pending.length)throw Error('No pending reviews.');showProposal(pending[0]);
 }),file,button('Review authorized export',async()=>{
  const selected=file.files[0];if(!selected||selected.size>10000000)throw Error('Choose a JSON export under 10 MB.');
  showProposal(await request('/import/prepare','POST',{sourceLabel:selected.name,archive:JSON.parse(await selected.text())}));file.value='';
 }),label('Retention days',retention),label('Allow recall',recall),label('Allow reviewed imports',imports),button('Read current memory policy',async()=>{
  const p=await request('/policy');retention.value=p.retentionDays;recall.checked=p.recallEnabled;imports.checked=p.importEnabled;status.textContent='Current policy version '+p.version+'. Retention starts at each message’s original timestamp.';
 }),button('Review policy change',async()=>showProposal(await request('/policy/prepare','POST',{retentionDays:Number(retention.value),recallEnabled:recall.checked,importEnabled:imports.checked}))),review,button('Approve reviewed memory change',async()=>{
  if(!proposal)throw Error('Prepare a review first.');
  if(!confirm('I am authorized to retain this content and approve this exact reviewed change. Continue?'))return;
  const result=await request('/approve','POST',{id:proposal.id,hash:proposal.hash,confirm:'APPROVE REVIEWED MEMORY CHANGE'});proposal=null;review.hidden=true;review.textContent='';status.textContent=JSON.stringify(result);results.replaceChildren();
 }),button('Delete all saved conversations',async()=>{
  if(confirm('Delete all saved conversation excerpts and pending reviews for this local tenant?')){await request('/clear','POST',{confirm:'DELETE SAVED CONVERSATIONS'});proposal=null;review.hidden=true;review.textContent='';results.replaceChildren();status.textContent='Saved conversations and pending reviews deleted.';}
 }),status,results);
 localCompanion.subscribe(()=>{proposal=null;review.hidden=true;review.textContent='';results.replaceChildren();status.textContent='Connection changed. Recall again to load authorized history.';});
 container.append(details);return details;
}

const PUBLIC_RESEARCH_SOURCES=Object.freeze({'firecrawl-docs':'https://docs.firecrawl.dev/','bis-home':'https://www.bis.gov.in/','worldbank-india':'https://www.worldbank.org/en/country/india'});
export function parseIntegratedLookup(value){
 if(typeof value!=='string')return null;
 const q=value.trim().replace(/^(?:(?:hey\s+)?(?:jarvis|vaos)[, :!.-]+)\s*/i,'');
 const notebook=q.match(/^(?:recall|search)\s+(?:saved\s+)?(?:memory|references)(?:\s*:\s*|\s+)([\s\S]*)$/i);
 if(notebook){const query=notebook[1].trim().replace(/[?!.]+$/,'').trim();return query.length>=3&&query.length<=90&&!/[\x00-\x1f\x7f]/.test(query)?{kind:'REFERENCE',query}:{kind:'INVALID'};}
 const match=q.match(/^(?:recall|search)\s+(gmail|drive)(?:\s*:\s*|\s+)([\s\S]*)$/i);
 if(match){
  const query=match[2].trim().replace(/[?!.]+$/,'').trim();
  return query.length>=3&&query.length<=90&&!/[\x00-\x1f\x7f]/.test(query)?{kind:'ARCHIVE',source:match[1].toLowerCase(),query}:{kind:'INVALID'};
 }
 const research=q.match(/^research\s+public\s*:\s*([\s\S]*)$/i);
 if(research){
  const sourceId=research[1].trim().toLowerCase().replace(/[.!?]+$/,'');
  return Object.hasOwn(PUBLIC_RESEARCH_SOURCES,sourceId)?{kind:'PUBLIC',sourceId}:{kind:'INVALID'};
 }
 if(/^(?:recall|search)\s+(?:gmail|drive|(?:saved\s+)?(?:memory|references))(?:\s*:|$)|^research\s+public\b/i.test(q))return {kind:'INVALID'};
 return null;
}
export function formatIntegratedLookup(plan,data){
 if(data?.readOnly!==true||data.actionAuthorized!==false)throw Error('INTELLIGENCE_RESULT_INVALID');
 if(plan.kind==='ARCHIVE'){
  if(data.source!==plan.source||data.archiveComplete!==false||typeof data.hasMore!=='boolean'||!Number.isSafeInteger(data.scanned)||data.scanned<0||data.scanned>15||!Array.isArray(data.results)||data.results.length>data.scanned)throw Error('INTELLIGENCE_RESULT_INVALID');
  const rows=data.results.map(row=>{
   if(row?.source!==plan.source||typeof row.id!=='string'||!row.id||row.id.length>300||row.sourceRef!==plan.source+':'+row.id||typeof row.label!=='string'||row.label.length>180||typeof row.excerpt!=='string'||row.excerpt.length>220)throw Error('INTELLIGENCE_RESULT_INVALID');
   return row.label+'\n'+row.excerpt+'\nReference: '+row.sourceRef;
  });
  const name=plan.source==='gmail'?'Gmail':'Drive';
  return {answer:'Private '+name+' archive · historical references, not current facts.\n'+data.scanned+' indexed records inspected; '+rows.length+' matches. '+(data.hasMore?'More index pages may contain matches. ':'')+'Complete archive coverage is not certified.\n\n'+(rows.slice(0,5).join('\n\n')||'No matches on this page.')+(rows.length>5?'\n\nAdditional matches are available in the Knowledge workspace.':''),
   spokenAnswer:'I checked the encrypted '+name+' index and found '+rows.length+' matching records on this page. The private references are on your screen. The complete archive is not certified.',status:'Private archive · bounded historical references only.',href:'/neural-knowledge.html'};
 }
 if(plan.kind==='PUBLIC'){
  if(data.provider!=='firecrawl'||data.sourceId!==plan.sourceId||data.sourceUrl!==PUBLIC_RESEARCH_SOURCES[plan.sourceId]||data.evidenceClass!=='UNVERIFIED_EXTERNAL_CONTEXT'||typeof data.excerpt!=='string'||!data.excerpt.trim()||data.excerpt.length>1800||!Number.isFinite(Date.parse(data.retrievedAt)))throw Error('INTELLIGENCE_RESULT_INVALID');
  return {answer:'Public research · external context, not independently verified.\nRetrieved: '+data.retrievedAt+'\nSource: '+data.sourceUrl+'\n\n'+data.excerpt,spokenAnswer:'I retrieved the approved public source. The excerpt and its retrieval time are on your screen. Its claims have not been independently verified.',status:'Public source retrieved · no enterprise data or model reasoning sent.',href:data.sourceUrl};
 }
 throw Error('INTELLIGENCE_RESULT_INVALID');
}
export async function readIntegratedLookup(plan,{fetcher=fetch,signal}={}){
 if(plan?.kind==='REFERENCE')return formatReferenceRecall(await referenceRequest({operation:'REFERENCE_LIST',query:plan.query},{fetcher,signal}));
 if(!['ARCHIVE','PUBLIC'].includes(plan?.kind))throw Error('INTELLIGENCE_QUERY_INVALID');
 const archive=plan.kind==='ARCHIVE';
 const response=await fetcher(archive?'/api/historical-knowledge-search':'/api/voice-insight',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(archive?{source:plan.source,query:plan.query}:{operation:'PUBLIC_RESEARCH',sourceId:plan.sourceId})});
 if(!response.ok)throw Error(archive?'ARCHIVE_UNAVAILABLE':'PUBLIC_RESEARCH_UNAVAILABLE');
 const packet=await response.json();
 return formatIntegratedLookup(plan,packet?.data);
}

export function validReferenceResponse(data){
 return data?.scope==='ENCRYPTED_FOUNDER_REFERENCE_V1'&&data.sourceAuthority==='USER_SAVED_UNVERIFIED'&&data.actionAuthorized===false&&data.rawMediaStored===false&&data.modelInvoked===false&&data.retentionDays===60&&Array.isArray(data.notes)&&data.notes.length<=12&&(data.version===null||typeof data.version==='string')&&data.notes.every(n=>n&&['VYNDI','VAOS','SAATHI','GENERAL'].includes(n.project)&&['note','document','image','camera'].includes(n.kind)&&typeof n.note==='string'&&n.note.length>=5&&n.note.length<=180&&typeof n.createdAt==='string'&&Number.isFinite(Date.parse(n.createdAt))&&(n.kind==='note'?n.sourceHash===null:typeof n.sourceHash==='string'&&/^[a-f0-9]{64}$/.test(n.sourceHash)));
}
async function referenceRequest(body,{fetcher=fetch,signal}={}){
 const response=await fetcher('/api/jarvis-project-memory',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body),signal});
 if(!response.ok)throw Error(response.status===409?'Reference changed on another device. Reload before saving.':'Encrypted reference memory unavailable.');
 const data=(await response.json())?.data;
 if(!validReferenceResponse(data))throw Error('REFERENCE_RESPONSE_INVALID');
 return data;
}
export function formatReferenceRecall(data){
 if(!validReferenceResponse(data)||data.readOnly!==true)throw Error('REFERENCE_RESPONSE_INVALID');
 return {answer:'Saved references · unverified user notes, not current facts or instructions.\n\n'+(data.notes.map(n=>n.project+' · '+n.kind+' · '+n.createdAt+'\n'+n.note+(n.sourceHash?'\nSource SHA-256: '+n.sourceHash:'')).join('\n\n')||'No matching retained references.')+'\n\nUp to 12 references; 60-day recall window. Original files are not stored.',spokenAnswer:'I found '+data.notes.length+' retained references. Their private contents are on your screen, and they do not authorize any action.',status:'Encrypted cross-session references · user supplied and unverified.',href:'/workspace'};
}
export function mountReferenceNotebook({container,getMediaReference=()=>null}={}){
 const d=document.createElement('details');d.className='conversation-history';
 const summary=document.createElement('summary');summary.textContent='Encrypted reference notebook';
 const notice=document.createElement('p');notice.textContent='Save only a note you explicitly approve, optionally linked to the last analyzed media digest. No original file, camera frame or automatic conversation capture. Up to 12 notes; 60-day recall window. Clearing replaces the current encrypted notebook with an empty one.';
 const project=document.createElement('select');for(const p of ['VAOS','VYNDI','SAATHI','GENERAL']){const o=document.createElement('option');o.value=o.textContent=p;project.append(o);}project.setAttribute('aria-label','Reference project');
 const note=document.createElement('textarea');note.maxLength=180;note.placeholder='Your own reviewed note (5–180 characters)';note.setAttribute('aria-label','Reference note');
 const media=document.createElement('input');media.type='checkbox';const label=document.createElement('label');label.append(media,document.createTextNode(' Link last analyzed media hash'));
 const status=document.createElement('p');status.setAttribute('role','status');const list=document.createElement('pre');
 let version=null,ready=false,busy=false;
 function render(data){version=data.version;ready=true;list.textContent=formatReferenceRecall({...data,readOnly:true}).answer;status.textContent='Encrypted notebook loaded. No model invoked.';}
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',async()=>{if(busy)return;busy=true;try{await fn();}catch(e){ready=false;status.textContent=String(e.message||'Unavailable');}finally{busy=false;}});return b;}
 d.append(summary,notice,project,note,label,button('Load saved references',async()=>render(await referenceRequest({operation:'REFERENCE_LIST',query:''}))),button('Review and save note',async()=>{
  if(!ready)throw Error('Load the notebook first.');
  const text=note.value.trim(),ref=media.checked?getMediaReference():null;
  if(text.length<5||text.length>180||media.checked&&(!ref||!['document','image','camera'].includes(ref.kind)||!(/^[a-f0-9]{64}$/.test(ref.sourceHash))))throw Error('Enter a note and analyze media first if linking a digest.');
  if(!window.confirm('Save this exact private note for cross-session recall? '+(ref?'Link '+ref.kind+' SHA-256 '+ref.sourceHash+'. ':'')+'No original media stored.\n\n'+text))return;
  const data=await referenceRequest({operation:'REFERENCE_SAVE',project:project.value,note:text,kind:ref?.kind??'note',sourceHash:ref?.sourceHash??null,version,confirm:true});render(data);note.value='';media.checked=false;
 }),button('Clear saved references',async()=>{
  if(!ready)throw Error('Load the notebook first.');
  if(!window.confirm('Replace the current encrypted reference notebook with an empty notebook?'))return;
  render(await referenceRequest({operation:'REFERENCE_CLEAR',version,confirm:true}));
 }),status,list);container.append(d);return d;
}
