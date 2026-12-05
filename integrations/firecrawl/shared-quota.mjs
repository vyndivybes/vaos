// All application clients must route through this same server-side quota port.
export const FIRECRAWL_QUOTA_KEY='qualification/firecrawl/shared-credit-ledger-v1.json';
const MAX_CREDITS=1000;
export function createFirecrawlQuotaReservation({bucket,now=()=>new Date()}={}){
 if(typeof bucket?.get!=='function'||typeof bucket?.put!=='function'||typeof now!=='function')throw Error('FIRECRAWL_QUOTA_PORT_HOLD');
 return async function reserve({provider,credits}={}){
  if(provider!=='firecrawl'||credits!==1)return false;
  try{
   const object=await bucket.get(FIRECRAWL_QUOTA_KEY);
   if(!object||typeof object.etag!=='string'||!object.etag)return false;
   const state=await object.json();
   const t=now().getTime(),start=Date.parse(state?.start),end=Date.parse(state?.end);
   if(state?.schema!==1||!Number.isFinite(t)||!Number.isFinite(start)||!Number.isFinite(end)||
      end<=start||end-start>32*86400000||t<start||t>=end||
      !Number.isSafeInteger(state.limit)||state.limit<1||state.limit>MAX_CREDITS||
      !Number.isSafeInteger(state.used)||state.used<0||state.used>=state.limit)return false;
   const result=await bucket.put(FIRECRAWL_QUOTA_KEY,JSON.stringify({...state,used:state.used+1}),{
    onlyIf:{etagMatches:object.etag},httpMetadata:{contentType:'application/json'}
   });
   return Boolean(result?.etag);
  }catch{return false}
 };
}
