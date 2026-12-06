import {describeFactorySalesEvidence} from './factory-command-v5-business-bi.mjs';

/** Explicit read-only factory command vocabulary, no arbitrary execution. */
const COMMANDS=Object.freeze({
 materialBalance:/^(?:show |what is )?(?:scenario )?material balance$/,
 capacity:/^(?:show |what is )?(?:production )?capacity$/,
 investment:/^(?:show |what is )?(?:investment economics|investment risk|break even|payback)$/,
 optimization:/^(?:show )?(?:equipment optimization|production optimization|capacity optimization)$/,
 sustainability:/^(?:show )?(?:energy|sustainability|energy and sustainability|emissions)$/,
 maintenance:/^(?:show )?(?:maintenance forecast|maintenance reliability|equipment reliability|maintenance)$/,
 replay:/^(?:show )?(?:factory replay|factory timeline|historical replay)$/,
 passport:/^(?:show )?(?:product passport|digital product passport|frame genealogy)$/,
 business:/^(?:show )?(?:business intelligence|vyndi os bi|department bi)$/,
 salesEvidence:/^(?:show )?(?:sales plan vs actual|plan vs actual|plan versus actual)$/
});
export function factoryQueryIntent(value){
 if(typeof value!=='string'||value.length>300)return null;
 const q=value.toLowerCase().trim().replace(/^(?:hey )?(?:jarvis|vaos)[ ,:]+/,'').replace(/[?.!]+$/,'').replace(/\s+/g,' ').trim();
 return Object.entries(COMMANDS).find(([,pattern])=>pattern.test(q))?.[0]??null;
}
export function formatDesMaterialBalance(result){
 if(result?.status!=='SCENARIO'||result.materialBalanceVerified!==true)return null;
 return result.releasedKits+' released kits per replication; mean good output '+result.totalGoodOutput.mean+
  ', mean scrap '+result.meanScrapped+', mean ending WIP '+result.meanEndWipCarryover+
  '. Material balance verified across '+result.replications+' simulated replications. Not measured production.';
}
export function answerFactoryQuery(question,readers={}){
 const authority={physicalFactoryVerified:false,productionWriteAuthorized:false};
 const kind=factoryQueryIntent(question);
 const hold=(answer,panel=null)=>({status:'HOLD',kind,answer,panel,...authority});
 if(!kind)return hold('Unsupported request. Use one of the listed read-only factory questions.');
 if(kind==='business')return hold('Open the existing signed VYNDI OS BI panel and check its evidence status. I cannot certify physical factory operations.','command-business-bi');
 if(kind==='passport')return hold('Open the selected frame genealogy and scenario passport. Verified serial-level lifecycle and release evidence remains unavailable.','ops-frame');
 if(kind==='salesEvidence'){
  let evidence;
  try{evidence=readers.salesEvidence?.()}catch{}
  const status=['OBSERVED','PLANNED'].includes(evidence?.status)?evidence.status:'HOLD';
  return {status,kind,answer:describeFactorySalesEvidence(evidence),panel:'command-sales-evidence',...authority};
 }
 let answer;
 try{if(Object.hasOwn(readers,kind)&&typeof readers[kind]==='function')answer=readers[kind]()}catch{}
 if(typeof answer!=='string'||!answer.trim())return hold('Required scenario inputs are missing or invalid. Complete the corresponding planning form first.');
 return {status:'SCENARIO',kind,answer:'Scenario only. '+answer,...authority};
}
