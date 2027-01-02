// V9 browser parity qualification for the retained engineering source document manager.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {serveV9Home,V9_HOME_CONTROL} from '../../apps/web/lib/v9-home.mjs';

const root=resolve('apps/web'),base='https://vaos.vayushastr.workers.dev';
const output=resolve('qualification-evidence/v9-document-versions');
await mkdir(output,{recursive:true});
const html=await readFile(resolve(root,'vaos-v9-it12.html'));
const shell=await serveV9Home({request:new Request(base+'/v9'),kind:'v9',
 env:{VAOS_V9_HOME_CONTROL:V9_HOME_CONTROL},
 readSession:async()=>({authenticated:true,email:'shyamsundhar1982@gmail.com'}),
 assetFetcher:async()=>new Response(html,{headers:{'content-type':'text/html'}})});
assert.equal(shell.status,200);
const shellHtml=await shell.text(),csp=shell.headers.get('content-security-policy');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml',
 '.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.html':'text/html','.wasm':'application/wasm','.json':'application/json'};
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
// Exercise the native KPI drawer on the same authenticated V9 shell as engineering.
// All summary reads are intercepted. No model writes, provider calls or RSI cycles.
async function qualifyKpiDrawer(page,width,height){
 const metric=value=>({value});
 const summary={
  compositeEnterpriseIndex:71,
  dynamicIndices:Object.fromEntries(['SI','IRI','MRI','FVI','ERGI','WOI','BCRI','UEI'].map((key,i)=>[key,{score:70+i}])),
  stakeholderModelPack:{
   bankMetrics:{dscr:{value:1.62,status:'MODEL'},icr:metric(3),currentRatio:metric(2),debtToEquity:metric(1),facr:metric(2)},
   investorMetrics:{unitEconomics:{contributionMarginPct:metric(32)},growth:{ltvToCac:metric(4)}},
   analystMetrics:{manufacturing:{oeePct:metric(81),firstPassYieldPct:metric(93)},capitalEfficiency:{rocePct:metric(15)}}
  },
  liveTelemetry:{vyndiObservedCount:2,vyndiTotalDomains:15,vyndiStatus:'PARTIAL'},
  vyndiLiveActuals:{financeStatements:{status:'HOLD'},financeLedger:{postedEntriesCount:0},
   commercialPipeline:{salesOrdersCount:4},openPurchaseOrders:{openPosCount:1},workforceAuthority:{peopleCount:3}},
  rsi:{mode:'REVIEW_ONLY',persistedCyclesCount:0},statutoryCompliance:{verifiedCount:1,total:7},
  governance:{fabricatedRecords:0,autoApplyToProduction:false}
 };
 let unavailable=false;
 const endpoint=base+'/api/enterprise-kpis-rsi?view=summary';
 const respond=route=>route.fulfill(unavailable?json({error:'unavailable'},503):json({data:summary}));
 await page.route(endpoint,respond);
 const open=page.locator('#v9KpiRsiBtn'),body=page.locator('#v9KpiRsiDrawerBody'),close=page.locator('#v9KpiRsiCloseBtn');
 await open.click();
 await body.getByText(/Composite 71/).waitFor({state:'visible'});
 const displayed=await body.textContent();
 for(const value of ['SI:70','UEI:77','1.62x','32%','81%','2/15','GL: 0','Orders: 4','REVIEW_ONLY','autoApplyToProduction: false'])
  assert.ok(displayed.includes(value),'missing KPI evidence: '+value);
 assert.deepEqual(await body.locator('a[download]').evaluateAll(links=>links.map(a=>new URL(a.href).searchParams.get('pack')).sort()),
  ['analyst','cma','investor','statutory']);
 await close.click();
 unavailable=true;
 await open.click();
 await body.getByText(/unavailable .*503/).waitFor({state:'visible'});
 assert.doesNotMatch(await body.innerText(),/Composite 71|1\.62x/);
 await close.click();
 await page.unroute(endpoint,respond);
 console.log('V9 KPI BROWSER PASS (synthetic summary and outage)',width,height);
}

