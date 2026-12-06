// Sequential diagnostic runner; npm test and CI remain release gates.
import {spawn, spawnSync, execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync, renameSync, openSync, closeSync, existsSync, rmSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {platform, release, arch, totalmem} from 'node:os';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (...args) => execFileSync('git', args, {cwd:root, maxBuffer:32<<20});
const sha = git('rev-parse','HEAD').toString().trim();
const evidence = resolve(root, git('rev-parse','--git-path','vaos-regression').toString().trim());
mkdirSync(evidence,{recursive:true});
const stages = JSON.parse(readFileSync(resolve(root,'package.json'),'utf8')).scripts.test.split(' && ');
const known = /^(npm run [\w:-]+|node --test [\w./-]+)$/;
if (!stages.every(stage => known.test(stage))) throw Error('Unsupported canonical test syntax; update qualification runner before execution');
const env = {node:process.version, os:platform(), release:release(), arch:arch(), ram:totalmem(), chrome:process.env.VAOS_CHROME_PATH ?? null};
function fingerprint() {
  const digest = createHash('sha256').update(JSON.stringify({sha,env,stages}));
  const paths = git('ls-files','-z','--cached','--others','--exclude-standard').toString().split('\0').filter(Boolean);
  for (const path of [...new Set([...paths,'node_modules/.package-lock.json'])].sort()) {
    const file = resolve(root,path);
    digest.update(JSON.stringify(path));
    digest.update(existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest() : 'missing');
  }
  return digest.digest('hex');
}
const key = fingerprint();
const dir = resolve(evidence,key);
mkdirSync(dir,{recursive:true});
const selection = process.argv.slice(2);
if (selection.some(item => !stages.includes(item))) throw Error('Arguments must be exact commands from scripts.test');
const limit = Number(process.env.VAOS_STAGE_TIMEOUT_MS ?? 180000);
if (!Number.isSafeInteger(limit) || limit <= 0 || limit > 2147483647) throw Error('Invalid VAOS_STAGE_TIMEOUT_MS');
const file = resolve(dir,'report.json');
const lock = resolve(evidence,'runner.lock');
let lockFd;
try {
  lockFd = openSync(lock,'wx');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.error(`Checkpoint lock exists: ${lock}\nInspect it for owner details (legacy locks may be empty). Remove it only after confirming no checkpoint runner or stage processes are still active, then rerun the same command.`);
  process.exit(1);
}
try {
  writeFileSync(lockFd, JSON.stringify({pid:process.pid,sha,startedAt:new Date().toISOString()})+'\n');
} finally { closeSync(lockFd); }
let child, stopping;
function killTree() {
  if (!child?.pid) return;
  if (platform()==='win32') spawnSync('taskkill.exe',['/pid',String(child.pid),'/T','/F'],{windowsHide:true,timeout:10000});
  else { try { process.kill(-child.pid,'SIGKILL'); } catch (error) { if (error.code!=='ESRCH') throw error; } }
}
for (const sig of ['SIGINT','SIGTERM']) process.on(sig,()=>{stopping=sig;killTree();});
try {
  const report = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : {sha,key,env,stages:stages.map(command=>({command,status:'PENDING'}))};
  function save() {
    writeFileSync(file+'.tmp',JSON.stringify(report,null,2)+'\n'); renameSync(file+'.tmp',file);
    writeFileSync(resolve(dir,'report.md'),`# Segmented VAOS regression\n\nCommit: ${sha}\n\nCanonical npm test and CI are separate release gates.\n\n`+report.stages.map(s=>`- ${s.status} — \`${s.command}\`${s.durationMs===undefined?'':` (${s.durationMs} ms; exit ${s.exitCode ?? 'none'}; ${s.log})`}`).join('\n')+'\n');
  }
  for (const stage of report.stages) if(stage.status==='RUNNING') stage.status='INTERRUPTED';
  save();
  for (const [index,stage] of report.stages.entries()) {
    if(stopping) break;
    if(stage.status==='PASS' || selection.length&&!selection.includes(stage.command)) continue;
    const start=Date.now();
    stage.log=`stage-${String(index+1).padStart(2,'0')}-${start}.log`; stage.status='RUNNING'; stage.startedAt=new Date(start).toISOString(); save();
    const fd=openSync(resolve(dir, stage.log),'w');
    let timedOut=false;
    const result=await new Promise(done=>{
      const [bin,...args]=stage.command.split(' ');
      const winNpm=bin==='npm'&&platform()==='win32';
      child=spawn(winNpm?(process.env.ComSpec||'cmd.exe'):bin==='node'?process.execPath:bin,winNpm?['/d','/s','/c',stage.command]:args,{cwd:root,detached:platform()!=='win32',windowsHide:true,stdio:['ignore',fd,fd]});
      const timeout=setTimeout(()=>{timedOut=true;killTree();},limit);
      child.once('error',error=>{clearTimeout(timeout);done({error:error.message});});
      child.once('close',(code,signal)=>{clearTimeout(timeout);done({code,signal});});
    }).finally(()=>{closeSync(fd);child=undefined;});
    stage.durationMs=Date.now()-start; stage.exitCode=result.code??null; stage.signal=result.signal??null; stage.error=result.error??null;
    const output=readFileSync(resolve(dir,stage.log),'utf8');
    stage.status=timedOut?'TIMEOUT':stopping||result.signal||(result.code>>>0)===0x40010004||(result.code>>>0)===0xc000013a?'INTERRUPTED':result.error?'INFRASTRUCTURE':result.code===0?'PASS':/ERR_ASSERTION|AssertionError/u.test(output)?'ASSERTION_FAILURE':'FAILED_COMMAND';
    if(fingerprint()!==key){stage.status='INPUT_CHANGED';save();break;}
    save();
    console.log(`${stage.status} ${stage.command} (${stage.durationMs} ms)`);
    if(stage.status!=='PASS') break;
  }
  console.log(file);
  if(report.stages.some(stage=>stage.status!=='PASS')) process.exitCode=1;
} finally { rmSync(lock); }
