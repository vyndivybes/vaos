// M11: exact V8 candidate is accessible to an authenticated founder only.
// It remains an isolated scenario UI; a separate release gate is required for live binding.
export const V8_HOME_CONTROL='founder-preview-default-v1';
const FOUNDER='shyamsundhar1982@gmail.com';
const PREVIEW=new Set(['/v8','/v8/index.html','/vaos-v8','/vaos-v8.html']);
const WORKSPACE=new Set(['/workspace','/workspace.html']);
function normalizedPath(url){
 let path=url.pathname;
 try{path=decodeURIComponent(path)}catch{return path;}
 path=path.replace(/\\/g,'/').replace(/\/{2,}/g,'/');
 return new URL(path,'https://vaos.invalid').pathname.replace(/\/+$/,'').toLowerCase()||'/';
}
export function classifyV8Route(request,env={}){
 const url=new URL(request.url),path=normalizedPath(url);
 if(PREVIEW.has(path))return 'preview';
 if(env?.VAOS_V8_HOME_CONTROL===V8_HOME_CONTROL&&WORKSPACE.has(path)&&url.searchParams.get('legacy')!=='1')return 'default';
 return null;
}
function hold(status,message,headers={}){
 return new Response(message,{status,headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
}
function redirect(request,path){
 return new Response(null,{status:307,headers:{location:new URL(path,request.url).href,'cache-control':'no-store'}});
}
export async function serveV8Home({request,kind,readSession,assetFetcher}){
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
 const headers=new Headers(asset.headers);
 headers.set('cache-control','private, no-store, max-age=0');
 headers.set('pragma','no-cache');headers.set('expires','0');
 headers.set('x-content-type-options','nosniff');headers.set('referrer-policy','no-referrer');
 // Keep the locked prototype separate from operational credentials and API writes.
 // Removing this isolation requires qualification of the live integration, not a UI flag.
 headers.set('content-security-policy',"sandbox allow-scripts allow-downloads; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
 headers.set('x-vaos-workspace-mode','V8_ISOLATED_CANDIDATE');
 headers.set('link','</workspace.html?legacy=1>; rel="alternate"');
 headers.delete('set-cookie');headers.delete('etag');headers.delete('last-modified');
 return new Response(request.method==='HEAD'?null:asset.body,{status:200,headers});
}
