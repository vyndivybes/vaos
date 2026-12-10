/** Founder-only read and local review surface; no release or financial posting. */
import {readPlyThread,reviewCureEvidence,calculateSerialEconomics} from './factory-ply-to-pnl.mjs';
import {simulateCfrpCureCycle} from './factory-twin-cure-physics.mjs';
import {verifySignedProductPassport} from './factory-twin-verifiable-dpp.mjs';
const el=(tag,value)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=String(value);return n};
const display=x=>x===null||x===undefined?'HOLD / unavailable':String(x);
export async function requestScenarioPassport(frame,{fetcher=fetch}={}){
 if(frame?.sourceMode!=='SCENARIO'||!/^DEMO-F[0-9]{3}$/.test(frame.serial))throw Error('SCENARIO_ID_REQUIRED');
 const res=await fetcher('/api/factory-dpp-sign',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify({frameSerial:frame.serial,mode:'SCENARIO'})});
 if(!res.ok)throw Error('HTTP_'+res.status);
 const {data}=await res.json(),p=data?.passport,c=p?.claims,k=data?.publicKeyJwk;
 if(data?.sourceMode!=='SCENARIO'||data.serverSigned!==true||data.productionWriteAuthorized!==false||
 p?.status!=='SCENARIO_SIGNED_PREVIEW'||c?.tier!=='SCENARIO_SIGNED_PREVIEW'||c.identity?.frameSerial!==frame.serial||
 c.identity?.workOrder!==frame.workOrder||c.material?.prepregLot!==frame.lotId||c.complianceCertified!==false||
 c.physicalFactoryVerified!==false||c.productionWriteAuthorized!==false||k?.kty!=='EC'||k.crv!=='P-256'||Object.hasOwn(k,'d'))throw Error('PREVIEW_IDENTITY_OR_AUTHORITY_MISMATCH');
 const key=await crypto.subtle.importKey('jwk',k,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const verified=await verifySignedProductPassport(p,key);
 if(!verified.valid||verified.complianceCertified!==false)throw Error('PREVIEW_SIGNATURE_INVALID');
 return {status:'SCENARIO_SIGNED_PREVIEW',digest:p.proof.payloadSha256,keyPersistence:data.keyPersistence,signatureValid:true,issuerIndependentlyTrusted:false};
}
export function mountV3PlyThread({host,allowed=()=>false}={}){
 if(!host?.querySelector)return null;
 const form=host.querySelector('[data-thread-form]'),status=host.querySelector('[data-thread-status]'),out=host.querySelector('[data-thread-output]');
 if(!form?.elements||!status||!out)return null;
 let selected=null,epoch=0;
 const fields=form.elements;
 const report=(pairs,node)=>{const dl=el('dl');dl.className='v3-thread-facts';for(const [label,value] of pairs)dl.append(el('dt',label),el('dd',display(value)));node.append(dl)};
 function invalidate(){epoch++;selected=null;out.replaceChildren();status.textContent='Select a source and identity. No verified record loaded.'}
 form.addEventListener('input',invalidate);
 function renderFrame(frame){
  selected=frame;
  const section=el('section');section.className='v3-thread-detail';
  section.append(el('h3','Serial '+frame.serial+' · '+frame.sourceMode));
  report([['Work order',frame.workOrder],['Model',frame.model],['Prepreg lot',frame.lotId],['Location',frame.lot.location],['Shelf days remaining',frame.lot.daysToExpiry],['Recorded out-hours',frame.lot.outHours],['Recorded max out-hours',frame.lot.maxOutHours],['Material review hold',frame.lot.reviewHold],['Ply kit',frame.plyKit],['Mould',frame.mouldId],['Cure batch',frame.cureBatch],['Current stage',frame.stage],['Frame quality (source)',frame.frameQuality],['Final quality (source)',frame.finalQuality],['Source receipt',frame.sourceReceipt],['Actual job cost',null],['Actual gross margin',null]],section);
  section.append(el('h4','QA records · source-reported'));
  if(!frame.qaEvents.length)section.append(el('p','No QA events returned; not proof of release.'));
  for(const e of frame.qaEvents)section.append(el('p',[e.gate,e.disposition,e.ncrCode,e.evidenceRef,e.recordedAt].map(display).join(' · ')));
  const controls=el('div');controls.className='v3-controls';
  const reference=el('button','Run reference cure physics');reference.type='button';
  const referenceOut=el('div');
  reference.addEventListener('click',()=>{referenceOut.replaceChildren();const r=simulateCfrpCureCycle();
   if(r.status!=='SCENARIO'||![r.finalDegreeOfCurePercent,r.finalTgC,r.peakPartTempC].every(Number.isFinite)){referenceOut.append(el('p','HOLD · reference model unavailable'));return}
   report([['Reference model (not selected batch)',r.resinSystem],['Modeled degree of cure (%)',r.finalDegreeOfCurePercent],['Modeled Tg (°C)',r.finalTgC],['Modeled peak part temperature (°C)',r.peakPartTempC],['Model warnings',r.warnings.join('; ')||'None within illustrative model']],referenceOut);
   referenceOut.append(el('p',r.caveat+' Not a cure instruction or batch release.'));});
  controls.append(reference);
  if(frame.sourceMode==='SCENARIO'&&/^DEMO-F[0-9]{3}$/.test(frame.serial)){
   const sign=el('button','Verify server-signed scenario preview');sign.type='button';
   sign.addEventListener('click',async()=>{const token=epoch;if(!allowed()||selected!==frame)return;sign.disabled=true;referenceOut.replaceChildren(el('p','Requesting read-only preview…'));try{const p=await requestScenarioPassport(frame);if(epoch===token&&selected===frame)referenceOut.replaceChildren(el('p','Preview signature valid against returned public key · '+p.keyPersistence+' · SHA-256 '+p.digest+'. No independent issuer trust or release certification.'))}catch(err){if(epoch===token&&selected===frame)referenceOut.replaceChildren(el('p','HOLD · '+err.message))}finally{sign.disabled=false}});
   controls.append(sign);
  }
  section.append(controls,referenceOut);
  const cure=el('details');cure.append(el('summary','Local batch evidence review (JSON)'));
  cure.append(el('p','Expected schema VAOS_LOCAL_CURE_EVIDENCE_V1; selected frameSerial and cureBatch; units temperature C, pressure bar_g, vacuum bar_abs; samples with seconds, temperatureC, pressureBarGauge, vacuumBarAbsolute; media references with kind, sha256, reference. No media bytes uploaded or interpreted.'));
  const pre=el('textarea');pre.rows=6;pre.maxLength=1500000;pre.setAttribute('aria-label','Local cure evidence JSON');
  const review=el('button','Calculate trace statistics');review.type='button';const result=el('div');
  pre.addEventListener('input',()=>result.replaceChildren());
  review.addEventListener('click',()=>{result.replaceChildren();try{if(!allowed()||selected!==frame||pre.value.length>1500000)throw Error('INPUT_UNAVAILABLE');const x=reviewCureEvidence(JSON.parse(pre.value),frame);if(x.status==='HOLD')throw Error(x.reason);report([['Samples',x.sampleCount],['Duration (s)',x.durationSeconds],['Peak temperature (°C)',x.peakTemperatureC],['Maximum observed heating rate (°C/min)',x.maxObservedHeatingRateCPerMin],['Gauge pressure minimum (bar)',x.minimumPressureGaugeBar],['Gauge pressure maximum (bar)',x.maximumPressureGaugeBar],['Minimum absolute vacuum pressure (bar)',x.minimumVacuumAbsoluteBar],['Maximum sample gap (s)',x.maxSampleGapSeconds],['Declared media references',x.mediaReferences],['Predicted void %',null]],result);result.append(el('p',x.notice))}catch(err){result.append(el('p','HOLD · '+err.message))}});
  cure.append(pre,review,result);section.append(cure);
  const costs=el('details');costs.append(el('summary','Local serial-cost assumptions'));
  const inputs={};for(const [key,label] of [['sellingPriceInr','Selling price (₹)'],['materialInr','Material (₹)'],['conversionInr','Conversion (₹)'],['otherDirectInr','Other direct cost (₹)']]){const l=el('label',label),n=el('input');n.type='number';n.min='0';n.max='1000000000';n.step='any';inputs[key]=n;l.append(n);costs.append(l)}
  const calc=el('button','Calculate scenario contribution');calc.type='button';const costResult=el('div');
  Object.values(inputs).forEach(n=>n.addEventListener('input',()=>costResult.replaceChildren()));
  calc.addEventListener('click',()=>{costResult.replaceChildren();const r=calculateSerialEconomics(frame,Object.fromEntries(Object.entries(inputs).map(([k,n])=>[k,n.valueAsNumber])));if(r.status==='HOLD'){costResult.append(el('p','HOLD · enter every cost input'));return}report([['Scenario direct unit cost (₹)',r.unitCostInr],['Scenario contribution (₹)',r.contributionInr],['Scenario direct margin (%)',r.grossMarginPct]],costResult);costResult.append(el('p',r.notice))});
  costs.append(calc,costResult);section.append(costs);out.append(section);
 }
 form.addEventListener('submit',async event=>{
  event.preventDefault();invalidate();
  if(!allowed()){status.textContent='HOLD · founder session required';return}
  const token=epoch,selector={kind:fields.namedItem('kind').value,id:fields.namedItem('identity').value.trim().toUpperCase(),mode:fields.namedItem('mode').value};
  status.textContent='Reading canonical factory thread…';
  const r=await readPlyThread(selector);if(token!==epoch)return;
  if(!allowed()||r.status==='HOLD'){status.textContent='HOLD · '+(r.reason??'SESSION_REQUIRED');return}
  status.textContent=r.status+' · '+r.frames.length+' source records'+(r.truncated?' (truncated)':'')+' · no release authority';
  const gaps=el('p','Missing qualification: '+r.gaps.join('; '));out.append(gaps);
  const choice=el('select');choice.setAttribute('aria-label','Selected frame');for(const frame of r.frames){const option=el('option',frame.serial);option.value=frame.serial;choice.append(option)}
  out.append(choice);
  const choose=()=>{epoch++;out.querySelector('.v3-thread-detail')?.remove();const frame=r.frames.find(f=>f.serial===choice.value);if(frame)renderFrame(frame)};
  choice.addEventListener('change',choose);choose();
 });
 return {reset:invalidate};
}
