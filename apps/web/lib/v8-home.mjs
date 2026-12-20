// M11: exact V8 candidate is accessible to an authenticated founder only.
// Preview mode stays sandbox-isolated; live-parity mode enables strict same-origin APIs,
// fail-closed session/logout controls, and native 3D twin handoff without altering vaos-v8.html on disk.
import {applyV8KpiFunctionalPatch} from './v8-kpi-functional.mjs';
export const V8_HOME_CONTROL='founder-preview-default-v1';
export const V8_LIVE_PARITY_CONTROL='founder-live-parity-v1';
export const V8_ISOLATED_CSP="sandbox allow-scripts allow-downloads; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
export const V8_LIVE_CSP="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const FOUNDER='shyamsundhar1982@gmail.com';
const PREVIEW=new Set(['/v8','/v8/index.html','/vaos-v8','/vaos-v8.html']);
const WORKSPACE=new Set(['/workspace','/workspace.html']);
const LIVE_RUNTIME_TAG='<script type="module" src="/v8-live-runtime.mjs?v=20261211-navigation2"></script>';
function normalizedPath(url){
 let path=url.pathname;
 try{path=decodeURIComponent(path)}catch{return path;}
 path=path.replace(/\\/g,'/').replace(/\/{2,}/g,'/');
 return new URL(path,'https://vaos.invalid').pathname.replace(/\/+$/,'').toLowerCase()||'/';
}
function readV8Control(env){
 if(typeof env?.VAOS_V8_HOME_CONTROL==='string'&&env.VAOS_V8_HOME_CONTROL)return env.VAOS_V8_HOME_CONTROL;
 if(typeof env?.VAOS_FEATURE_FLAGS==='string'&&env.VAOS_FEATURE_FLAGS){
  try{
   const parsed=JSON.parse(env.VAOS_FEATURE_FLAGS);
   if(parsed&&typeof parsed.VAOS_V8_HOME_CONTROL==='string')return parsed.VAOS_V8_HOME_CONTROL;
  }catch{}
 }
 return null;
}
export function classifyV8Route(request,env={}){
 const url=new URL(request.url),path=normalizedPath(url);
 if(PREVIEW.has(path))return 'preview';
 const control=readV8Control(env);
 if((control===V8_HOME_CONTROL||control===V8_LIVE_PARITY_CONTROL)&&WORKSPACE.has(path)&&url.searchParams.get('legacy')!=='1')return 'default';
 return null;
}
function hold(status,message,headers={}){
 return new Response(message,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
}
function redirect(request,path){
 return new Response(null,{status:307,headers:{location:new URL(path,request.url).href,'cache-control':'no-store'}});
}
export async function serveV8Home({request,kind,readSession,assetFetcher,env={}}){
 if(!['GET','HEAD'].includes(request.method))return hold(405,'Method not allowed',{allow:'GET, HEAD'});
 let session;
 try{session=await readSession(request);}catch{return hold(503,'Session verification unavailable');}
 if(!session||session.authenticated!==true)return redirect(request,'/login');
 if(session.email!==FOUNDER)return kind==='default'?null:hold(403,'Founder access required');
 if(kind==='default')return redirect(request,'/v8');
 let asset;
 try{asset=await assetFetcher(new Request(new URL('/vaos-v8',request.url),{method:request.method}));}
 catch{return hold(503,'Approved V8 asset unavailable');}
 if(asset.status!==200||!/^text\/html(?:;|$)/i.test(asset.headers.get('content-type')||''))return hold(503,'Approved V8 asset unavailable');
 const liveParity=readV8Control(env)===V8_LIVE_PARITY_CONTROL;
 const headers=new Headers(asset.headers);
 headers.set('cache-control','private, no-store, max-age=0');
 headers.set('pragma','no-cache');headers.set('expires','0');
 headers.set('x-content-type-options','nosniff');headers.set('referrer-policy','no-referrer');
 headers.set('content-security-policy',liveParity?V8_LIVE_CSP:V8_ISOLATED_CSP);
 headers.set('x-vaos-workspace-mode',liveParity?'V8_LIVE_PARITY':'V8_ISOLATED_CANDIDATE');
 headers.set('link','</workspace.html?legacy=1>; rel="alternate"');
 headers.delete('set-cookie');headers.delete('etag');headers.delete('last-modified');
 if(request.method==='HEAD')return new Response(null,{status:200,headers});
 if(liveParity){
  let html;
  try{html=applyV8KpiFunctionalPatch(await asset.text());}catch{return hold(503,'Approved V8 KPI source mismatch');}
  if(!/<\/body>/i.test(html))return hold(503,'Approved V8 asset malformed');
  headers.delete('content-length');
  return new Response(html.replace(/<\/body>/i,LIVE_RUNTIME_TAG+'</body>'),{status:200,headers});
 }
 return new Response(asset.body,{status:200,headers});
}
