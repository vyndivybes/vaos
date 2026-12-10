// Route the disjoint physical triggers to existing logical schedule handlers.
// This is NOT an exactly-once delivery guarantee; job-level durable replay fences remain required.
export const CRONS=Object.freeze({health:'*/5 * * * *',hourly:'0 * * * *',ontology:'5,15,25,35,45,55 * * * *',a01:'7,22,37,52 * * * *'});
export function planScheduledRoutes(controller){
 const t=controller?.scheduledTime;
 if(!Number.isSafeInteger(t)||t<0)return [];
 const m=new Date(t).getUTCMinutes();
 if(controller.cron===CRONS.a01&&[7,22,37,52].includes(m))return [CRONS.a01];
 if(controller.cron!==CRONS.health||m%5!==0)return [];
 return [CRONS.health,...(m===0?[CRONS.hourly]:[]),...(m%10===5?[CRONS.ontology]:[])];
}
export async function dispatchScheduledRoutes(controller,env,ctx,runRoute){
 const routes=planScheduledRoutes(controller);
 if(!routes.length)return;
 const task=Promise.allSettled(routes.map(async cron=>{
   const pending=[];
   const scoped={waitUntil(p){const promise=Promise.resolve(p);promise.catch(()=>{});pending.push(promise);}};
   let failed=false,reason;
   try{await runRoute({cron,scheduledTime:controller.scheduledTime},env,scoped);}catch(error){failed=true;reason=error;}
   const results=await Promise.allSettled(pending);
   if(failed)throw reason;
   const rejected=results.find(r=>r.status==='rejected');if(rejected)throw rejected.reason;
 })).then(results=>{const rejected=results.find(r=>r.status==='rejected');if(rejected)throw rejected.reason;});
 if(ctx?.waitUntil)ctx.waitUntil(task);else await task;
}
