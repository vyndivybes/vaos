import {createSyntheticEnterprise} from './synthetic-enterprise.mjs';
/** Local qualification interface, not a production service or agent runtime. */
export function createSandboxInterface({mode,fixture}={}){
 const provider=createSyntheticEnterprise({mode,fixture});
 return Object.freeze({
  async execute(request){
   if(!request||typeof request!=='object'||Array.isArray(request))throw Error('INVALID_REQUEST');
   switch(request.operation){
    case 'health': return {mode:'sandbox',sourceAuthority:'SYNTHETIC_TEST_ONLY',readOnly:true,agentRuntimeConnected:false,actionAuthorized:false,productionWriteAuthorized:false};
    case 'read': return provider.read(request.domain,{limit:request.limit??50,offset:request.offset??0});
    default: throw Error('SANDBOX_OPERATION_NOT_SUPPORTED');
   }
  }
 });
}
