/**
 * Route OIDC provider calls over the existing Cloudflare VYNDI service binding.
 * Public workers.dev fetches between same-account Workers may fail at runtime.
 * Restrict every destination before handing a Request to the trusted binding.
 */
const ISSUER='https://vyndios.vayushastr.workers.dev/api/auth';
const ROUTES=new Set([
 '/api/auth/.well-known/openid-configuration',
 '/api/auth/oauth2/token',
 '/api/auth/jwks',
 '/api/auth/oauth2/jwks',
 '/api/auth/oauth2/userinfo',
]);
export function createFounderOidcServiceFetcher(env) {
 return async function providerServiceFetch(input,init={}) {
  let url;
  try {url=new URL(input);}
  catch {throw Error('OIDC_PROVIDER_TRANSPORT_REJECTED');}
  if(url.origin!==new URL(ISSUER).origin||url.protocol!=='https:'||
    !ROUTES.has(url.pathname)||url.search||url.hash||
    url.username||url.password)
    throw Error('OIDC_PROVIDER_TRANSPORT_REJECTED');
  if(!env?.VYNDI||typeof env.VYNDI.fetch!=='function')
    throw Error('OIDC_PROVIDER_TRANSPORT_UNAVAILABLE');
  const method=String(init.method||'GET').toUpperCase();
  if((url.pathname==='/api/auth/oauth2/token')!== (method==='POST'))
    throw Error('OIDC_PROVIDER_TRANSPORT_REJECTED');
  if(!['GET','POST'].includes(method))
    throw Error('OIDC_PROVIDER_TRANSPORT_REJECTED');
  // Forward the POST form and Basic auth only to the pinned token endpoint.
  // A service binding bypasses the public cache. Cloudflare's RequestInit
  // does not accept all browser cache modes; remove the unused cache option.
  // Restrict the remainder to explicit safe Request fields instead of spreading
  // arbitrary providerJson transport properties into the Worker Request.
  const headers=new Headers(init.headers||{});
  const request=new Request(url.href,{
    // Cloudflare Workers does not implement Request.redirect='error'. Use
    // manual so any 3xx is returned without following it; providerJson's
    // response.ok check then rejects the redirect before token handling.
    method,headers,redirect:'manual',
    ...(method==='POST'?{body:init.body}:{}),
    ...(init.signal?{signal:init.signal}:{}),
  });
  return env.VYNDI.fetch(request);
 };
}
