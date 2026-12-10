// Isolated route visibility qualification. No production credentials, sources, or hardware.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('apps/web'),output=resolve('qualification-evidence/immersive-visual');
await mkdir(output,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.glb':'model/gltf-binary','.json':'application/json'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname.startsWith('/api/')){res.writeHead(403);res.end('Fixture denies live APIs');return;}
  const relative=url.pathname==='/v3/'?'v3/index.html':decodeURIComponent(url.pathname).replace(/^\/+/,'');
  const path=resolve(root,relative);if(!path.startsWith(root+sep))throw Error('outside root');
  const data=await readFile(path);
  res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end('Fixture unavailable');}
});
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)});
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{}),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 for(const [width,height] of [[1366,768],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},javaScriptEnabled:false,reducedMotion:'reduce'});
  const page=await context.newPage();
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  for(const route of ['/v3/','/factory-command-v5.html','/factory-twin.html','/product-twin.html']){
   await page.goto(base+route,{waitUntil:'domcontentloaded'});
   const nav=page.locator('[data-twin-access]:visible').first();
   await nav.waitFor({state:'visible'});
   assert.equal(await nav.locator('a[href="/factory-command-v5.html"]').count(),1);
   assert.equal(await nav.locator('a[href="/factory-command-v5.html#command-product-panel"]').count(),1);
   assert.equal(await nav.locator('a[href="/factory-twin.html"]').count(),1);
   await nav.locator('a[href="/factory-command-v5.html"]').scrollIntoViewIfNeeded();
   const link=nav.locator('a[href="/factory-command-v5.html"]');
   await link.click({trial:true});
   await page.screenshot({path:resolve(output,'twin-recovery-'+width+'-'+route.replace(/[^a-z0-9]/gi,'_')+'.png'),animations:'disabled'});
  }
  await context.close();
  const live=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});
  const p=await live.newPage();
  let sessionStatus=503;
  await p.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin!==base)return route.abort();
   if(u.pathname==='/api/session')return route.fulfill({status:sessionStatus,contentType:'application/json',body:JSON.stringify({authenticated:false})});
   if(u.pathname.startsWith('/api/'))return route.fulfill({status:403,body:'Fixture denies live APIs'});
   return route.continue();
  });
  await p.goto(base+'/factory-command-v5.html',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.getElementById('command-auth-status')?.textContent.includes('HTTP 503'));
  assert.equal(await p.locator('#command-main').isHidden(),true);
  assert.equal(await p.locator('#command-auth [data-twin-access]').isVisible(),true);
  assert.equal(await p.locator('[data-galactic-canvas]').count(),0);
  sessionStatus=401;await p.reload({waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>document.getElementById('command-auth-status')?.textContent.includes('Sign in again'));
  assert.equal(await p.locator('#command-main').isHidden(),true);
  await live.close();
  console.log('TWIN NAVIGATION AND FAIL-CLOSED RECOVERY PASS',width,height);
 }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
