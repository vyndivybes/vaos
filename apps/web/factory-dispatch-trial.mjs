export async function readDispatchTrial(fetcher=fetch){
 const response=await fetcher('/factory-dispatch-trial.json');
 if(!response.ok)throw Error('Dispatch evidence unavailable');
 const trial=await response.json();
 if(trial?.status!=='SIMULATED'||trial.target!==300||!Array.isArray(trial.rows)||trial.rows.length!==30)throw Error('Invalid dispatch evidence');
 return trial;
}

export function compareDispatchWaits(trial,scenario){
 const rows=trial.rows.filter(row=>row?.scenario===scenario);
 return [60,90,120].map(wait=>{
  const runs=rows.filter(row=>row.waitMin===wait);
  if(runs.length!==5||runs.some(row=>!Number.isSafeInteger(row.good)||row.good<0))throw Error('Incomplete dispatch evidence');
  const good=runs.map(row=>row.good);
  const meanHours=runs.every(row=>Number.isFinite(row.meanLeadMin)&&row.meanLeadMin>=0)
   ?(runs.reduce((total,row)=>total+row.meanLeadMin,0)/runs.length/60).toFixed(1):'—';
  return [wait+' min',good.filter(n=>n>=trial.target).length+' / '+runs.length,Math.min(...good)+'–'+Math.max(...good),meanHours];
 });
}

export function mountDispatchTrial(panel){
 const scenario=panel.querySelector('#command-trial-scenario');
 const body=panel.querySelector('#command-trial-rows');
 const status=panel.querySelector('#command-trial-status');
 let trial,loading=false;
 function render(){
  body.replaceChildren();
  try{
   const lines=compareDispatchWaits(trial,scenario.value).map(values=>{
    const line=panel.ownerDocument.createElement('tr');
    for(const value of values)line.insertCell().textContent=value;
    return line;
   });
   body.replaceChildren(...lines);
   status.textContent='Simulated lead runs from first component admission to accepted bicycle dispatch. The separate scheduler baseline uses 316 starts.';
  }catch{
   status.textContent='Trial evidence is incomplete for the selected scenario.';
  }
 }
 panel.addEventListener('toggle',async()=>{
  if(!panel.open||loading||trial)return;
  loading=true;status.textContent='Loading recorded simulations…';
  try{trial=await readDispatchTrial();render();}
  catch{status.textContent='Trial evidence unavailable. Reopen this comparison to retry.';}
  finally{loading=false;}
 });
 scenario.addEventListener('change',()=>{if(trial)render();});
}
