// Local-only authenticated UI simulation. Never serves or reads production data.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {buildWorkspaceModel} from '../../apps/web/lib/workspace-model.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../apps/web');
const model = buildWorkspaceModel({agents:[], approvals:[], events:[]});
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.webp':'image/webp','.svg':'image/svg'};
const server = createServer(async (req,res) => {
  const {pathname} = new URL(req.url,'http://localhost');
  if (pathname.startsWith('/api/')) {
    const authorized = req.headers.cookie === 'p05=simulation' && req.method === 'GET';
    const data = pathname === '/api/control-plane' ? {model,session:{email:'local-simulation@example.invalid'}}
      : pathname === '/api/session' ? {authenticated:true} : null;
    res.writeHead(!authorized ? 401 : data ? 200 : 503, {'Content-Type':'application/json'});
    return res.end(JSON.stringify(authorized && data || {error:{code:'LOCAL_FIXTURE_UNAVAILABLE'}}));
  }
  const routes = {'/login':'/index.html','/workspace':'/workspace.html'};
  const path = resolve(root, '.' + (routes[pathname] || pathname));
  if (!path.startsWith(root + sep)) return res.writeHead(404).end();
  try { const bytes = await readFile(path); res.writeHead(200,{'Content-Type':types[extname(path)] || 'application/octet-stream'}).end(bytes); }
  catch {res.writeHead(404).end();}
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch();
  const context = await browser.newContext({reducedMotion:'reduce'});
  await context.route('**/*',route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  await page.goto(origin + '/workspace');
  await page.waitForURL('**/login');
  await context.addCookies([{name:'p05',value:'simulation',url:origin}]);
  const themes=['obsidian','galactic','industrial','executive-light','spatial-glass'];
  const colors = new Set();
  for (const path of ['/workspace','/visual-intelligence.html?viz=evidence','/founder-console.html','/factory-command-v5.html']) {
    for (const width of [390, 1440]) {
      await page.setViewportSize({width,height:900});
      console.log(`Checking ${path} at ${width}px`);
      await page.goto(origin + path,{waitUntil:'domcontentloaded'});
      await page.locator('main').waitFor();
      const skip = page.getByRole('link',{name:'Skip to main content'});
      await skip.focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement.tagName), 'MAIN');
      await page.keyboard.press('Control+k');
      const directory=page.locator('.vaos-workspace-directory');
      await directory.waitFor();
      assert.ok(await directory.getByRole('link',{name:'Mission tracking'}).isVisible());
      assert.equal(await directory.getByRole('link',{name:'Tenant admin'}).isVisible(),false);
      const search=directory.getByRole('searchbox');
      await search.fill('mission tracking');
      await page.keyboard.press('ArrowDown');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Mission tracking');
      const bounds=await directory.boundingBox();
      assert.ok(bounds.x>=-1 && bounds.x+bounds.width<=width+1, JSON.stringify({path,width,bounds}));
      const outline=await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
      assert.equal(outline,'solid');
      for(const theme of themes){
        await page.evaluate(theme => document.documentElement.dataset.theme=theme,theme);
        colors.add(await directory.evaluate(el => getComputedStyle(el).backgroundColor));
      }
      assert.equal(await search.evaluate(el => getComputedStyle(el).transitionProperty),'none');
      await page.keyboard.press('Escape');
      assert.equal(await page.evaluate(() => document.activeElement.tagName),'SUMMARY');
      assert.equal(await directory.isVisible(),false);
      console.log(`PASS ${path} at ${width}px (local simulated session)`);
    }
  }
  assert.ok(colors.size>=4,`Expected distinct semantic surfaces, found ${[...colors]}`);
  console.log(`PASS session denial and ${colors.size} distinct directory surface colors across ${themes.length} themes`);
} finally {await browser?.close(); await new Promise(resolve => {server.close(resolve);server.closeAllConnections();});}