const docs=[];
const json=(data,status=200)=>({status,contentType:'application/json',body:JSON.stringify(data)});
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  docs.splice(0);
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',dialog=>dialog.accept());
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==base)return route.abort();
   if(url.pathname==='/v9')return route.fulfill({status:200,contentType:'text/html',
    headers:{'content-security-policy':csp},body:shellHtml});
   if(url.pathname==='/api/session')return route.fulfill(json({authenticated:true,email:'shyamsundhar1982@gmail.com'}));
   if(url.pathname==='/api/v8/document-versions'&&route.request().method()!=='DELETE'){
    if(route.request().method()==='GET')return route.fulfill(json({data:{documents:structuredClone(docs),partial:false}}));
    const body=route.request().postDataJSON();
    if(body.action==='upload'){
     let document=docs.find(d=>d.documentId===body.documentId)||docs.find(d=>d.name.toLowerCase()===body.file.name.toLowerCase());
     if(!document){document={documentId:'00000000-0000-4000-8000-'+String(docs.length+1).padStart(12,'0'),name:body.file.name,
      kind:body.file.name.toLowerCase().endsWith('.xlsx')?'ENGINEERING_WORKBOOK':'CAD_STEP',activeVersionId:null,versions:[]};docs.push(document);}
     const version={version:'V'+(document.versions.length+1),versionNumber:document.versions.length+1,
      versionId:'v00000000-0000-4000-8000-00000000000'+(document.versions.length+1),
      name:body.file.name,sizeBytes:Buffer.from(body.file.base64,'base64').length,sha256:'a'.repeat(64),
      uploadedAt:new Date().toISOString(),status:'RETAINED',references:[]};
     document.versions.push(version);
     return route.fulfill(json({data:{documentId:document.documentId,version,persisted:true}} ,201));
    }
    if(body.action==='activate'){
     const d=docs.find(x=>x.documentId===body.documentId);d.activeVersionId=body.versionId;
     d.versions.forEach(v=>v.status=v.versionId===body.versionId?'ACTIVE':'RETAINED');
     return route.fulfill(json({data:{activeVersionId:body.versionId}}));
    }
    if(body.action==='download')return route.fulfill({status:200,contentType:'application/step',body:'ISO-10303-21; END-ISO-10303-21;'});
    return route.fulfill(json({error:{message:'Unsupported fixture action'}},422));
   }
   if(url.pathname==='/api/v8/document-versions'&&route.request().method()==='DELETE'){
    const body=route.request().postDataJSON();const d=docs.find(x=>x.documentId===body.documentId);
    if(body.action==='delete-version')d.versions=d.versions.filter(v=>v.versionId!==body.versionId);
    if(body.action==='delete-document')docs.splice(docs.indexOf(d),1);
    return route.fulfill(json({data:{deleted:true,auditRetained:true}}));
   }
   if(url.pathname.startsWith('/api/'))return route.fulfill(json({data:{}}));
   try{
    const file=resolve(root,decodeURIComponent(url.pathname).replace(/^\//,''));
    if(!file.startsWith(root+sep))throw Error('outside web root');
    return route.fulfill({status:200,contentType:mime[extname(file)]||'application/octet-stream',body:await readFile(file)});
   }catch{return route.fulfill({status:404,body:'Fixture asset unavailable'});}
  });
  await page.goto(base+'/v9',{waitUntil:'domcontentloaded'});
  await qualifyKpiDrawer(page,width,height);
  await page.locator('#v9EngineeringTwinBtn').click();
  await page.getByRole('heading',{name:'Product Twin & Engineering Control',exact:true}).waitFor({state:'visible'});

  await page.getByRole('heading',{name:'Engineering BOM & Manufacturing Evidence',exact:true}).waitFor({state:'visible'});
  const bomSource={configurationId:'VYNDI-ALTITUDE-M',revision:'R1',size:'M',scopeConfirmed:true,cadSha256:'a'.repeat(64),
   plyBook:{schema:'VYNDI_PLY_BOOK_V1',configurationId:'VYNDI-ALTITUDE-M',revision:'R1',plies:[
    {id:'P1',patchId:'DT',materialId:'UD-T700S',orientationDeg:0,thicknessMm:.2,quantity:1,side:'BOTH',surface:'OML',layupOrder:1},
    {id:'P2',patchId:'DT',materialId:'UD-T700S',orientationDeg:90,thicknessMm:.2,quantity:1,side:'BOTH',surface:'IML',layupOrder:2}
   ]},materialCards:{'UD-T700S':{E1GPa:134,E2GPa:9,G12GPa:5,nu12:.3,source:'Supplier datasheet T700S Rev 1'}},
   materialDensity:{'UD-T700S':1.55},patchAreas:{'DT:LEFT':100000,'DT:RIGHT':100000},
   bom:{items:[{id:'FRAME-001',qty:1,massG:1200,description:'Composite frame assembly'},{id:'BB-001',qty:1,massG:null,description:'Bottom bracket insert'}]}};
  const bomPacket={schema:'VAOS_V8_PLYBOOK_MATERIAL_PACKET_V1',source:bomSource,
   materialEvidence:{'UD-T700S':{supplier:'Supplier A',datasheetRevision:'Rev 1',datasheetSha256:'b'.repeat(64),sourceDocument:'T700S-technical-data.pdf'}},
   bomEvidence:{'FRAME-001':{supplier:'Supplier B',supplierPartNumber:'FR-100',revision:'A',unitOfMeasure:'each',sourceDocument:'frame-drawing.pdf',sourceSha256:'c'.repeat(64)},
    'BB-001':{supplier:'Supplier C',supplierPartNumber:'BB-22',revision:'2',unitOfMeasure:'each',sourceDocument:'insert-spec.pdf',sourceSha256:'d'.repeat(64)}}};
  await page.locator('input[aria-label="Import canonical engineering BOM packet"]').setInputFiles({
   name:'bom-packet.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bomPacket))});
  await page.getByText(/READY_FOR_ENGINEERING_REVIEW/).waitFor({state:'visible'});
  assert.equal(await page.locator('.v8-bom-row').count(),2);
  const bomDownload=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export revision-bound BOM evidence'}).click();
  assert.equal((await bomDownload).suggestedFilename(),'vaos-engineering-bom-evidence.json');

  await page.getByRole('heading',{name:'Engineering source files · revision history',exact:true}).waitFor({state:'visible'});
  assert.equal(await page.locator('input[type=file][accept=".step,.stp,.xlsx"]').count(),1);
  const picker=page.locator('input[type=file][accept=".step,.stp,.xlsx"]');
  await picker.setInputFiles({name:'frame.step',mimeType:'application/step',buffer:Buffer.from('ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;')});
  await page.getByRole('button',{name:'Upload selected files'}).click();
  const versions=page.locator('.v8-document-version-row');
  await versions.getByText('V1',{exact:true}).waitFor({state:'visible'});
  await picker.setInputFiles({name:'frame.step',mimeType:'application/step',buffer:Buffer.from("ISO-10303-21;\\nHEADER;\\nFILE_NAME('frame-v2');\\nENDSEC;\\nDATA;\\nENDSEC;\\nEND-ISO-10303-21;")});
  await page.getByRole('button',{name:'Upload selected files'}).click();
  await versions.getByText('V2',{exact:true}).waitFor({state:'visible'});
  assert.equal(docs[0].versions.length,2);
  assert.equal(docs[0].activeVersionId,null,'new upload must not silently replace active version');
  await versions.filter({has:page.getByText('V2',{exact:true})}).getByRole('button',{name:'Set active'}).click();
  await versions.getByText('V2 · ACTIVE',{exact:true}).waitFor({state:'visible'});
  assert.equal(docs[0].activeVersionId,docs[0].versions[1].versionId);
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download'}).first().click();
  assert.match((await download).suggestedFilename(),/frame\.step/);
  await page.getByRole('button',{name:'Delete version'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('.v8-document-version-row').length===1);
  assert.equal(docs[0].versions.length,1);
  await picker.setInputFiles({name:'plybook.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
   buffer:Buffer.from('PK\u0003\u0004[Content_Types].xml xl/workbook.xml')});
  await page.getByRole('button',{name:'Upload selected files'}).click();
  await page.getByText('plybook.xlsx · ENGINEERING WORKBOOK').waitFor({state:'visible'});
  await page.getByRole('button',{name:'Delete entire document history'}).last().click();
  await page.locator('.v8-document-card').filter({hasText:'plybook.xlsx'}).waitFor({state:'detached'});
  assert.equal(docs.some(d=>d.name==='plybook.xlsx'),false);
  assert.deepEqual(errors,[]);
  assert.ok(await page.locator('.v8-document-versions').evaluate(n=>n.getBoundingClientRect().right<=innerWidth+2),'document manager must fit the viewport');
  await page.screenshot({path:resolve(output,'product-engineering-documents-'+width+'.png'),fullPage:true});
  await page.close();
  console.log('V9 DOCUMENT VERSION BROWSER PASS',width,height);
 }
}finally{await browser.close()}
