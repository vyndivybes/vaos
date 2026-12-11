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
   await page.locator('#v8-workspace-content').getByRole('button',{name:'Factory Command / Native 3D',exact:true}).click();
   await page.waitForURL('**/v8#tool/factory-native');
   await page.frameLocator('#v8-workspace-content iframe').locator('#command-product-open').waitFor({state:'attached'});
   assert.equal(await page.locator('#v8-workspace-content iframe').count(),1);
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
   assert.deepEqual(errors,[]);
   results.push({width,height,engineeringViews:8,scope:'ISOLATED_AUTHENTICATED_FIXTURE',status:'PASS'});
   console.log('V8 NAVIGATION BROWSER PASS',width,height);
  }finally{await page.close();}
 }
}finally{await browser.close();await writeFile(resolve(output,'results.json'),JSON.stringify(results,null,2));}
