/** Offline qualification only. Never an authenticated VYNDI source. */
export function createSyntheticEnterprise({mode,fixture}={}){
 if(mode!=='sandbox')throw Error('SANDBOX_MODE_REQUIRED');
 if(fixture?.provenance!=='SYNTHETIC_TEST_ONLY')throw Error('SYNTHETIC_PROVENANCE_REQUIRED');
 if(!fixture.domains||typeof fixture.domains!=='object'||Array.isArray(fixture.domains))throw Error('INVALID_DOMAINS');
 const domains=structuredClone(fixture.domains);
 for(const [name,rows] of Object.entries(domains)){
  if(!/^[a-z][a-z0-9_]*$/.test(name)||!Array.isArray(rows)||rows.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('INVALID_DOMAIN');
 }
 return Object.freeze({
  read(domain,{limit=50,offset=0}={}){
   if(!Object.hasOwn(domains,domain))throw Error('UNKNOWN_DOMAIN');
   if(!Number.isSafeInteger(limit)||limit<1||limit>100||!Number.isSafeInteger(offset)||offset<0)throw Error('INVALID_PAGE');
   const rows=domains[domain];
   return {kind:'SYNTHETIC_SCENARIO',sourceAuthority:'SYNTHETIC_TEST_ONLY',readOnly:true,actionAuthorized:false,productionWriteAuthorized:false,domain,total:rows.length,offset,rows:structuredClone(rows.slice(offset,offset+limit))};
  }
 });
}
