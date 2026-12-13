// Browser qualification against real shipped assets and the authenticated V8 fixture.
// No live APIs, local Companion, proprietary STEP or production writes.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {serveV8Home,V8_LIVE_PARITY_CONTROL} from '../../apps/web/lib/v8-home.mjs';
import {VAEA_VIEWS} from '../../apps/web/v8-workspace-navigation.mjs';
const root=resolve('apps/web'),base='https://vaos.vayushastr.workers.dev',output=resolve('qualification-evidence/v8-navigation');
await mkdir(output,{recursive:true});
const raw=await readFile(resolve(root,'vaos-v8.html'));
const response=await serveV8Home({request:new Request(base+'/v8'),kind:'preview',env:{VAOS_V8_HOME_CONTROL:V8_LIVE_PARITY_CONTROL},readSession:async()=>({authenticated:true,email:'shyamsundhar1982@gmail.com'}),assetFetcher:async()=>new Response(raw,{headers:{'content-type':'text/html'}})});
assert.equal(response.status,200);
const html=await response.text(),csp=response.headers.get('content-security-policy');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.html':'text/html','.wasm':'application/wasm','.json':'application/json'};
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
const results=[];
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(u.pathname==='/v8')return route.fulfill({status:200,contentType:'text/html',headers:{'content-security-policy':csp},body:html});
   if(u.pathname==='/api/session')return route.fulfill({json:{authenticated:true,email:'shyamsundhar1982@gmail.com'}});
   if(u.pathname.startsWith('/api/'))return route.fulfill({status:503,body:'Fixture unavailable'});
   try{const file=resolve(root,decodeURIComponent(u.pathname).replace(/^\//,''));if(!file.startsWith(root+sep))throw Error('outside root');return route.fulfill({contentType:mime[extname(file)]||'application/octet-stream',body:await readFile(file)});}catch{return route.fulfill({status:404,body:'Fixture asset unavailable'});}
  });
  try{
   await page.goto(base+'/v8#command/0',{waitUntil:'domcontentloaded'});
   await page.locator('#v8-vaea-designstudio').waitFor({state:'visible'});
   await page.locator('#v8-vaea-designstudio').click();
   await page.waitForURL('**/v8#tool/vaea-cad');
   const frame=page.frameLocator('#v8-workspace-content iframe');
   await frame.locator('#stepFile').waitFor({state:'attached'});
   await frame.locator('#freecadHealth').waitFor({state:'attached'});
   assert.equal(await page.locator('#view').isVisible(),false);
   assert.equal(await page.locator('#nav').isVisible(),true);
   const expected={'vaea-components':'#freecadComponentStudio[open]','vaea-architecture':'#plyArchitectureStudio:not([hidden])','vaea-layup':'#compositesManufacturingDetails[open]','vaea-clt':'#compositesPlyDetails[open]','vaea-analysis':'#analysisStudio:not([hidden])','vaea-history':'#historicalEngineeringRoom:not([hidden])','vaea-bom':'#suiteBomSet'};
   for(const v of VAEA_VIEWS.slice(1)){
    await page.locator('#v8-workspace-choices').getByRole('button',{name:v.label,exact:true}).click();
    await page.waitForURL('**/v8#tool/'+v.id);
    await frame.locator(expected[v.id]).waitFor({state:'visible'});
   }
   await page.screenshot({path:resolve(output,'workbench-'+width+'.png'),fullPage:true});
   await page.getByRole('button',{name:'Back to V8 dashboard',exact:true}).click();
   await page.waitForURL('**/v8#command/0');
   await page.locator('#view').waitFor({state:'visible'});
   await page.locator('#nav [data-go="product:0"]').click();
   await page.waitForURL('**/v8#product/0');
   await page.locator('#v8-domain-tools').getByRole('button',{name:'Ply architecture',exact:true}).click();
   await page.waitForURL('**/v8#tool/vaea-architecture');
   await page.reload({waitUntil:'domcontentloaded'});
   await page.frameLocator('#v8-workspace-content iframe').locator('#plyArchitectureStudio:not([hidden])').waitFor({state:'visible'});
   await page.locator('#v8-tools-drawer-btn').click();
   await page.waitForURL('**/v8#tool/directory');
   assert.equal(await page.locator('#v8-workspace-content').getByRole('button',{name:'Ply architecture',exact:true}).count(),1);
   // Factory Twin now opens the native V8 cockpit, not a V5 document.
   const legacyRequests=[];
   const watch=req=>{if(/\/factory-command-v5(?:\.html)?(?:\?|$)|\/factory-command-v5\.css(?:\?|$)/.test(req.url()))legacyRequests.push(req.url());};
   page.on('request',watch);
   await page.locator('#v8-workspace-content').getByRole('button',{name:'Factory Twin · Native 3D',exact:true}).click();
   await page.waitForURL('**/v8#factory/0');
   await page.locator('#nx-map').waitFor({state:'visible'});
   await page.locator('[data-m34-native]').waitFor({state:'visible'});
   assert.equal(await page.locator('#view').isVisible(),true);
   assert.equal(await page.locator('#v8-workspace-content iframe').count(),0);
   await page.evaluate(()=>{location.hash='#tool/factory-native';});
   await page.waitForURL('**/v8#factory/0');
   await page.locator('#nx-map').waitFor({state:'visible'});
   assert.equal(await page.locator('#v8-workspace-content iframe').count(),0);
   assert.deepEqual(legacyRequests,[]);
   await page.locator('#nx-utility-group').selectOption('controls');
   await page.locator('#nx-utility-phase').selectOption('3');
   await page.evaluate(()=>{location.hash='#tool/factory-utilities';});
   await page.waitForURL('**/v8#factory/6/locked-factory-02');
   await page.locator('#v8-utility-phase').waitFor({state:'visible'});
   assert.equal(await page.locator('#v8-utility-phase').inputValue(),'3');
   await page.locator('#v8-utility-phase').selectOption('2');
   await page.evaluate(()=>{location.hash='#factory/0';});
   await page.locator('#nx-utility-phase').waitFor({state:'visible'});
   assert.equal(await page.locator('#nx-utility-phase').inputValue(),'2');
   assert.equal(await page.locator('#nx-utility-group').inputValue(),'controls');
   assert.equal(await page.locator('#v8-workspace-content iframe').count(),0);
   assert.deepEqual(legacyRequests,[]);
   await page.evaluate(()=>{location.hash='#tool/factory-native/dispatch';});
   await page.waitForURL('**/v8#factory/6/dispatch');
   await page.locator('#command-dispatch-trial summary').click();
   await page.locator('#command-trial-rows tr').nth(2).waitFor({state:'visible'});
   assert.equal(await page.locator('#command-trial-rows tr').count(),3);
   assert.deepEqual(legacyRequests,[]);
   await page.evaluate(()=>{location.hash='#tool/factory-native/sales';});
   await page.waitForURL('**/v8#factory/6/sales');
   await page.getByRole('heading',{name:'Sales plan vs actual',exact:true}).waitFor({state:'visible'});
   assert.match(await page.locator('#v8-sales-evidence-status').textContent(),/Unavailable/);
   assert.deepEqual(legacyRequests,[]);
   const practiceKey='vaos-factory-operations-practice-v1';
   await page.evaluate(key=>{
    localStorage.setItem(key,JSON.stringify({
     'tool:M-GRAVEL-R2':{request:'Inspection requested in scenario'},
     'DEMO-F001':{qa:'In progress'}
    }));
    location.hash='#tool/factory-native/locked-factory-03';
   },practiceKey);
   await page.waitForURL('**/v8#factory/6/locked-factory-03');
   const mould=page.locator('#v8-tooling-mould');
   const toolingStatus=page.locator('#v8-tooling-status');
   await mould.selectOption('M-GRAVEL-R2');
   assert.match(await toolingStatus.textContent(),/Inspection requested in scenario/);
   assert.match(await page.locator('#v8-tooling-use-count').textContent(),/23/);
   await mould.selectOption('M-ROAD-R3');
   await page.getByRole('button',{name:'Record practice inspection request'}).click();
   assert.match(await toolingStatus.textContent(),/Inspection requested in scenario/);
   const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),practiceKey);
   assert.equal(saved['DEMO-F001'].qa,'In progress');
   assert.equal(saved['tool:M-ROAD-R3'].request,'Inspection requested in scenario');
   assert.deepEqual(legacyRequests,[]);
   await page.evaluate(()=>{location.hash='#tool/factory-robotics';});
   await page.waitForURL('**/v8#factory/7/robot');
   await page.locator('#v8-robot-autoplay').check();
   await page.locator('[data-m5-robot="ply:store"]').click();
   await page.waitForFunction(()=>/inventory: PLY-DEMO-01 @/.test(document.querySelector('#m5-robot-ply')?.textContent||''));
   assert.equal(await page.locator('#v8-workspace-content iframe').count(),0);
   assert.deepEqual(legacyRequests,[]);
   await page.evaluate(()=>{location.hash='#tool/factory-controls';});
   await page.waitForURL('**/v8#factory/7/plc');
   await page.locator('#m5-board').selectOption('AUTOCLAVE-1');
   await page.getByRole('button',{name:'Test missing frame',exact:true}).click();
   assert.match(await page.locator('#m5-can-result').textContent(),/REJECTED.*INVALID_FRAME/);
   await page.getByRole('button',{name:'Test checksum rejection',exact:true}).click();
   assert.match(await page.locator('#m5-can-result').textContent(),/APPLICATION_CRC/);
   await page.getByRole('button',{name:'Read virtual register',exact:true}).click();
   assert.match(await page.locator('#m5-can-result').textContent(),/0x[0-9A-F]+.*DECODED/);
   await page.getByRole('button',{name:'Evaluate reference response',exact:true}).click();
   await page.getByRole('button',{name:'Clear experiment',exact:true}).click();
   assert.match(await page.locator('#m5-lab-result').textContent(),/No experiment started/);
   assert.deepEqual(legacyRequests,[]);
   page.off('request',watch);
   await page.evaluate(()=>{location.hash='#product/3';});
   await page.locator('[data-module="locked-product-04"][data-v8-route-state="ROUTED"]').click();
   await page.waitForURL('**/v8#tool/vaea-clt/locked-product-04');
   await page.frameLocator('#v8-workspace-content iframe').locator('#compositesPlyDetails[open]').waitFor({state:'visible'});
   await page.evaluate(()=>{location.hash='#factory/4';});
   await page.locator('[data-module="locked-factory-05"][data-v8-route-state="ROUTED"]').click();
   await page.waitForURL('**/v8#factory/6/locked-factory-05');
   await page.locator('#m34-scenario').waitFor({state:'visible'});
   await page.evaluate(()=>{location.hash='#systems/0';});
   await page.locator('[data-module="windmill"][data-v8-route-state="ROUTED"]').click();
   await page.waitForURL('**/v8#systems/5/windmill');
   await page.locator('[data-m10-probe="windmill"]').waitFor({state:'visible'});
   await page.evaluate(()=>{location.hash='#governance/0';});
   await page.locator('[data-module="risk"][data-v8-route-state="HOLD"]').waitFor({state:'visible'});
   await page.evaluate(()=>{location.hash='#enterprise/0';});
   await page.locator('[data-module="pnl"][data-v8-route-state="ROUTED"]').click();
   await page.waitForURL('**/v8#enterprise/0/pnl');
   await page.locator('[data-kpi-card="m2f_grossProfitInr"]').waitFor({state:'visible'});
   // Real DesignStudio state → immutable development snapshot → existing Factory Twin.
   await page.evaluate(()=>{location.hash='#tool/vaea-clt';});
   const design=page.frameLocator('#v8-workspace-content iframe');
   await design.locator('#authorityRevision').waitFor({state:'attached'});
   const revision=await design.locator('#authorityRevision').inputValue();
   const configurationId='R539-EK75';
   const plyBook={schema:'VYNDI_PLY_BOOK_V1',configurationId,revision,plies:[
    {id:'THREAD-FIXTURE-P1',patchId:'DT',materialId:'THREAD-UD',orientationDeg:45,thicknessMm:.2,quantity:2,side:'BOTH',surface:'OML',layupOrder:1},
    {id:'THREAD-FIXTURE-P2',patchId:'DT',materialId:'THREAD-UD',orientationDeg:0,thicknessMm:.2,quantity:1,side:'BOTH',surface:'IML',layupOrder:2}
   ]};
   await design.locator('#suitePlyFile').setInputFiles({name:'fixture-ply.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({plyBook,materialDensity:{'THREAD-UD':1.5}}))});
   await design.locator('#suiteMaterialFile').setInputFiles({name:'fixture-material.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({cards:{'THREAD-UD':{label:'Synthetic browser qualification',E1:135000,E2:9000,G12:5000,v12:.3,prepregArealMassGm2:235}}}))});
   await design.locator('#suitePlySummary').waitFor({state:'attached'});
   await design.locator('#engineeringThreadScope').check();
   await design.locator('#engineeringThreadPublish').click();
   await design.locator('#engineeringThreadDownload:not([disabled])').waitFor({state:'attached'});
   assert.match(await design.locator('#engineeringThreadStatus').textContent(),/DEVELOPMENT snapshot.*SHA-256/);
   await page.evaluate(()=>{location.hash='#tool/engineering-thread';});
   await page.waitForURL('**/v8#tool/engineering-thread');
   const twin=page.locator('#v8-workspace-content');
   await twin.locator('#engineeringThreadFactory').waitFor({state:'visible'});
   assert.equal(await twin.locator('iframe').count(),0);
   await twin.locator('#threadLoad').click();
   await twin.locator('#threadRun:not([disabled])').waitFor({state:'visible'});
   await twin.locator('#engineeringThreadFactory details').nth(0).locator('summary').click();
   await twin.getByRole('spinbutton',{name:'DT:LEFT area mm²',exact:true}).fill('40000');
   await twin.getByRole('spinbutton',{name:'DT:RIGHT area mm²',exact:true}).fill('40000');
   await twin.locator('#threadStarts').fill('316');await twin.locator('#threadWaste').fill('10');
   await twin.locator('#threadMinutes').fill('2');await twin.locator('#threadPrice').fill('6000');
   await twin.locator('#engineeringThreadFactory details').nth(1).locator('summary').click();
   for(const k of ['Nx','Ny','Nxy','Mx','My','Mxy'])await twin.locator('#thread'+k).fill(k==='Nx'?'1000':'0');
   await twin.locator('#threadRun').click();
   assert.match(await twin.locator('#threadProjection').textContent(),/Net cured laminate estimate \(g\) · 72/);
   assert.match(await twin.locator('#threadClt').textContent(),/ANALYTICAL DEVELOPMENT CLT/);
   assert.match(await twin.locator('#threadInstructions').textContent(),/INCOMPLETE/);
   await twin.locator('#threadMinutes').fill('3');
   assert.match(await twin.locator('#threadInstructions').textContent(),/not calculated/i);
   await twin.locator('#threadRun').click();
   assert.match(await twin.locator('#threadInstructions').textContent(),/INCOMPLETE/);
   await twin.locator('#threadLoad').click();
   await twin.locator('#threadRun:not([disabled])').waitFor({state:'visible'});
   assert.match(await twin.locator('#threadInstructions').textContent(),/not calculated/i);
   await page.screenshot({path:resolve(output,'engineering-thread-'+width+'.png'),fullPage:true});
   console.log('DESIGNSTUDIO ENGINEERING THREAD BROWSER PASS',width,height);
   assert.deepEqual(errors,[]);
   results.push({width,height,engineeringViews:8,scope:'ISOLATED_AUTHENTICATED_FIXTURE',status:'PASS'});
   console.log('V8 NAVIGATION BROWSER PASS',width,height);
  }finally{await page.close();}
 }
}finally{await browser.close();await writeFile(resolve(output,'results.json'),JSON.stringify(results,null,2));}
