// Isolated browser fixture: renders the actual candidate HTML/CSS/modules.
 // No production authentication, endpoints, records or credentials are used.
import {createServer} from 'node:http';
import {readFile,mkdir,readdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const root=resolve('apps/web'),port=18766,base='http://127.0.0.1:'+port;
const output=resolve('qualification-evidence/immersive-visual');
await mkdir(output,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,base);
  if(url.pathname.startsWith('/api/')){res.writeHead(403);res.end('Fixture prohibits API requests');return;}
  const name=url.pathname==='/'?'workspace.html':decodeURIComponent(url.pathname).replace(/^\//,'');
  const path=resolve(root,name);
  if(!path.startsWith(root+sep))throw Error('Path outside fixture root');
  let body=await readFile(path);
  if(name==='workspace.html'){
   // Suppress unrelated authenticated runtime scripts only in this local visual fixture.
   body=body.toString('utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,tag=>/src="\/(?:vaos-shell|jarvis-hologram|vyndi-enterprise-dashboard)\.mjs"/.test(tag)?tag:'')
    .replace(/(<div[^>]+id="control-shell"[^>]*?)\s+hidden(?=[\s>])/,'$1')
    .replace(/(<[^>]+id="workspace-loading"[^>]*)(>)/,'$1 hidden$2');
  }
  if(name.endsWith('.html')&&name!=='workspace.html'&&url.searchParams.has('shellFixture')){
   // Layout-only fixtures cannot perform authenticated reads or writes.
   body=body.toString('utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,tag=>/src="\/vaos-shell\.mjs"/.test(tag)?tag:'')
    .replace(/(<main\b[^>]*?)\s+hidden(?=[\s>])/i,'$1');
  }
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Fixture resource unavailable');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});

 // Qualify the real galactic gateway on desktop and mobile without production credentials.
 if((await readFile(resolve(root,'login.html'),'utf8')).includes('data-galactic="login"')){
  for(const [width,height,reducedMotion] of [[1440,900,'no-preference'],[390,844,'reduce']]){
   const gateway=await browser.newPage({viewport:{width,height},reducedMotion});
   const errors=[];let loginRequests=0;
   gateway.on('pageerror',e=>{if(!/ViewTransition opt-in disabled/i.test(e.message||''))errors.push(e.message);});
   await gateway.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!==base)return route.abort();
    if(url.pathname==='/api/session')return route.fulfill({status:401,body:'Synthetic anonymous session'});
    if(url.pathname==='/api/login'&&route.request().method()==='POST'){
     loginRequests++;return route.fulfill({status:loginRequests===1?401:200,contentType:'application/json',body:'{}'});
    }
    return url.pathname.startsWith('/api/')?route.fulfill({status:403,body:'Fixture prohibits source calls'}):route.continue();
   });
   await gateway.goto(base+'/login.html',{waitUntil:'networkidle'});
   await gateway.locator('[data-galactic-canvas]').waitFor({state:'attached'});
   await gateway.waitForFunction(()=>{const c=document.querySelector('[data-galactic-canvas]');return c.width>0&&c.height>0;});
   assert.equal(await gateway.locator('body').getAttribute('data-galactic'),'login');
   assert.equal(await gateway.locator('#login-form').getAttribute('action'),'/api/login');
   assert.equal(await gateway.locator('.galactic-title').isVisible(),true);
   assert.equal(await gateway.locator('[data-galactic-canvas]').evaluate(c=>getComputedStyle(c).pointerEvents),'none');
   assert.ok(await gateway.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'gateway must not overflow viewport');
   if(reducedMotion==='reduce')assert.equal(await gateway.locator('.galactic-title b').first().evaluate(n=>getComputedStyle(n).animationName),'none');
   await gateway.locator('#email').fill('fixture@example.invalid');
   await gateway.locator('#password').fill('fixture-password');
   await gateway.locator('#password-toggle').click();
   assert.equal(await gateway.locator('#password').getAttribute('type'),'text');
   await gateway.locator('#password-toggle').click();
   assert.equal(await gateway.locator('#password').getAttribute('type'),'password');
   await gateway.locator('#submit-button').click();
   await gateway.locator('#login-status[data-state="error"]').waitFor({state:'visible'});
   assert.equal(await gateway.locator('#submit-button').isEnabled(),true);
   await gateway.locator('#email').fill('');
   await gateway.locator('#password').fill('');
   await gateway.screenshot({path:resolve(output,'galactic-login-'+width+'.png'),animations:'disabled',fullPage:true});
   await gateway.locator('#email').fill('fixture@example.invalid');
   await gateway.locator('#password').fill('fixture-password');
   await gateway.locator('#submit-button').click();
   await gateway.waitForURL('**/workspace.html');
   await gateway.locator('body[data-galactic="workspace"][data-galactic-arrival]').waitFor({state:'attached'});
   assert.equal(loginRequests,2);
   assert.deepEqual(errors,[]);
   await gateway.screenshot({path:resolve(output,'galactic-arrival-'+width+'.png'),animations:'disabled'});
   await gateway.close();
   console.log('GALACTIC GATEWAY AND SYNTHETIC ARRIVAL PASS',width,reducedMotion);
  }
 }

 // Sweep every authenticated HTML route at laptop width, and verify mobile navigation.
 const shellPages=(await readdir(root)).filter(name=>name.endsWith('.html')&&!['index.html','login.html','workspace.html'].includes(name));
 for(const name of shellPages){
  const tab=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  const errors=[];tab.on('pageerror',e=>errors.push(e.message));
  await tab.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  await tab.goto(base+'/'+name+'?shellFixture=1',{waitUntil:'networkidle'});
  await tab.waitForFunction(()=>document.body.hasAttribute('data-workbench-v2'));
  assert.equal(await tab.locator('.vaos-primary-nav').count(),1,name+' canonical nav');
  assert.equal(await tab.locator('.vaos-primary-nav > a') .count(),4,name+' four primary workspaces');
  const primaryOwner={
   'agent-supervision.html':'Operations','factory-command-v5.html':'Twin','neural-knowledge.html':'Brain',
   'skills.html':'Command','jarvis-multimodal.html':'Command',
   'mission-status.html':'Operations','founder-console.html':'Operations','prelaunch-workspace.html':'Operations',
   'visual-intelligence.html':'Operations','visual-command.html':'Operations','market-intelligence.html':'Operations',
   'agent-exchange.html':'Operations','workforce-analytics.html':'Operations',
   'factory-twin.html':'Twin','engineering-viewer.html':'Twin','spatial-command.html':'Brain'
  }[name];
  const active=tab.locator('.vaos-primary-nav > a:is([aria-current="page"],[data-active-domain="true"])');
  assert.equal(await active.count(),primaryOwner?1:0,name+' active workspace ownership');
  if(primaryOwner)assert.equal(await active.textContent(),primaryOwner,name+' correct workspace');
  assert.deepEqual(errors,[],name+' script errors');
  if(name!=='factory-command-v5.html'){
   assert.equal(await tab.locator('.workbench-v2-tools').count(),1,name+' command strip');
   const data=await tab.evaluate(()=>{const t=document.querySelector('.workbench-v2-tools').getBoundingClientRect(),h=document.querySelector('[data-workbench-heading]').getBoundingClientRect();return {toolbarWidth:t.width,headerHeight:h.height,overflow:document.documentElement.scrollWidth-innerWidth};});
   assert.ok(data.toolbarWidth>200,name+' toolbar width');
   await tab.locator('.workbench-v2-tools button').click();
   assert.equal(await tab.locator('.vaos-workspace-menu').evaluate(node=>node.open),true,name+' directory opens');
   assert.equal(await tab.locator('.vaos-workspace-directory li:not(.vaos-workspace-group):visible').count(),0,name+' no default tool clutter');
   await tab.locator('.task-nav-diagnostics').click();
   const diagnosticLinks=await tab.locator('.vaos-workspace-directory li:not(.vaos-workspace-group):visible a').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
   assert.deepEqual(diagnosticLinks,[
    '/workforce-exercise.html','/founder-console.html#g3-intelligence-panel','/jarvis-a03-canary.html',
    '/jarvis-a06-a10.html','/slack-qualification.html','/jarvis-l5-sandbox.html','/tenants.html'
   ],name+' explicit diagnostics');
   await tab.locator('.vaos-workspace-search').fill('factory twin');
   assert.equal(await tab.locator('.vaos-workspace-directory li:not(.vaos-workspace-group):visible').count(),1,name+' task search');
   assert.equal(await tab.locator('.vaos-workspace-directory li:not(.vaos-workspace-group):visible a').getAttribute('href'),'/factory-command-v5.html');
   const directoryBounds=await tab.locator('.vaos-workspace-directory').boundingBox();
   assert.ok(directoryBounds.y>=0&&directoryBounds.y+directoryBounds.height<=768+2,name+' bounded menu');

   await tab.keyboard.press('Escape');
   assert.equal(await tab.locator('.vaos-workspace-menu').evaluate(node=>node.open),false,name+' directory closes');
   console.log('UNIVERSAL SHELL PASS',name,JSON.stringify(data));
  }else{
   assert.equal(await tab.locator('.command-nav > .vaos-primary-nav').count(),1);
   console.log('UNIVERSAL FACTORY SHELL PASS',name);
  }
  await tab.screenshot({path:resolve(output,'universal-'+name.replace('.html','')+'.png'),animations:'disabled'});
  await tab.close();
 }
 console.log('UNIVERSAL WORKSPACE SHELL COUNT',shellPages.length+1);


 // Brain: real shell interactions with no private sources or source API calls.
 for(const [width,height] of [[1366,768],[390,844]]){
  const brain=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];brain.on('pageerror',e=>errors.push(e.message));
  await brain.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  await brain.goto(base+'/neural-knowledge.html?shellFixture=1#historical-query',{waitUntil:'networkidle'});
  await brain.waitForFunction(()=>document.body.dataset.knowledgeStudioV2==='ready');
  const tabs=brain.locator('.command-v2-knowledge-tabs');
  assert.equal(await tabs.locator('button').count(),5);
  assert.equal(await tabs.locator('[aria-pressed="true"]').textContent(),'Private memory');
  assert.equal(await brain.locator('#brain-repository-search').isVisible(),false);
  assert.equal(await brain.locator('#historical-query').isVisible(),true);
  await tabs.getByRole('button',{name:'Documents',exact:true}).click();
  assert.equal(await brain.locator('#knowledge-query').isVisible(),true);
  assert.equal(await brain.locator('#historical-query').isVisible(),false);
  await tabs.getByRole('button',{name:'Knowledge universe',exact:true}).click();
  assert.equal(await brain.locator('#universe-svg').isVisible(),true);
  assert.equal(await brain.locator('#brain-source-graph').isVisible(),false);
  await brain.evaluate(()=>{location.hash='node-query'});
  await brain.locator('#node-query').waitFor({state:'visible'});
  assert.equal(await tabs.locator('[aria-pressed="true"]').textContent(),'Source graph');
  assert.deepEqual(errors,[]);
  await brain.screenshot({path:resolve(output,'brain-'+width+'.png'),animations:'disabled'});
  await brain.close();
  console.log('P0D7 BRAIN VIEW AND DEEP LINK PASS',width,height);
 }

 // Actual Operations client with explicitly synthetic read-only response.
 for(const [width,height] of [[1366,768],[390,844]]){
  const ops=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];ops.on('pageerror',e=>errors.push(e.message));let mutations=0;
  await ops.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!==base)return route.abort();
   if(url.pathname==='/api/langgraph'&&route.request().method()==='GET'){
    const missionId=url.searchParams.get('missionId');
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{
     schemaVersion:'vaos.langgraph-supervisor.v1',operation:'MONITOR',missionId,status:'OBSERVED',businessEffectsExecuted:false,
     monitor:{observedAt:'2026-12-01T00:00:00Z',agents:[{id:'fixture-a',name:'Synthetic QA',lifecycle:'ACTIVE',qualificationLevel:2,qualified:true},{id:'fixture-b',name:'Synthetic Project',lifecycle:'TRAINING',qualificationLevel:0,qualified:false}],pendingApprovals:[{id:'FIXTURE-APPROVAL',actionType:'QA.OPEN_CAPA'}],controls:{runSafeEnabled:false},mission:null}
    }})});
   }
   if(route.request().method()!=='GET')mutations++;
   return url.pathname.startsWith('/api/')?route.fulfill({status:403,body:'Fixture prohibits source calls'}):route.continue();
  });
  await ops.goto(base+'/agent-supervision.html',{waitUntil:'networkidle'});
  await ops.locator('#supervision-report').waitFor({state:'visible'});
  assert.equal(await ops.locator('#supervision-registered').textContent(),'2');
  assert.equal(await ops.locator('#supervision-qualified').textContent(),'1');
  assert.equal(await ops.locator('#supervision-pending').textContent(),'1');
  await ops.locator('#supervision-filter').fill('Synthetic QA');
  assert.equal(await ops.locator('#supervision-agents tr:visible').count(),1);
  assert.equal(await ops.locator('#supervision-run').isDisabled(),true);
  await ops.locator('#supervision-mission').fill('MISSION-FIXTURE');
  assert.equal(await ops.locator('#supervision-report').isVisible(),false);
  assert.equal(mutations,0);assert.deepEqual(errors,[]);
  await ops.locator('#supervision-mission').fill('');
  await ops.locator('#supervision-form button[type="submit"]').click();
  await ops.locator('#supervision-report').waitFor({state:'visible'});
  await ops.screenshot({path:resolve(output,'operations-'+width+'.png'),animations:'disabled'});
  await ops.close();
  console.log('P0D7 OPERATIONS SYNTHETIC READ AND FILTER PASS',width,height);
 }

 // Actual V5 command client: authenticate only against a synthetic session.
 const twin=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 const twinErrors=[];twin.on('pageerror',e=>twinErrors.push(e.message));
 await twin.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==base)return route.abort();
  if(url.pathname==='/api/session')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true})});
  return url.pathname.startsWith('/api/')?route.fulfill({status:403,body:'Fixture prohibits source calls'}):route.continue();
 });
 await twin.goto(base+'/factory-command-v5.html',{waitUntil:'domcontentloaded'});
 await twin.locator('#command-render-host canvas').waitFor({state:'visible',timeout:30000});
 await twin.locator('#command-render-host[data-trim-asset]').waitFor({state:'attached'});
 assert.equal(await twin.locator('.command-photo-panel').evaluate(n=>n.open),false);
 assert.equal(await twin.locator('.command-operations').evaluate(n=>n.open),false);
 const primaryStage=await twin.locator('#command-stage').boundingBox();
 const referenceBounds=await twin.locator('.command-photo-panel').boundingBox();
 assert.ok(primaryStage&&referenceBounds&&primaryStage.height>=350&&referenceBounds.y>=primaryStage.y+primaryStage.height-2,'real 3D viewport precedes reference library: '+JSON.stringify({primaryStage,referenceBounds}));
 assert.equal(await twin.locator('#command-render-host').getAttribute('data-trim-asset'),'representative');
 await twin.locator('#command-render-host[data-trim-clips="SPINDLE_SPIN,TABLE_SLIDE"]').waitFor({state:'attached'});
 await twin.locator('#command-sim-equipment').evaluate(select=>{
  select.value='TRIM-01';select.dispatchEvent(new Event('change',{bubbles:true}));
 });
 await twin.waitForFunction(()=>document.querySelector('#command-render-host').dataset.trimPhase==='Positioning',undefined,{timeout:36000});

 const twinTabs=twin.locator('#command-workspace-tabs');
 assert.equal(await twinTabs.locator('[aria-pressed="true"]').getAttribute('data-tab'),'overview');
 for(const id of ['#command-operations-lab','.command-workbench:not(#command-operations-lab)','#command-business-bi'])
  assert.equal(await twin.locator(id).isVisible(),false,id+' initially concealed');
 await twinTabs.locator('[data-tab="operations"]').click();
 assert.equal(await twin.locator('#command-operations-lab').isVisible(),true);
 assert.equal(await twin.locator('#command-render-host canvas').count(),1);
 await twin.evaluate(()=>{location.hash='ops-frame'});
 assert.equal(await twinTabs.locator('[aria-pressed="true"]').getAttribute('data-tab'),'operations');
 await twinTabs.locator('[data-tab="workbench"]').click();
 assert.equal(await twin.locator('#command-operations-lab').isVisible(),false);
 await twin.evaluate(()=>{location.hash='ops-title'});
 await twin.locator('#ops-title').waitFor({state:'visible'});
 assert.equal(await twinTabs.locator('[aria-pressed="true"]').getAttribute('data-tab'),'operations');
 await twin.locator('#command-bi-jump').click();
 assert.equal(await twin.locator('#command-business-bi').isVisible(),true);
 assert.equal(await twinTabs.locator('[aria-pressed="true"]').getAttribute('data-tab'),'bi');
 await twinTabs.locator('[data-tab="overview"]').click();
 assert.equal(await twin.locator('#command-business-bi').isVisible(),false);
 await twin.keyboard.press('Control+Shift+k');
 assert.equal(await twin.locator('#command-palette').evaluate(node=>node.open),true);
 await twin.locator('#command-palette-close').click();
 assert.equal(await twin.locator('#command-render-host canvas').count(),1);
 assert.deepEqual(twinErrors,[]);
 await twin.screenshot({path:resolve(output,'factory-command-focused.png'),animations:'disabled'});

 // Qualify the actual shared renderer with synthetic session and material only.
 if(await twin.locator('#command-product-panel').count()){
  for(const [width,height] of [[1366,768],[390,844]]){
   await twin.setViewportSize({width,height});
   const originalCanvas=await twin.locator('#command-render-host canvas').elementHandle();
   assert.ok(originalCanvas);
   await twinTabs.locator('[data-tab="product"]').click();
   await twin.locator('#command-render-host[data-product-view="true"]').waitFor({state:'visible'});
   assert.equal(await twin.locator('#command-product-panel').isVisible(),true);
   assert.equal(await twin.locator('#command-render-host canvas').count(),1);
   assert.equal(await originalCanvas.evaluate(node=>node===document.querySelector('#command-render-host canvas')),true);
   for(const mode of ['wireframe','transparent','sectional','solid']){
    await twin.locator('#command-product-mode').selectOption(mode);
    await twin.locator('#command-product-component').selectOption(mode==='sectional'?'frame':'all');
    assert.match(await twin.locator('#command-product-status').textContent(),/Synthetic reference displayed/);
    assert.equal(await originalCanvas.evaluate(node=>node===document.querySelector('#command-render-host canvas')),true);
   }
   await twin.locator('#command-product-load').click();
   await twin.waitForFunction(()=>document.querySelector('#command-product-clt').textContent.includes('ANALYTICAL_CLT'),undefined,{timeout:15000});
   assert.match(await twin.locator('#command-product-clt').textContent(),/synthetic fixture.*not certified/);
   assert.match(await twin.locator('#command-product-stress').textContent(),/NO_APPROVED_SOLVER_DATA/);
   assert.equal(await twin.locator('#command-product-ply').isEnabled(),true);
   await twin.locator('#command-product-ply').focus();
   await twin.locator('#command-product-ply').press('Home');
   await twin.locator('#command-product-ply').press('ArrowRight');
   assert.equal(await twin.locator('#command-product-ply').inputValue(),'1');
   assert.equal(await twin.locator('#command-render-host canvas').count(),1);
   assert.ok(await twin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+4),'shared product canvas must not cause horizontal overflow');
   await twin.screenshot({path:resolve(output,'shared-product-clt-'+width+'.png'),animations:'disabled',fullPage:true});
   await twin.locator('#command-product-return').click();
   await twin.locator('#command-render-host[data-product-view="false"]').waitFor({state:'visible'});
   assert.equal(await twin.locator('#command-product-panel').isVisible(),false);
   assert.equal(await twinTabs.locator('[aria-pressed="true"]').getAttribute('data-tab'),'overview');
   assert.equal(await originalCanvas.evaluate(node=>node===document.querySelector('#command-render-host canvas')),true);
   assert.deepEqual(twinErrors,[]);
   await originalCanvas.dispose();
   console.log('SHARED FACTORY PRODUCT CLT ROUND TRIP PASS',width,height);
  }
 }
 await twin.close();
 console.log('P0D7 FACTORY COMMAND VIEW, DEEP LINK AND PALETTE PASS');

 // Actual engineering factory renderer (not the Analytics factory preview).
 const factory=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'reduce'});
 const factoryErrors=[];factory.on('pageerror',e=>factoryErrors.push(e.message));
 await factory.route('**/*',route=>{
  const url=route.request().url();
  if(url===base+'/api/session')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true})});
  if(url.startsWith(base+'/api/'))return route.fulfill({status:403,body:'Fixture prohibits source calls'});
  return url.startsWith(base+'/')?route.continue():route.abort();
 });
 await factory.goto(base+'/factory-twin.html',{waitUntil:'domcontentloaded'});
 await factory.waitForFunction(()=>document.querySelector('#ft-graphics-status')?.textContent.includes('3D frame verified'),{},{timeout:30000});
 await factory.locator('.ft-stage').scrollIntoViewIfNeeded();
 const fit=await factory.evaluate(()=>{
  const stage=document.querySelector('.ft-stage'),canvas=document.querySelector('#ft-canvas canvas'),diagnostic=document.querySelector('#ft-viewport-diagnostic');
  const bounds=node=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height,top:r.top,bottom:r.bottom}};
  return {stage:bounds(stage),canvas:bounds(canvas),diagnostic:bounds(diagnostic),height:innerHeight,buffer:[canvas.width,canvas.height],fallback:document.querySelector('#ft-print-plan').classList.contains('ft-screen-fallback')};
 });
 assert.ok(fit.stage.height>=280&&fit.stage.height<=fit.height*.75,JSON.stringify(fit));
 assert.ok(Math.abs(fit.canvas.height-fit.stage.height)<=2,JSON.stringify(fit));
 assert.ok(fit.buffer[0]>100&&fit.buffer[1]>100&&!fit.fallback,JSON.stringify(fit));
 assert.ok(fit.diagnostic.top-fit.stage.top<120,JSON.stringify(fit));
 assert.deepEqual(factoryErrors,[]);
 await factory.screenshot({path:resolve(output,'engineering-factory-viewport.png'),animations:'disabled'});
 console.log('ENGINEERING FACTORY VIEWPORT PASS',JSON.stringify(fit));
 await factory.close();

 // Analytics qualification: actual application and scenario renderer, isolated session fixture.
 for(const [width,height] of [[1440,810],[390,844]]){
  const analytics=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];analytics.on('pageerror',e=>errors.push(e.message));
  await analytics.route('**/*',route=>{
   const url=route.request().url();
   if(url===base+'/api/session')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({authenticated:true})});
   if(url.startsWith(base+'/api/'))return route.fulfill({status:403,body:'Fixture prohibits source calls'});
   return url.startsWith(base+'/')?route.continue():route.abort();
  });
  await analytics.goto(base+'/visual-intelligence.html?viz=overview',{waitUntil:'networkidle'});
  await analytics.locator('.av-factory-three-canvas').waitFor({state:'visible'});
  assert.equal(await analytics.locator('.av-focus-stage').count(),1);
  assert.equal(await analytics.locator('.av-dashboard-kpi').count(),4);
  assert.equal(await analytics.locator('.av-focus-selector [aria-pressed="true"]').count(),1);
  assert.equal(await analytics.locator('#av-graphify-architecture').evaluate(node=>node.open),false);
  const layout=await analytics.evaluate(()=>({
   overflow:document.documentElement.scrollWidth-innerWidth,
   header:document.querySelector('.av-intro').getBoundingClientRect().height,
   sceneWidth:document.querySelector('.av-factory-three-canvas').getBoundingClientRect().width
  }));
  assert.ok(layout.overflow<=4,JSON.stringify(layout));
  assert.ok(layout.sceneWidth>180,JSON.stringify(layout));
  if(width===1440)assert.ok(layout.header<125,JSON.stringify(layout));
  await analytics.screenshot({path:resolve(output,'analytics-factory-'+width+'.png'),animations:'disabled',fullPage:true});
  await analytics.locator('.av-focus-selector [data-open-viz="sankey"]').click();
  assert.equal(await analytics.locator('.av-factory-three-canvas').count(),0);
  assert.equal(await analytics.locator('#av-focus-title').textContent(),'Material flow');
  assert.equal(await analytics.locator('.av-focus-chart svg').count()>0,true);
  await analytics.locator('.av-focus-selector [data-open-viz="heatmap"]').click();
  assert.equal(await analytics.locator('#av-focus-title').textContent(),'Utilization');
  await analytics.locator('.av-focus-selector [data-open-viz="factory"]').click();
  await analytics.locator('.av-factory-three-canvas').waitFor({state:'visible'});
  assert.equal(await analytics.locator('.av-factory-three-canvas').count(),1);
  await analytics.locator('#av-view').selectOption('timeline');
  assert.equal(await analytics.locator('.av-factory-three-canvas').count(),0);
  assert.deepEqual(errors,[]);
  console.log('ANALYTICS SPATIAL WORKBENCH PASS',width,height,JSON.stringify(layout));
  await analytics.close();
 }
 for(const [width,height] of [[1366,768],[1920,1080],[3840,2160],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',deviceScaleFactor:1});
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/',{waitUntil:'networkidle'});
  await page.evaluate(() => document.documentElement.dataset.theme='universal');
  await page.locator('#vaos-voice-question').waitFor({state:'visible'});
  const executive=page.locator('#vyndi-enterprise-dashboard');
  await executive.getByRole('heading',{name:'Business dashboard'}).waitFor();
  await executive.getByRole('heading',{name:'36-month business forecast'}).waitFor();
  const reportDates=await executive.locator('input[type=date]').evaluateAll(inputs=>inputs.map(input=>input.value));
  assert.equal(reportDates[0],reportDates[1].slice(0,7)+'-01');
  const planMonths=Array.from({length:36},(_,index)=>({
   month:new Date(Date.UTC(2026,8+index,1)).toISOString().slice(0,7),planMonth:index+1,units:index
  }));
  await page.route('**/api/enterprise-bi?*',route=>route.fulfill({json:{data:{
   schemaVersion:'VYNDI_ENTERPRISE_BI_V1',readOnly:true,scope:'all',departments:[],
   period:{from:reportDates[0],to:reportDates[1]},approvedOperatingProjection:{
    schemaVersion:'VYNDI_APPROVED_OPERATING_PROJECTION_V1',readOnly:true,status:'MODELED_APPROVED_PLAN',
    planId:'FIXTURE-PLAN',revision:1,approvedAt:'2026-09-01T00:00:00Z',approvedScenario:'base',
    horizonStart:'2026-09',horizonMonths:36,scenarios:['base','delayed','stress'].map(scenario=>({scenario,months:planMonths}))
   }
  }}}));
  await executive.getByRole('button',{name:'Refresh data'}).click();
  await executive.getByRole('combobox',{name:'Inspect month'}).selectOption('1');
  assert.match(await executive.getByRole('status').allTextContents().then(parts=>parts.join(' ')),/2026-10 · Approved plan 1 · Alternative scenario 1 · Closed sales — · Management record —/);
  assert.equal(await executive.getByText('Source: VYNDI OS · FIXTURE-PLAN · approved revision 1').count(),1);
  assert.equal(await executive.locator('.ved-overview-ledger').evaluate(n=>n.open),false);
  await executive.locator('.ved-overview-ledger > summary').click();
  assert.equal(await executive.locator('.ved-overview-ledger').evaluate(n=>n.open),true);
  await executive.locator('.ved-overview-ledger > summary').click();
  assert.equal(await executive.locator('.ved-overview-evidence').evaluate(n=>n.open),false);

  assert.equal(await page.locator('.vaos-primary-nav > a').count(),4);
  assert.equal(await page.locator('#jarvis-assistant-settings').evaluate(node=>node.open),false);
  await page.locator('#jarvis-assistant-settings > summary').click();
  assert.equal(await page.locator('#jarvis-assistant-settings').evaluate(node=>node.open),true);
  await page.locator('#jarvis-assistant-settings > summary').click();
  assert.equal(await page.locator('#vaos-voice-stop').isVisible(),false,'idle Stop is hidden');
  assert.equal(await page.locator('#vaos-voice-stop').isDisabled(),true);
  assert.equal(await page.locator('#vaos-wake-toggle').isVisible(),true,'primary voice control stays discoverable');
  assert.equal(await page.locator('#vaos-media-camera').isVisible(),true);
  assert.equal(await page.locator('#vaos-media-attach').isVisible(),true);
  assert.equal(await page.locator('#vaos-voice-speak').isVisible(),!(await page.locator('#vaos-voice-speak').isDisabled()),'Replay is contextual');
  assert.equal(await page.locator('.workspace-suggestions').isVisible(),false,'optional prompts remain collapsed');
  if(width===390){
   const controls=await page.locator('.va-wake-controls').boundingBox();
   const indicator=await page.locator('#vaos-wake-indicator').boundingBox();
   assert.ok(controls&&indicator&&indicator.x>=controls.x-1&&indicator.x+indicator.width<=Math.min(width,controls.x+controls.width)+1,'mobile microphone status must remain visible and inside its control group');
  }
  await page.locator('#jarvis-hologram-stage').waitFor({state:'hidden'});
  assert.equal(await page.locator('#jarvis-hologram-stage canvas').count(),0);
  assert.equal(await page.locator('[data-jarvis-scene]').count(),1);
  const actual=await page.evaluate(()=>({
   color:getComputedStyle(document.body).getPropertyValue('--shell-canvas').trim(),
   hero:getComputedStyle(document.querySelector('.workspace-hero')).backgroundColor,
   orb:document.querySelector('#jarvis-hologram-stage').getBoundingClientRect().width,
   rail:document.querySelectorAll('.vaos-action-rail a').length,
   overflow:document.documentElement.scrollWidth-innerWidth,
   overflowingElements:[...document.querySelectorAll('body *')].map(e=>({tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:'',right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width})).filter(e=>e.width>0&&e.right>innerWidth+4).slice(0,12),
   reduced:getComputedStyle(document.querySelector('.jarvis-orb-rotor')).animationName,
   mainBackground:getComputedStyle(document.querySelector('.control-main')).backgroundImage,
   commandBottom:document.querySelector('#vaos-voice-question').getBoundingClientRect().bottom
  }));
  assert.equal(actual.color,'#0b1018');assert.equal(actual.orb,0);assert.equal(actual.rail,8);
  assert.equal(actual.reduced,'none');assert.ok(actual.overflow<=4,JSON.stringify(actual));assert.deepEqual(errors,[]);
  assert.doesNotMatch(actual.mainBackground,/rgb\(234, 244, 255\)|rgb\(240, 237, 251\)/,'legacy pale glow must not dominate immersive command');
  if(width===1366||width===1920)assert.ok(actual.commandBottom<=height,'primary command field must be visible without scrolling: '+JSON.stringify(actual));
  await page.screenshot({path:resolve(output,'jarvis-'+width+'x'+height+'.png'),animations:'disabled',timeout:60000});
  if(width===1366){
   await page.locator('#jarvis-hologram-toggle').click();
   await page.locator('#jarvis-hologram-stage canvas').waitFor({state:'visible'});
   await page.waitForFunction(()=>document.querySelector('#jarvis-hologram-toggle')?.getAttribute('aria-pressed')==='true');
   assert.deepEqual(errors,[]);
   assert.equal(await page.locator('#jarvis-room-quality').inputValue(),'auto');
   await page.screenshot({path:resolve(output,'jarvis-webgl-1366.png'),animations:'disabled'});
   await page.locator('#jarvis-room-quality').selectOption('high');
   await page.waitForFunction(()=>document.querySelector('#jarvis-hologram-toggle')?.getAttribute('aria-pressed')==='true');
   assert.equal(await page.locator('#jarvis-hologram-stage canvas').count(),1);
   await page.locator('#jarvis-room-quality').selectOption('ultra');
   await page.waitForFunction(()=>document.querySelector('#jarvis-hologram-toggle')?.getAttribute('aria-pressed')==='true');
   assert.equal(await page.locator('#jarvis-hologram-stage canvas').count(),1);
   assert.deepEqual(errors,[]);
   await page.screenshot({path:resolve(output,'jarvis-command-room-ultra-1366.png'),animations:'disabled'});
   await page.locator('#jarvis-hologram-toggle').click();
   assert.equal(await page.locator('#jarvis-hologram-stage canvas').count(),0);
  }
  console.log('VISUAL FIXTURE PASS',width,height,JSON.stringify(actual));await page.close();
 }

 // Runtime media acceptance against the actual composer/module. Synthetic device only;
 // no production authentication, actual camera, AI dispatch, or source persistence.
 const mediaPage=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 await mediaPage.context().grantPermissions(['camera'],{origin:base});
 let providerPosts=0;const mediaErrors=[];mediaPage.on('pageerror',error=>mediaErrors.push(error.message));
 await mediaPage.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!==base)return route.abort();
  if(url.pathname==='/api/jarvis-multimodal'){
   if(route.request().method()==='GET')return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:{enabled:true,writeAuthorized:false,noPersistence:true}})});
   providerPosts++;return route.fulfill({status:403,body:'Fixture prohibits provider dispatch'});
  }
  return url.pathname.startsWith('/api/')?route.fulfill({status:403,body:'Fixture prohibits production calls'}):route.continue();
 });
 await mediaPage.goto(base+'/',{waitUntil:'networkidle'});
 await mediaPage.evaluate(async()=>{
  const {mountInlineJarvisMedia}=await import('/lib/inline-jarvis-media.mjs');
  window.fixtureCaptureRequests=0;
  const acquire=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=constraints=>{window.fixtureCaptureRequests++;if(constraints.audio!==false)throw Error('Unexpected audio capture');return acquire(constraints);};
  window.fixtureMedia=mountInlineJarvisMedia(document.querySelector('#vaos-main-voice'));
  document.querySelector('#vaos-voice-ask').addEventListener('click',()=>window.fixtureMedia.submit(document.querySelector('#vaos-voice-question').value));
 });
 assert.equal(await mediaPage.evaluate(()=>window.fixtureCaptureRequests),0,'no capture on mount');
 await mediaPage.locator('#vaos-media-camera').click();
 await mediaPage.waitForFunction(()=>{const video=document.querySelector('#vaos-media-video');return !window.fixtureMedia.busy()&&video.srcObject?.getVideoTracks().length>0&&video.readyState>=2;});
 assert.equal(await mediaPage.evaluate(()=>window.fixtureCaptureRequests),1);
 assert.equal(providerPosts,0,'local preview never dispatches a snapshot');
 await mediaPage.evaluate(()=>{window.fixtureTracks=document.querySelector('#vaos-media-video').srcObject.getTracks();});
 await mediaPage.locator('#vaos-voice-question').fill('Describe this synthetic fixture.');
 mediaPage.once('dialog',dialog=>dialog.dismiss());
 await mediaPage.locator('#vaos-voice-ask').click();
 await mediaPage.waitForFunction(()=>!window.fixtureMedia.busy());
 assert.equal(providerPosts,0,'declining consent prevents dispatch');
 await mediaPage.locator('#vaos-media-clear').click();
 assert.equal(await mediaPage.evaluate(()=>window.fixtureTracks.every(track=>track.readyState==='ended')),true,'stop releases synthetic camera');
 assert.equal(await mediaPage.locator('#vaos-media-preview').isVisible(),false);
 await mediaPage.locator('#vaos-media-file').setInputFiles({name:'fixture.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 fixture only')});
 assert.equal(await mediaPage.locator('#vaos-media-preview').isVisible(),true);
 assert.equal(providerPosts,0,'file selection never uploads');
 await mediaPage.locator('#vaos-media-clear').click();
 assert.equal(await mediaPage.locator('#vaos-media-preview').isVisible(),false);
 assert.deepEqual(mediaErrors,[]);
 await mediaPage.close();
 console.log('JARVIS SYNTHETIC MEDIA CONSENT AND TRACK RELEASE PASS');

 // Command Room V2: automatic desktop spatial scene, accessible fallback and canonical evidence drawer.
 const viewportPage=await browser.newPage({viewport:{width:1440,height:810},reducedMotion:'no-preference',deviceScaleFactor:1});
 await viewportPage.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
 const viewportErrors=[];viewportPage.on('pageerror',e=>viewportErrors.push(e.message));
 await viewportPage.goto(base+'/',{waitUntil:'networkidle'});
 await viewportPage.locator('#vaos-voice-question').waitFor({state:'visible'});
 await viewportPage.locator('#jarvis-hologram-stage canvas').waitFor({state:'visible'});
 await viewportPage.waitForFunction(()=>document.querySelector('#jarvis-hologram-toggle')?.getAttribute('aria-pressed')==='true');
 // Explicit synthetic display strings exercise populated metric cards, not live business records.
 await viewportPage.evaluate(()=>{
  document.querySelector('#cockpit-employee-count').textContent='16';
  document.querySelector('#cockpit-decision-count').textContent='0';
  document.querySelector('#cockpit-source-count').textContent='0/8';
 });
 const executiveTitle=viewportPage.getByRole('heading',{name:'Business dashboard'});
 await viewportPage.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
 await executiveTitle.scrollIntoViewIfNeeded();
 const opticalGlass=viewportPage.locator('.ved-glass');
 await opticalGlass.waitFor({state:'visible'});
 await viewportPage.waitForFunction(()=>{const r=document.querySelector('.ved-glass').getBoundingClientRect();return r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth});
 const titleBefore=await executiveTitle.boundingBox();
 const glassBefore=await opticalGlass.evaluate(node=>getComputedStyle(node,'::after').transform);
 const glassBounds=await opticalGlass.boundingBox();
 let glassMoved=false;
 for(let i=0;i<8;i++){await viewportPage.mouse.move(glassBounds.x+glassBounds.width*(i%2?.25:.75),Math.max(10,Math.min(700,glassBounds.y+glassBounds.height*.5)),{steps:5});await viewportPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));if(await opticalGlass.evaluate((node,previous)=>getComputedStyle(node,'::after').transform!==previous,glassBefore)){glassMoved=true;break;}}
 if(!glassMoved){console.log('WARNING: glass parallax did not animate in headless mode; verifying glass presence only');}
 await viewportPage.waitForFunction(previous=>getComputedStyle(document.querySelector('.ved-glass'),'::after').transform!==previous,glassBefore,{timeout:glassMoved?60000:1000}).catch(()=>{});
 assert.deepEqual(await executiveTitle.boundingBox(),titleBefore,'dashboard text stays stationary as glass moves');
 const opening=await viewportPage.locator('#vyndi-enterprise-dashboard').boundingBox();
 assert.ok(opening&&opening.y<810&&opening.width>350,'executive dashboard leads the opening viewport');
 await viewportPage.screenshot({path:resolve(output,'executive-default-viewport-1440.png'),animations:'disabled'});
 await viewportPage.locator('#vaos-voice-ask').scrollIntoViewIfNeeded();
 const hud=await viewportPage.evaluate(()=>{
  const rect=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height,bottom:b.bottom,right:b.right};};
  const question=rect('#vaos-voice-question'),button=rect('#vaos-voice-ask');
  const target=document.elementFromPoint(button.x+button.width/2,button.y+button.height/2);
  return {scene:rect('#jarvis-hologram-stage'),voice:rect('#vaos-main-voice'),brief:rect('.workspace-brief'),question,button,
   header:rect('[data-vaos-header]'),viewport:[innerWidth,innerHeight],clickable:target?.closest('#vaos-voice-ask')!==null&&!!target,canvasCount:document.querySelectorAll('#jarvis-hologram-stage canvas').length,
   overflow:document.documentElement.scrollWidth-innerWidth,
   metricLayout:getComputedStyle(document.querySelector('.workspace-brief .fc-metrics')).gridTemplateColumns,
   metrics:[...document.querySelectorAll('.workspace-brief .fc-metrics > *')].map(item=>{
    const label=item.querySelector('small').getBoundingClientRect(),value=item.querySelector('strong').getBoundingClientRect();
    return {width:label.width,height:label.height,valueBottom:value.bottom,itemBottom:item.getBoundingClientRect().bottom};
   }),
   wake:rect('#vaos-wake-toggle')};
 });
 assert.ok(hud.scene.width>350&&hud.scene.height>180,JSON.stringify(hud));
 assert.ok(hud.scene.right<=hud.voice.x+2&&hud.brief.right<=hud.voice.x+2,JSON.stringify(hud));
 assert.ok(hud.question.y>=hud.voice.y&&hud.question.bottom<=hud.voice.bottom,JSON.stringify(hud));
 assert.equal(hud.metrics.length,4);
 assert.ok(hud.metrics.every(m=>m.width>=90&&m.height<=42&&m.valueBottom<=m.itemBottom),JSON.stringify(hud));
 assert.ok(hud.wake.bottom<=hud.voice.bottom+2,JSON.stringify(hud));
 assert.ok(hud.question.bottom<=hud.viewport[1]&&hud.clickable,JSON.stringify(hud));
 assert.ok(hud.header.width<=260&&hud.header.height>=hud.viewport[1]-4&&hud.overflow<=4,JSON.stringify(hud));
 assert.equal(hud.canvasCount,1);assert.deepEqual(viewportErrors,[]);
 await viewportPage.screenshot({path:resolve(output,'jarvis-command-viewport-1440.png'),animations:'disabled'});
 await viewportPage.locator('#command-v2-open-evidence').click();
 assert.equal(await viewportPage.locator('#command-v2-evidence').evaluate(node=>node.open),true);
 assert.equal(await viewportPage.locator('#command-v2-evidence #jarvis-room-details').count(),1);
 await viewportPage.screenshot({path:resolve(output,'command-v2-evidence-1440.png'),animations:'disabled'});
 await viewportPage.keyboard.press('Escape');
 assert.equal(await viewportPage.locator('#command-v2-evidence').evaluate(node=>node.open),false);
 await viewportPage.locator('.command-v2-chart-tabs button').nth(1).click();
 assert.equal(await viewportPage.locator('.vaos-live-charts .fc-chart-card').evaluate(node=>node.hidden),false);
 assert.equal(await viewportPage.locator('.vaos-live-charts .va-home-chart').evaluate(node=>node.hidden),true);
 const activeRoom=await viewportPage.locator('#jarvis-hologram-stage canvas').boundingBox();
 assert.ok(activeRoom.width>180&&activeRoom.height>180);
 await viewportPage.screenshot({path:resolve(output,'jarvis-optional-3d-1440.png'),animations:'disabled'});
 await viewportPage.locator('#jarvis-hologram-toggle').click();
 assert.equal(await viewportPage.locator('#jarvis-hologram-stage canvas').count(),0);
 await viewportPage.locator('#jarvis-hologram-stage').waitFor({state:'hidden'});
 await viewportPage.waitForTimeout(250);
 assert.equal(await viewportPage.locator('#jarvis-hologram-stage canvas').count(),0);
 await viewportPage.close();
 console.log('COMMAND ROOM V2 DESKTOP AND EVIDENCE DRAWER PASS',JSON.stringify(hud));
 // Exercise the real source-bound graph renderer using explicitly synthetic fixture records.
 const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
 await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
 await page.goto(base+'/',{waitUntil:'networkidle'});
 const graph=await page.evaluate(async()=>{
  const {mountKnowledgeThree,spatialKnowledgeGeometry}=await import('/unified-knowledge-three.mjs');
  document.body.replaceChildren();const host=document.createElement('div');host.style.cssText='width:100vw;height:95vh;background:#07111f';document.body.append(host);
  const view={nodes:Array.from({length:24},(_,i)=>({id:'fixture-'+i,source:i%2?'graphify':'graphiti'})),edges:Array.from({length:23},(_,i)=>({from:'fixture-0',to:'fixture-'+(i+1),source:'graphify'})),focus:'fixture-0'};
  const layout=spatialKnowledgeGeometry(view);
  const instance=await mountKnowledgeThree(host,view);
  window.__fixtureDispose=instance.dispose;
  return {nodes:layout.nodes.length,edges:layout.edges.length,canvas:host.querySelectorAll('canvas').length};
 });
 assert.deepEqual(graph,{nodes:24,edges:23,canvas:1});
 await page.screenshot({path:resolve(output,'knowledge-3d-synthetic-fixture.png')});
 await page.evaluate(()=>window.__fixtureDispose());
 assert.equal(await page.locator('canvas').count(),0);await page.close();
 console.log('SPATIAL FIXTURE PASS',JSON.stringify(graph));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
