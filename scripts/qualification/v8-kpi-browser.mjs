// Isolated authenticated V8 response fixture. All requests intercepted; no live source or provider calls.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {serveV8Home,V8_LIVE_PARITY_CONTROL} from '../../apps/web/lib/v8-home.mjs';
const root=resolve('apps/web'),base='https://vaos.vayushastr.workers.dev',output=resolve('qualification-evidence/v8-kpi');
await mkdir(output,{recursive:true});
const raw=await readFile(resolve(root,'vaos-v8.html'));
const response=await serveV8Home({request:new Request(base+'/v8'),kind:'preview',env:{VAOS_V8_HOME_CONTROL:V8_LIVE_PARITY_CONTROL},readSession:async()=>({authenticated:true,email:'shyamsundhar1982@gmail.com'}),assetFetcher:async()=>new Response(raw,{headers:{'content-type':'text/html'}})});
assert.equal(response.status,200);
const html=await response.text(),csp=response.headers.get('content-security-policy');
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.html':'text/html'};
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});
const results=[];
try{
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  let unavailable=false,financeReads=0,departmentReads=0;
  const source=(sourceTable,periodEventCount)=>({sourceTable,status:'OBSERVED',periodEventCount,currentSourceCount:periodEventCount,currentAttentionCount:0,undatedCount:0,excludedTrainingCount:0,unclassifiedOriginCount:0,records:[],statusDistribution:[]});
  const department=(employeeId,sourceTable,count)=>({employeeId,status:'OBSERVED',sources:[source(sourceTable,count)]});
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(u.pathname==='/v8')return route.fulfill({status:200,contentType:'text/html',headers:{'content-security-policy':csp},body:html});
   if(u.pathname==='/api/session')return route.fulfill({json:{authenticated:true,email:'shyamsundhar1982@gmail.com'}});
   if(u.pathname==='/api/finance-scorecard'){
    financeReads++;if(unavailable)return route.fulfill({status:503,body:'Fixture unavailable'});
    return route.fulfill({json:{data:{schemaVersion:'VAOS_FINANCIAL_SCORECARD_V1',readOnly:true,source:'VYNDI_OS_POSTED_FINANCIAL_STATEMENTS',status:'POSTED_ACTUALS',from:u.searchParams.get('from'),to:u.searchParams.get('to'),observedAt:new Date().toISOString(),revenueInr:123456,closingCashInr:78901,unitManufacturingCostInr:2345}}});
   }
   if(u.pathname==='/api/enterprise-bi'){
    departmentReads++;
    if(unavailable)return route.fulfill({status:503,body:'Fixture unavailable'});
    return route.fulfill({json:{data:{schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',period:{from:u.searchParams.get('from'),to:u.searchParams.get('to')},observedAt:new Date().toISOString(),departments:[department('qa','vyndi_quality_ncrs',0),department('production','epr_production_job_cards',7)]}}});
   }
   if(u.pathname.startsWith('/api/'))return route.fulfill({status:503,body:'Isolated fixture unavailable'});
   try{const file=resolve(root,decodeURIComponent(u.pathname).replace(/^\//,''));if(!file.startsWith(root+sep))throw Error('outside root');return route.fulfill({contentType:mime[extname(file)]||'application/octet-stream',body:await readFile(file)});}catch{return route.fulfill({status:404,body:'Fixture asset unavailable'});}
  });
  try{
   await page.goto(base+'/v8#enterprise/0',{waitUntil:'domcontentloaded'});
   const skip=page.locator('#intro-skip');if(await skip.isVisible())await skip.click();
   const card=key=>page.locator('[data-kpi-card="'+key+'"]');
   const value=key=>card(key).locator('.val,.nx-number');
   await card('m1_revenue').waitFor({state:'visible'});
   assert.equal(await page.locator('button.kpi,button.nx-kpi').count(),0);
   assert.equal((await value('m1_revenue').textContent()).trim(),'—');
   // Clicking metric content is not a route or drawer action.
   await value('m1_revenue').click();
   assert.equal(await page.locator('#drawer').evaluate(n=>n.classList.contains('open')),false);
   await page.locator('[data-m1-refresh]').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-kpi-card="m1_revenue"] .val')?.textContent.includes('1,23,456'));
   for(const [key,title,number] of [['m1_revenue','Revenue','1,23,456'],['m1_cash','Cash balance','78,901'],['m1_unitCost','Unit cost','2,345']]){
    assert.match(await value(key).textContent(),new RegExp(number));
    await card(key).locator('button.kpi-inspect').click();
    await page.locator('#detailtitle').waitFor({state:'visible'});
    assert.equal(await page.locator('#detailtitle').textContent(),title);
    assert.match(await page.locator('#detail .val').textContent(),new RegExp(number));
    assert.equal(await page.locator('#v8-inspector-launcher,#actions [data-go]').count(),0);
    await page.locator('#close').click();
   }
   await page.screenshot({path:resolve(output,'finance-'+width+'.png'),fullPage:true});
   unavailable=true;await page.locator('[data-m1-refresh]').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-kpi-card="m1_revenue"] .val')?.textContent.trim()==='—');
   await card('m1_revenue').locator('button.kpi-inspect').click();
   assert.match(await page.locator('#detail').textContent(),/Unknown does not mean zero|unavailable/i);
   assert.equal(await page.locator('#v8-inspector-launcher,#actions [data-go]').count(),0);
   await page.locator('#close').click();
   unavailable=false;
   await page.locator('#tabs [data-tab="2"]').click();
   await card('dept_qa').waitFor({state:'visible'});
   assert.equal(await page.locator('[data-kpi-card^="dept_"]').count(),16);
   await page.locator('[data-m1-refresh]').first().click();
   await page.waitForFunction(()=>document.querySelector('[data-kpi-card="dept_production"] .val')?.textContent.trim()==='7');
   assert.equal((await value('dept_qa').textContent()).trim(),'0');
   assert.equal((await value('dept_maintenance').textContent()).trim(),'—');
   await card('dept_production').locator('button.kpi-inspect').click();
   assert.match(await page.locator('#detail').textContent(),/epr_production_job_cards/);
   assert.match(await page.locator('#detail').textContent(),/Period records/);
   assert.equal(await page.locator('#actions [data-go],#v8-inspector-launcher').count(),0);
   await page.locator('#close').click();
   await page.screenshot({path:resolve(output,'departments-'+width+'.png'),fullPage:true});
   // Resume after the admitted 15-minute age limit. No additional API request is needed.
   const readsBeforeExpiry=departmentReads;
   await page.clock.install();
   await page.clock.fastForward(16*60*1000);
   await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
   await page.waitForFunction(()=>document.querySelector('[data-kpi-card="dept_production"] .val')?.textContent.trim()==='—',{},{timeout:5000});
   assert.equal((await value('dept_qa').textContent()).trim(),'—');
   assert.equal(departmentReads,readsBeforeExpiry);
   await card('dept_production').locator('button.kpi-inspect').click();
   assert.match(await page.locator('#detail').textContent(),/HOLD|STALE|unavailable/i);
   assert.equal((await page.locator('#detail .val').textContent()).trim(),'—');
   await page.locator('#close').click();
   await page.locator('#nav [data-go="factory:0"]').click();
   await card('nx-sale').waitFor({state:'visible'});
   assert.equal((await value('nx-sale').textContent()).trim(),'300');
   await page.locator('[data-nx-sim]').first().click();
   // Direct fixture interactions on the actual scenario controls, never OT writes.
   await page.locator('#nx-gross').evaluate(n=>{n.value='330';n.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.locator('#nx-yield').evaluate(n=>{n.value='90';n.dispatchEvent(new Event('input',{bubbles:true}));});
   await page.waitForFunction(()=>document.querySelector('[data-kpi-card="nx-sale"] .nx-number')?.textContent.trim()==='297');
   await card('nx-margin').locator('button.kpi-inspect').click();
   assert.equal(await page.locator('#detailtitle').textContent(),'Scenario margin impact');
   assert.equal(await page.locator('#v8-inspector-launcher,#actions [data-go]').count(),0);
   await page.locator('#close').click();
   await page.screenshot({path:resolve(output,'factory-'+width+'.png'),fullPage:true});
   assert.ok(financeReads>=2);assert.deepEqual(errors,[]);
   results.push({width,height,financeReads,scenarioSaleable:297,scope:'SYNTHETIC_FIXTURE_NOT_LIVE_ACCEPTANCE',status:'PASS'});
   console.log('V8 KPI BROWSER PASS',width,height);
  }finally{await page.close();}
 }
}finally{await browser.close();await writeFile(resolve(output,'results.json'),JSON.stringify(results,null,2));}
