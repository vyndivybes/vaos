// Read-only session check. Never grants access on malformed or unavailable responses.
export async function requireTwinSession(fetcher=globalThis.fetch){
 let response;
 try{response=await fetcher('/api/session',{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});}
 catch{throw Error('SESSION_NETWORK_UNAVAILABLE');}
 if(response.status===401||response.status===403)throw Error('AUTH_REQUIRED');
 if(!response.ok)throw Error('SESSION_SERVICE_'+response.status);
 let data;try{data=await response.json()}catch{throw Error('SESSION_INVALID_RESPONSE')}
 if(data?.authenticated!==true)throw Error('AUTH_REQUIRED');
 return true;
}
export function twinSessionMessage(error){
 const code=String(error?.message??'SESSION_UNAVAILABLE');
 if(code==='AUTH_REQUIRED')return 'An authorized VAOS session is required. Sign in again.';
 if(/^SESSION_SERVICE_\d{3}$/.test(code))return 'Session verification service unavailable (HTTP '+code.slice(-3)+'). Authentication remains enforced; retry after recovery.';
 if(code==='SESSION_NETWORK_UNAVAILABLE')return 'Network unavailable while verifying session. Reconnect and reload.';
 return 'Session verification could not complete. Reload the page; if this persists, inspect the session service.';
}
