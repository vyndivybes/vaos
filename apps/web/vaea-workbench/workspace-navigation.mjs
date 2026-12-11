// Stable VAEA workspace deep links. Only navigation is triggered here;
// no solver, CAD operation, evidence submission or approval is performed.
export const VAEA_ROUTES=Object.freeze({
 cad:{panel:'structure',ids:['freecadHealth','viewportWrap']},
 components:{panel:'structure',ids:['freecadComponentStudio'],details:true},
 'ply-architecture':{panel:'laminate',ids:['openPlyArchitectureStudio','plyArchitectureStudio'],open:'openPlyArchitectureStudio'},
 layup:{panel:'laminate',ids:['compositesPlyBookBtn','compositesManufacturingDetails','suiteExportLayupCsv'],open:'compositesPlyBookBtn',details:true},
 clt:{panel:'laminate',ids:['compositesCltBtn','plyRequirementPanel','suiteLaminateAnalysis'],open:'compositesCltBtn',details:true},
 analysis:{panel:'structure',ids:['openAnalysisStudio','suiteSimPrepare','analysisStudio'],open:'openAnalysisStudio'},
 history:{panel:'laminate',ids:['openHistoricalEngineering','historicalEngineeringRoom'],open:'openHistoricalEngineering'},
 bom:{panel:'structure',ids:['suiteBomSet'],details:true},
 materials:{panel:'laminate',ids:['compositesMaterialsBtn','suiteMaterialQualification'],open:'compositesMaterialsBtn',details:true},
 revision:{panel:'structure',ids:['suiteRevisionFile','suiteRevisionSummary'],details:true},
 qualification:{panel:'validation',ids:['suiteEvidenceRegistry','suiteClosureMatrix','suiteReadiness'],details:true},
});
export function selectVaeaView(doc,view){
 const route=Object.hasOwn(VAEA_ROUTES,view)?VAEA_ROUTES[view]:null;
 if(!route||!route.ids.every(id=>doc.getElementById(id)))return false;
 for(const [room,close] of [['plyArchitectureStudio','closePlyArchitectureStudio'],['analysisStudio','closeAnalysisStudio'],['historicalEngineeringRoom','closeHistoricalEngineering']]){
  const el=doc.getElementById(room);
  if(el&&!el.hidden&&!route.ids.includes(room))doc.getElementById(close)?.click();
 }
 doc.querySelector('[data-panel="'+route.panel+'"]')?.click();
 if(route.open)doc.getElementById(route.open).click();
 if(route.details)for(const id of route.ids){const el=doc.getElementById(id);if(el.tagName==='DETAILS'||id==='freecadComponentStudio'||id==='compositesManufacturingDetails')el.open=true;let p=el.closest?.('details');while(p){p.open=true;p=p.parentElement?.closest('details');}}
 const target=doc.getElementById(route.ids.at(-1));target.scrollIntoView?.({block:'start',behavior:'auto'});
 return true;
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 const run=()=>{const hash=window.location.hash.slice(1);if(hash)selectVaeaView(document,hash);};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
 window.addEventListener('hashchange',run);
}
