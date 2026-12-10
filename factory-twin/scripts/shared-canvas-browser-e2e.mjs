// Synthetic-session browser qualification; no credentials, source calls or physical writes.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {chromium} from 'playwright';
import {runManufacturingWorkflow} from '../../apps/web/factory-command-v5-workflow.mjs';
const root=resolve('apps/web'),base='http://127.0.0.1:18767',output=resolve('qualification-evidence/shared-canvas');
await mkdir(output,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,base);
  if(url.pathname.startsWith('/api/')){res.writeHead(403);res.end('No fixture API access');return;}
  const path=resolve(root,decodeURIComponent(url.pathname).replace(/^\//,''));
  if(!path.startsWith(root+sep))throw Error('outside root');
  const body=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Fixture asset unavailable');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(18767,'127.0.0.1',ok);});
let browser;
const results=[];
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const replay=runManufacturingWorkflow('NOMINAL_300_CONSTRAINED');
 const index=replay.motionFrames.findIndex(f=>f.active.length>0);
 assert.ok(index>=0);
 const active=replay.motionFrames[index].active[0];
 for(const [width,height] of [[1440,900],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!==base)return route.abort();
   if(url.pathname==='/api/session')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true})});
   if(url.pathname.startsWith('/api/'))return route.fulfill({status:403,body:'Synthetic fixture: authoritative sources unavailable'});
   return route.continue();
  });
  try{
   await page.goto(base+'/factory-command-v5.html',{waitUntil:'domcontentloaded'});
   const host=page.locator('#command-render-host');
   const ready=async view=>{
    await page.waitForFunction(v=>{const h=document.querySelector('#command-render-host');return h?.dataset.activeView===v&&Number(h.dataset.renderedMeshes)>0&&document.querySelector('#command-render-diagnostic')?.dataset.render==='READY';},view,{timeout:90000});
    assert.equal(await host.locator('canvas').count(),1);
    const size=await host.locator('canvas').boundingBox();assert.ok(size?.width>100&&size.height>100);
   };
   await ready('factory');
   assert.equal(await host.getAttribute('data-control-boards'),'41');
   assert.equal(await host.getAttribute('data-layout-revision'),'CENTRAL_TOOL_SPINE_V2');
   assert.equal(await host.locator('.command-cutaway-label').filter({hasText:'CENTRAL TOOL CONTROL'}).count(),1);
   assert.equal(await host.locator('.command-cutaway-label').filter({hasText:'ROW 01 · FRAME LAYUP (4 parallel cells)'}).count(),1);
   assert.equal(await host.locator('.command-cutaway-label').filter({hasText:'ROW 02 · FORK LAYUP (2 parallel cells)'}).count(),1);

   assert.equal(await host.getAttribute('data-room-labels'),'17');
   assert.equal(await page.locator('#command-machine-id option').count(),41);
   assert.equal(await page.locator('#command-lab-method option').count(),7);
   // Measure the real Babylon camera against the original Three.js equation.
   await page.waitForFunction(()=>document.querySelector('#command-render-host')?.dataset.factoryCamera);
   const actual=JSON.parse(await host.getAttribute('data-factory-camera'));
   const d=Math.max(26.5,37/Math.max(.8,actual.aspect));
   const expected=[1.5*d*Math.sin(.28)*Math.cos(.92),1.5*(d*Math.sin(.92)+1.8),1.5*(.4+d*Math.cos(.28)*Math.cos(.92))];
   assert.equal(actual.mode,'overview');
   assert.ok(Math.abs(actual.fov-Math.PI/4)<1e-8);
   for(let axis=0;axis<3;axis++)assert.ok(Math.abs(actual.eye[axis]-expected[axis])<.05,JSON.stringify({actual,expected,axis}));
   await writeFile(resolve(output,'factory-camera-parity-'+width+'.json'),JSON.stringify({actual,expected,scope:'REFERENCE_VIEW_SCENARIO_NOT_SURVEY'},null,2));
   await host.screenshot({path:resolve(output,'factory-'+width+'.png')});
   assert.equal(await host.getAttribute('data-robot-cells'),'3');
   assert.equal(await page.locator('#command-robot-cells [data-robot-cell]').count(),3);
   for(const [id,button] of [['ply','Sort into ply tray'],['store','Receive and stack']]){
    const cell=page.locator('[data-robot-cell="'+id+'"]');
    await cell.getByRole('button',{name:button,exact:true}).click();
    await cell.getByRole('status').filter({hasText:/^STORED$/}).waitFor({timeout:12000});
    await cell.getByRole('button',{name:'Request and hand over',exact:true}).click();
    await cell.getByRole('status').filter({hasText:/^HANDOVER_COMPLETE$/}).waitFor({timeout:12000});
    assert.match(await cell.textContent(),/Handed over/);
   }
   const painter=page.locator('[data-robot-cell="paint"]');
   await painter.getByRole('checkbox').check();
   await painter.getByRole('button',{name:'Simulate coating',exact:true}).click();
   await painter.getByRole('status').filter({hasText:/^INSPECTION_HOLD$/}).waitFor({timeout:12000});
   await page.screenshot({path:resolve(output,'robot-scenario-'+width+'.png'),fullPage:true});
   assert.equal(await host.locator('canvas').count(),1);

   await page.locator('#command-product-open').click();
   await ready('product');
   await page.locator('#command-product-component').selectOption('fork');
   await page.locator('#command-product-mode').selectOption('wireframe');
   await page.locator('#command-product-load').click();
   await page.waitForFunction(()=>document.querySelector('#command-product-clt')?.textContent.includes('ANALYTICAL_CLT'),null,{timeout:15000});
   await page.locator('#command-product-mode').selectOption('sectional');
   await page.locator('#command-product-section').evaluate(n=>{n.value='.60';n.dispatchEvent(new Event('input',{bubbles:true}));});
   assert.match(await page.locator('#command-product-stress').textContent(),/NO_APPROVED_SOLVER_DATA/);
   await ready('product');await host.screenshot({path:resolve(output,'product-'+width+'.png')});
   await page.locator('#command-product-return').click();await ready('factory');
   await page.locator('#command-lab-method').selectOption('3');
   await page.locator('#command-lab-focus').click();
   assert.match(await page.locator('#command-lab-status').textContent(),/NO_APPROVED_TEST_RECORD/);
   await page.locator('#command-lab-run').click();
   assert.match(await page.locator('#command-lab-result').textContent(),/displacementMm 7.500 mm/);
   assert.equal(await host.getAttribute('data-lab-rig'),'TEST-03');
   assert.ok(Number(await host.getAttribute('data-lab-stroke'))>0);
   await page.locator('#command-lab-progress').evaluate(n=>{n.value='100';n.dispatchEvent(new Event('input',{bubbles:true}));});
   assert.match(await page.locator('#command-lab-result').textContent(),/COMPLETE/);
   assert.equal(await host.getAttribute('data-lab-stroke'),'0');
   await page.locator('#command-board-inspector summary').click();
   await page.locator('#command-board-run').click();
   assert.match(await page.locator('#command-board-status').textContent(),/DECODED.*complete.*ANALYTICAL_LAB_REFERENCE/);
   await page.locator('#command-board-fault').selectOption('corrupt');
   assert.match(await page.locator('#command-board-status').textContent(),/REJECTED.*APPLICATION_CRC/);
   await page.locator('#command-board-fault').selectOption('offline');
   assert.match(await page.locator('#command-board-status').textContent(),/REJECTED.*INVALID_FRAME/);
   await page.locator('#command-board-fault').selectOption('none');
   await page.locator('#command-lab-clear').click();
   assert.equal(await host.getAttribute('data-lab-rig'),null);
   await page.locator('#command-machine-controls a[href="#command-manufacturing-workflow"]').click();
   await page.locator('#command-manufacturing-workflow button[type=submit]').click();
   const slider=page.locator('#command-motion-controls input[type=range]');
   await slider.waitFor({state:'visible',timeout:60000});
   await slider.evaluate((n,i)=>{n.value=String(i);n.dispatchEvent(new Event('input',{bubbles:true}));},index);
   const select=page.locator('#command-machine-id'),state=page.locator('#command-machine-state');
   await select.selectOption(active);assert.equal(await state.getAttribute('data-state'),'running');
   await page.locator('#command-pause').click();assert.equal(await state.getAttribute('data-state'),'paused');
   await page.locator('#command-pause').click();assert.equal(await state.getAttribute('data-state'),'running');
   await page.locator('#command-machine-controls a[href="#command-softplc-form"]').click();
   await page.locator('#command-softplc-fault').selectOption('ESTOP_PRESSED');
   await page.locator('#command-softplc-form button').click();
   const plc=page.locator('#command-plc-sample');await plc.waitFor({state:'visible'});
   await plc.evaluate(n=>{n.value=n.max;n.dispatchEvent(new Event('input',{bubbles:true}));});
   await select.selectOption('AUTOCLAVE-1');
   assert.equal(await state.getAttribute('data-state'),'down');
   assert.match(await state.textContent(),/SAFE_HOLD.*heater 0%/);
   await page.locator('#command-machine-focus').click();await ready('factory');
   await host.screenshot({path:resolve(output,'autoclave-fault-'+width+'.png')});
   await page.locator('#command-plc-clear').click();
   assert.doesNotMatch(await state.textContent(),/VIRTUAL_PLC/);
   assert.deepEqual(errors,[]);
   results.push({width,height,status:'PASS',renderedMeshes:Number(await host.getAttribute('data-rendered-meshes')),source:'SYNTHETIC_SESSION_NO_LIVE_CONTROL'});
   console.log('SHARED CANVAS BROWSER PASS',width,height);
  }catch(error){
   results.push({width,height,status:'FAIL',error:String(error.message),pageErrors:errors});
   await page.screenshot({path:resolve(output,'failure-'+width+'.png')}).catch(()=>{});
   throw error;
  }finally{await page.close();}
 }
}finally{
 await writeFile(resolve(output,'report.json'),JSON.stringify({results,physicalControl:false,productionAuthenticated:false},null,2));
 await browser?.close();await new Promise(ok=>server.close(ok));
}
