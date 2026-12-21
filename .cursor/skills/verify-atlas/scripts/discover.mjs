// Read-only checkout discovery; no network, secrets, child service launch or writes.
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:20*1024*1024}).trim();
const root=git('rev-parse','--show-toplevel');
const sha=git('rev-parse','HEAD');
const paths=git('ls-tree','-r','--name-only',sha).split('\n').filter(Boolean);
const pkg=JSON.parse(readFileSync(resolve(root,'package.json'),'utf8'));
const worker=readFileSync(resolve(root,'apps/web/cloudflare-worker.mjs'),'utf8');
const routes=[...worker.matchAll(/^\s*'([^']*\/api\/[^']+)':\s*(\w+),/gm)].map(m=>({path:m[1],handler:m[2]}));
if(worker.includes("'/api/slack/events'")) routes.push({path:'/api/slack/events',handler:'special path'});
const expected='6546fe25da8c59f06f3ea26db3775d527c4458f2';
const results={sha,baseline:expected,changed:sha!==expected,dirty:!!git('status','--porcelain'),node:process.version,
  lock:existsSync(resolve(root,'package-lock.json')),dependenciesPresent:existsSync(resolve(root,'node_modules')),
  v9Paths:paths.filter(p=>/v9/i.test(p)&&!p.startsWith('.cursor/skills/verify-atlas/')),
  counts:{files:paths.length,tests:paths.filter(p=>/\.test\.[cm]?[jt]s$/.test(p)).length,migrations:paths.filter(p=>p.startsWith('supabase/migrations/')).length,workflows:paths.filter(p=>p.startsWith('.github/workflows/')).length},
  scripts:Object.keys(pkg.scripts||{}),routes,unverified:['dependency health','database','authentication','browser','live integrations']};
console.log(JSON.stringify(results,null,2));
