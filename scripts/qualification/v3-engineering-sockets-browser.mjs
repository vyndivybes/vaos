// Real V3 HTML, modules and CSS against isolated, denied-by-default API fixtures.
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const root=resolve('apps/web'),output=resolve('qualification-evidence/immersive-visual');
await mkdir(output,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.glb':'model/gltf-binary','.json':'application/json','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname.startsWith('/api/')){
   if(req.method==='GET'&&url.pathname==='/api/session'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({authenticated:true}));return;}
   res.writeHead(403);res.end('Isolated fixture denies source and mutation APIs');return;
  }
  const relative=url.pathname==='/v3/'?'v3/index.html':decodeURIComponent(url.pathname).replace(/^\/+/,'');
  const path=resolve(root,relative);
  if(!path.startsWith(root+sep))throw Error('outside fixture root');
  const body=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Unavailable');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const [width,height] of [[1366,768],[390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  await page.goto(base+'/v3/',{waitUntil:'domcontentloaded'});
  const banner=page.locator('.v3-engineering-banner button');
  await banner.waitFor({state:'visible'});
  await banner.click();
  const view=page.locator('#view-engineering');
  await view.waitFor({state:'visible'});
  assert.equal(await view.locator('.v3-socket-card').count(),10);
  assert.match(await view.locator('[data-socket-id="vaea-cad"]').textContent(),/AWAITING HANDOFF/);
  assert.match(await view.locator('[data-socket-id="vaea-laminate"]').textContent(),/AWAITING HANDOFF/);
  assert.match(await view.locator('[data-socket-id="factory-process"]').textContent(),/SCENARIO AVAILABLE/);
  assert.match(await view.locator('[data-socket-id="shared-canvas"]').textContent(),/SCENARIO AVAILABLE/);
  assert.equal(await view.locator('[data-socket-id="vaea-cad"] a').getAttribute('href'),'/factory-command-v5.html#command-product-panel');
  await view.locator('[data-socket-id="vaea-cad"] summary').click();
  assert.equal(await view.locator('[data-socket-id="vaea-cad"] details').evaluate(el=>el.open),true);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+4),'no horizontal overflow');
  await page.screenshot({path:resolve(output,'v3-engineering-progress-'+width+'.png'),animations:'disabled'});
  await page.goto(base+'/v3/#engineering',{waitUntil:'domcontentloaded'});
  await view.waitFor({state:'visible'});
  assert.equal(await view.locator('.v3-socket-card').count(),10);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('V3 ENGINEERING PROGRESS BROWSER PASS',width,height);
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
