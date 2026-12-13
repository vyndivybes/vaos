import http from 'node:http';
import {randomBytes,randomUUID,timingSafeEqual,createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {readFile,writeFile,mkdir,unlink} from 'node:fs/promises';
import {resolve,extname,dirname,delimiter} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const execFileAsync=promisify(execFile);
const freecadWorker=fileURLToPath(new URL('../../factory-twin/cad-altitude/harness/freecad_worker.py',import.meta.url));
function findCalculixCmd(){
 const candidates=[process.env.CALCULIX_CCX,'C:\\Program Files\\CalculiX\\ccx.exe','C:\\Program Files\\FreeCAD 26.3\\bin\\ccx.exe','C:\\Program Files\\FreeCAD 1.0\\bin\\ccx.exe','C:\\Program Files\\FreeCAD 0.21\\bin\\ccx.exe'].filter(Boolean);
 return candidates.find(p=>existsSync(p))||null;
}
function findFreecadCmd(){
 const candidates=[process.env.FREECAD_CMD,'C:\\Program Files\\FreeCAD 26.3\\bin\\freecadcmd.exe','C:\\Program Files\\FreeCAD 1.0\\bin\\freecadcmd.exe','C:\\Program Files\\FreeCAD 0.21\\bin\\freecadcmd.exe','C:\\Program Files\\FreeCAD 0.20\\bin\\freecadcmd.exe'].filter(Boolean);
 return candidates.find(p=>existsSync(p))||null;
}
import {openStore} from './store.mjs';
import {createJobs,createScheduler,routineKinds} from './jobs.mjs';
import {createActions,text} from './actions.mjs';
import {pythonOperation} from './python.mjs';
import {proposeSkill,validateSkill,skillHash,testSkill} from './forge.mjs';
import {lockDataDirectory} from './lock.mjs';
import {createConversationMemory} from './conversation-memory.mjs';
import {createNeuralVoice,cleanupNeuralAudio} from './neural-voice.mjs';
import {assembleVariant,validateAssemblyRequest} from './freecad-assembly.mjs';
import {inspectExternalSolvers} from './external-solvers.mjs';

const web=fileURLToPath(new URL('../web/',import.meta.url));
const tokenEqual=(left,right)=>{const a=Buffer.from(left),b=Buffer.from(right);return a.length===b.length&&timingSafeEqual(a,b);};
const error=(code,status=400)=>Object.assign(Error(code),{status});
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw error('JSON_REQUIRED',415);
 let size=0,chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>15000000)throw error('REQUEST_TOO_LARGE',413);chunks.push(chunk);}
 try{const data=JSON.parse(Buffer.concat(chunks));if(!data||typeof data!=='object'||Array.isArray(data))throw Error();return data;}catch{throw error('JSON_INVALID');}
}
export async function createCompanion({dataDir,token=randomBytes(32).toString('base64url'),python,modelDir=resolve(dataDir,'models','tiny.en'),neuralModelDir=resolve(dataDir,'models','kokoro'),tenantId='local-personal',subject='local-owner',memoryPrincipals=[],chromePath,run,allowLoopbackForTests=false}={}){
 for(const part of ['','artifacts','uploads','ocr-cache'])await mkdir(resolve(dataDir,part),{recursive:true});
 const releaseLock=lockDataDirectory(dataDir);
 let store;try{store=openStore(resolve(dataDir,'companion.sqlite'));}catch(error){releaseLock();throw error;}
 let memory;try{await cleanupNeuralAudio(dataDir);memory=createConversationMemory(store.db);memory.getPolicy({tenantId,subject,role:'owner'});}catch(error){store.close();releaseLock();throw error;}
 const neural=createNeuralVoice({dataDir,python,modelDir:neuralModelDir});
 const localOwner={tenantId,subject,role:'owner'};
 const actions=run||createActions({dataDir,store,python,modelDir,chromePath,allowLoopbackForTests});
 const jobs=createJobs({store,run:actions}),scheduler=createScheduler({store,jobs});
 let pythonStatus={};try{pythonStatus=await pythonOperation('status',{}, {python,timeout:10000});}catch{}
 const capabilities={documents:{xlsx:true,pdf:true,docx:!!pythonStatus.docx},ocr:true,browser:!!chromePath&&existsSync(chromePath),desktop:process.platform==='win32'&&!!pythonStatus.pyautogui,voice:!!pythonStatus.faster_whisper&&existsSync(resolve(modelDir,'model.bin')),neuralVoice:!!pythonStatus.kokoro_onnx&&['manifest.json','kokoro-v1.0.onnx','voices-v1.0.bin'].every(f=>existsSync(resolve(neuralModelDir,f))),conversationMemory:true,memory:true,routines:true,forge:true};
 const trustedOrigins=new Set(['https://vaos.vayushastr.workers.dev']);
 let localOrigin;
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
 const server=http.createServer(async(req,res)=>{
  try{
   if(req.headers.host!==new URL(localOrigin).host)throw error('HOST_DENIED',403);
   const origin=req.headers.origin;
   if(origin&&!trustedOrigins.has(origin)&&origin!==localOrigin)throw error('ORIGIN_DENIED',403);
   if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Expose-Headers','X-VAOS-Voice-Provider, X-VAOS-Voice-Profile');}
   if(req.method==='OPTIONS'){
    res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Private-Network':'true','Access-Control-Max-Age':'300'});res.end();return;
   }
   const url=new URL(req.url,localOrigin),path=url.pathname;
   if(path.startsWith('/api/')){
    const authorization=req.headers.authorization||'';
    const paired=tokenEqual(authorization,'Bearer '+token);
    const principal=paired?localOwner:memoryPrincipals.find(p=>tokenEqual(authorization,'Bearer '+p.token));
    if(path.startsWith('/api/conversation-memory')){
     if(!principal)throw error('PAIRING_REQUIRED',401);
     if(req.method==='GET'&&path==='/api/conversation-memory')return json(res,200,memory.recall(principal,url.searchParams.get('q')||''));
     if(req.method==='GET'&&path==='/api/conversation-memory/policy')return json(res,200,memory.getPolicy(principal));
     if(req.method==='GET'&&path==='/api/conversation-memory/audit')return json(res,200,memory.audit(principal));
     if(req.method==='GET'&&path==='/api/conversation-memory/reviews')return json(res,200,memory.reviews(principal));
     if(req.method==='POST'){
      const data=await body(req);
      if(path==='/api/conversation-memory/import/prepare')return json(res,200,memory.prepareImport(principal,data));
      if(path==='/api/conversation-memory/policy/prepare')return json(res,200,memory.preparePolicy(principal,data));
      if(path==='/api/conversation-memory/approve'){
       if(!paired||origin!==localOrigin)throw error('LOCAL_MEMORY_APPROVAL_REQUIRED',403);
       return json(res,200,memory.approve(principal,data));
      }
      if(path==='/api/conversation-memory/clear'){
       if(data.confirm!=='DELETE SAVED CONVERSATIONS')throw error('MEMORY_CONFIRMATION_REQUIRED');
       return json(res,200,memory.clear(principal));
      }
     }
     const match=path.match(/^\/api\/conversation-memory\/([a-f0-9-]{36})$/);
     if(match&&req.method==='DELETE')return json(res,200,memory.remove(principal,match[1]));
     throw error('NOT_FOUND',404);
    }
    if(!paired)throw error('PAIRING_REQUIRED',401);
    if(req.method==='GET'&&path==='/api/status')return json(res,200,{version:'0.1.0',conversationToolProtocol:1,reviewedDocuments:true,capabilities,local:true,memoryScope:{tenantId,subject},voiceBackend:{provider:'kokoro-onnx',profile:'vaos-cinematic-v1',platformFallback:false}});
    if(req.method==='POST'&&path==='/api/voice/synthesize'){
     if(!capabilities.neuralVoice)throw error('NEURAL_SETUP_REQUIRED',503);
     const data=await body(req),abort=new AbortController();
     const closed=()=>{if(!res.writableEnded)abort.abort();};res.once('close',closed);
     try{const audio=await neural.synthesize(data,abort.signal);if(!res.destroyed){res.writeHead(200,{'Content-Type':'audio/wav','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-VAOS-Voice-Provider':'kokoro-onnx','X-VAOS-Voice-Profile':'vaos-cinematic-v1'});res.end(audio);}}finally{res.removeListener('close',closed);}
     return;
    }
    if(req.method==='POST'&&path==='/api/shutdown'){const data=await body(req);if(data.confirm!=='STOP COMPANION')throw error('STOP_CONFIRMATION_REQUIRED');json(res,200,{stopped:true});setImmediate(()=>void close());return;}
    if(req.method==='POST'&&path==='/api/revoke'){jobs.stopAll();neural.cancel();token=randomBytes(32).toString('base64url');return json(res,200,{revoked:true});}
    if(req.method==='GET'&&path==='/api/jobs')return json(res,200,jobs.list());
    if(req.method==='POST'&&path==='/api/jobs'){
     const data=await body(req);return json(res,202,jobs.submit(data.kind,data.input,{requireReview:data.requireReview===true}));
    }
    const jobMatch=path.match(/^\/api\/jobs\/([a-f0-9-]{36})(?:\/(approve|stop))?$/);
    if(jobMatch){
     if(req.method==='GET'&&!jobMatch[2]){const job=jobs.get(jobMatch[1]);if(!job)throw error('JOB_NOT_FOUND',404);return json(res,200,job);}
     if(req.method==='POST'&&jobMatch[2]==='stop')return json(res,200,{stopped:jobs.stop(jobMatch[1])});
     if(req.method==='POST'&&jobMatch[2]==='approve'){const data=await body(req);if(data.confirm!=='RUN LOCAL ACTION')throw error('ACTION_CONFIRMATION_REQUIRED');return json(res,200,jobs.approve(jobMatch[1],data.hash));}
    }
    if(path==='/api/memories'){
     if(req.method==='GET')return json(res,200,store.memories((url.searchParams.get('q')||'').slice(0,200)));
     if(req.method==='POST'){const data=await body(req);if(data.id&&!/^[a-f0-9-]{36}$/.test(data.id))throw error('MEMORY_ID_INVALID');return json(res,200,store.saveMemory({id:data.id,title:text(data.title,200),body:text(data.body,6000)}));}
    }
    const memoryMatch=path.match(/^\/api\/memories\/([a-f0-9-]{36})$/);
    if(memoryMatch&&req.method==='DELETE')return json(res,200,{deleted:store.deleteMemory(memoryMatch[1])});
    if(path==='/api/routines'){
     if(req.method==='GET')return json(res,200,store.routines());
     if(req.method==='POST'){
      const r=await body(req);if(!routineKinds.has(r.kind))throw error('ROUTINE_OPERATION_DENIED');
      if(JSON.stringify(r.input||{}).length>20000)throw error('ROUTINE_INPUT_TOO_LARGE');
      const eventName=r.eventName?text(r.eventName,64):null;
      const intervalMs=eventName?null:Number(r.intervalMs);
      if(eventName&&!/^[a-z][a-z0-9.-]*$/.test(eventName)||!eventName&&(!Number.isInteger(intervalMs)||intervalMs<60000||intervalMs>31536000000))throw error('ROUTINE_TRIGGER_INVALID');
      return json(res,201,store.saveRoutine({id:randomUUID(),title:text(r.title,200),kind:r.kind,input:r.input||{},intervalMs,eventName,nextAt:intervalMs?Date.now()+intervalMs:null}));
     }
    }
    const routineMatch=path.match(/^\/api\/routines\/([a-f0-9-]{36})$/);
    if(routineMatch&&req.method==='DELETE')return json(res,200,{deleted:store.deleteRoutine(routineMatch[1])});
    if(path==='/api/events'&&req.method==='POST'){const data=await body(req);scheduler.event(text(data.name,64),text(data.id,100));return json(res,202,{accepted:true});}
    if(path==='/api/skills'&&req.method==='GET')return json(res,200,store.skills());
    if(path==='/api/skills/propose'&&req.method==='POST'){
     const data=await body(req),definition=data.definition?validateSkill(data.definition):proposeSkill(data);
     if(!Array.isArray(data.tests)||!data.tests.length||data.tests.length>10)throw error('SKILL_TESTS_REQUIRED');
     const results=await testSkill(definition,data.tests);
     const skill={id:randomUUID(),definition,hash:skillHash(definition),state:results.every(t=>t.passed)?'tested':'failed'};
     store.saveSkill(skill);return json(res,200,{...skill,tests:results});
    }
    const skillMatch=path.match(/^\/api\/skills\/([a-f0-9-]{36})\/approve$/);
    if(skillMatch&&req.method==='POST'){
     const data=await body(req),skill=store.skills().find(s=>s.id===skillMatch[1]);
     if(!skill||skill.state!=='tested'||skill.hash!==data.hash||skillHash(skill.definition)!==data.hash)throw error('SKILL_REVIEW_INVALID');
     skill.state='approved';store.saveSkill(skill);return json(res,200,skill);
    }
    const revokeSkill=path.match(/^\/api\/skills\/([a-f0-9-]{36})\/revoke$/);
    if(revokeSkill&&req.method==='POST'){
     const data=await body(req),skill=store.skills().find(s=>s.id===revokeSkill[1]);
     if(!skill||skill.state!=='approved'||data.hash!==skill.hash)throw error('SKILL_REVIEW_INVALID');
     skill.state='revoked';store.saveSkill(skill);return json(res,200,skill);
    }
    if(path==='/api/artifacts'&&req.method==='GET')return json(res,200,store.artifacts());
    const artifactMatch=path.match(/^\/api\/artifacts\/([a-f0-9-]{36}\.(?:docx|xlsx|pdf|bin))$/);
    if(artifactMatch&&req.method==='DELETE'){
     await unlink(resolve(dataDir,'artifacts',artifactMatch[1])).catch(e=>{if(e.code!=='ENOENT')throw e;});
     return json(res,200,{deleted:store.deleteArtifact(artifactMatch[1])});
    }
    if(artifactMatch&&req.method==='GET'){
     const data=await readFile(resolve(dataDir,'artifacts',artifactMatch[1]));
     res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="'+artifactMatch[1]+'"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);return;
    }
    if(req.method==='GET'&&path==='/api/solvers/health'){
     return json(res,200,await inspectExternalSolvers({findFreecad:findFreecadCmd,findCalculix:findCalculixCmd}));
    }
    if(req.method==='GET'&&path==='/api/fea/health'){
     const ccx=findCalculixCmd();
     return json(res,200,{ok:true,available:Boolean(ccx),ccx});
    }
    if(req.method==='POST'&&path==='/api/fea/solve-zone'){
     const ccx=findCalculixCmd();
     if(!ccx)throw error('CALCULIX_UNAVAILABLE',503);
     const data=await body(req);
     const zone=text(data.zone||'DT',16),grade=text(data.grade||'T800H',24);
     const E1=Number(data.E1)||168e9,E2=Number(data.E2)||10e9,nu12=Number(data.nu12)||0.3,tMm=Number(data.thicknessMm)||2.06;
     const id=randomUUID(),jobBase=resolve(dataDir,'uploads','fea_'+id),inpPath=jobBase+'.inp',datPath=jobBase+'.dat';
     const inp=['*HEADING','VAOS '+zone+' '+grade,'*NODE','1,0,0,0','2,0.5,0,0','3,0.5,0.05,0','4,0,0.05,0','*ELEMENT,TYPE=S4,ELSET=EALL','1,1,2,3,4','*SHELL SECTION,ELSET=EALL,MATERIAL=CFRP',String(tMm/1000),'*MATERIAL,NAME=CFRP','*ELASTIC,TYPE=ENGINEERING CONSTANTS',`${E1},${E2},${E2},${nu12},${nu12},${nu12},${E2*0.5},${E2*0.5}`,`${E2*0.4},293`,'*BOUNDARY','1,1,6','4,1,6','*STEP','*STATIC','*CLOAD','2,3,-500','3,3,-500','*NODE PRINT,NSET=NALL','U','*EL PRINT,ELSET=EALL','S','*END STEP'].join('\n');
     try{
      await writeFile(inpPath,inp,'utf8');
      await execFileAsync(ccx,[jobBase],{cwd:resolve(dataDir,'uploads'),env:{...process.env,PATH:dirname(ccx)+delimiter+(process.env.PATH||'')},timeout:30000,windowsHide:true});
      const dat=await readFile(datPath,'utf8').catch(()=>'');
      return json(res,200,{ok:true,solver:'CalculiX',zone,grade,datPreview:dat.slice(0,1200)});
     }finally{
      for(const ext of ['.inp','.dat','.frd','.sta','.cvg'])await unlink(jobBase+ext).catch(()=>{});
     }
    }
    if(req.method==='GET'&&path==='/api/freecad/health'){
     const freecadCmd=findFreecadCmd();
     return json(res,200,{ok:true,available:Boolean(freecadCmd&&existsSync(freecadWorker)),assemblyAvailable:Boolean(freecadCmd&&existsSync(fileURLToPath(new URL('../../factory-twin/cad-altitude/harness/freecad_assembly_worker.py',import.meta.url)))),workerScriptExists:existsSync(freecadWorker)});
    }
    if(req.method==='POST'&&path==='/api/freecad/assemble-variant'){
     const freecadCmd=findFreecadCmd();
     if(!freecadCmd)throw error('FREECAD_UNAVAILABLE',503);
     const parts=validateAssemblyRequest(await body(req));
     return json(res,200,await assembleVariant({dataDir,freecadCmd,parts}));
    }
    if(req.method==='POST'&&path==='/api/freecad/inspect-step'){
     const freecadCmd=findFreecadCmd();
     if(!freecadCmd||!existsSync(freecadWorker))throw error('FREECAD_UNAVAILABLE',503);
     const data=await body(req);
     const filename=text(data.filename||'upload.step',180);
     if(!/\.(step|stp)$/i.test(filename))throw error('STEP_FILE_REQUIRED');
     if(typeof data.contentBase64!=='string'||!data.contentBase64.length||data.contentBase64.length>35000000)throw error('STEP_PAYLOAD_INVALID');
     const role=/^[a-z_]{2,32}$/.test(String(data.role||''))?data.role:'frame';
     const id=randomUUID(),stepPath=resolve(dataDir,'uploads',id+'.step'),outPath=resolve(dataDir,'uploads',id+'.json'),glbPath=resolve(dataDir,'uploads',id+'.glb');
     try{
      const step=Buffer.from(data.contentBase64,'base64');
      if(!step.length||step.length>10000000||step.toString('base64')!==data.contentBase64||!step.subarray(0,128).toString('utf8').trimStart().startsWith('ISO-10303-21;'))throw error('STEP_CONTENT_INVALID');
      await writeFile(stepPath,step);
      await execFileAsync(freecadCmd,[freecadWorker,stepPath,role,outPath,'--glb',glbPath],{timeout:60000,windowsHide:true});
      const parsed=JSON.parse(await readFile(outPath,'utf8'));
      if(parsed.worker_ok!==true)throw error('FREECAD_INSPECTION_FAILED',422);
      const {step:temporaryPath,...receipt}=parsed;
      return json(res,200,{ok:true,filename,...receipt,sha256:createHash('sha256').update(step).digest('hex'),productionAuthorized:false});
     }finally{
      await unlink(stepPath).catch(()=>{});
      await unlink(outPath).catch(()=>{});
      await unlink(glbPath).catch(()=>{});
     }
    }
    throw error('NOT_FOUND',404);
   }
   const asset=path==='/'?'/skills.html':path;
   const allowed=new Set(['/skills.html','/skills.mjs','/skills.css','/skills-map.mjs','/conversation-memory.css','/lib/local-neural-speech.mjs','/lib/hosted-speech.mjs','/lib/conversation-memory-ui.mjs','/assets/vayu-shastr-original.webp','/vendor/three.module.min.js','/vendor/three.core.min.js']);
   if(req.method!=='GET'||!allowed.has(asset))throw error('NOT_FOUND',404);
   const data=await readFile(resolve(web,'.'+asset));
   res.writeHead(200,{'Content-Type':{'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.webp':'image/webp'}[extname(asset)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; connect-src 'self'; img-src 'self' blob:; style-src 'self'; script-src 'self'; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"});res.end(data);
  }catch(e){json(res,e.status||400,{error:/^[A-Z][A-Z0-9_]{2,90}$/.test(e.message)?e.message:'REQUEST_FAILED'});}
 });
 let timer,memoryTimer,closing;
 function close(){
  if(!closing)closing=(async()=>{clearInterval(timer);clearInterval(memoryTimer);neural.cancel();jobs.stopAll();await jobs.idle();await new Promise(r=>server.close(r));store.close();releaseLock();})();
  return closing;
 }
 return {
  server,store,jobs,scheduler,capabilities,
  async listen(port=47831){try{await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,'127.0.0.1',ok);});}catch(error){store.close();releaseLock();throw error;}localOrigin='http://127.0.0.1:'+server.address().port;timer=setInterval(()=>{try{scheduler.tick();}catch{}},1000);memoryTimer=setInterval(()=>{try{memory.sweep();}catch{console.error('MEMORY_RETENTION_SWEEP_FAILED');}},60000);return {origin:localOrigin,token};},
  close
 };
}
