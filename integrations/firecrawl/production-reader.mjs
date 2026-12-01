// Candidate server-side Production credential resolver. Not an activated route.
import {createPublicResearchReader} from './public-research.mjs';
import {createInfisicalSecretResolver} from '../infisical/secret-resolver.mjs';
import {createInfisicalApiTransport} from '../infisical/api-transport.mjs';
import {createGovernedHttpTransport} from '../../platform/execution/governed-http-transport.mjs';
const BINDING='secret:firecrawl:api';
export function createFirecrawlProductionReader({env,authorize,reserve,recordAudit,fetchImpl=globalThis.fetch}={}){
 if(!env||['FIRECRAWL_INFISICAL_CLIENT_ID','FIRECRAWL_INFISICAL_CLIENT_SECRET','FIRECRAWL_INFISICAL_PROJECT_ID'].some(k=>typeof env[k]!=='string'||!env[k].trim())||typeof recordAudit!=='function')throw Error('FIRECRAWL_BINDING_HOLD');
 const base=env.FIRECRAWL_INFISICAL_BASE_URL||'https://app.infisical.com';
 if(!['https://app.infisical.com','https://us.infisical.com'].includes(base))throw Error('FIRECRAWL_BINDING_HOLD');
 const transport=createInfisicalApiTransport({baseUrl:base,httpTransport:createGovernedHttpTransport({
  allowedOrigins:[base],fetchImpl,maxResponseBytes:131072,maxRequestBytes:32768
 })});
 const resolver=createInfisicalSecretResolver({
  bootstrapIdentity:async()=>({clientId:env.FIRECRAWL_INFISICAL_CLIENT_ID,clientSecret:env.FIRECRAWL_INFISICAL_CLIENT_SECRET}),
  transport,recordAudit,
  config:{bindings:{[BINDING]:{projectId:env.FIRECRAWL_INFISICAL_PROJECT_ID,environment:'prod',secretPath:'/',secretKey:'FIRECRAWL_API_KEY',providerId:'firecrawl',capabilities:['public.scrape'],kind:'api-key'}},leaseTtlSeconds:60}
 });
 return createPublicResearchReader({authorize,reserve,fetchImpl,resolveKey:async({provider,capability})=>{
  if(provider!=='firecrawl'||capability!=='public.scrape')throw Error('FIRECRAWL_BINDING_HOLD');
  const id=crypto.randomUUID();
  const credential=await resolver({bindingRef:BINDING,providerId:provider,capability,executionJobId:id,intentId:id});
  return credential.value;
 }});
}
