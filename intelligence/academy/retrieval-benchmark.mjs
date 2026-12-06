import {buildAcademyPilot} from './dataset.mjs';
import {createAcademyRetriever} from './retrieval.mjs';
import {createAcademyGraphRetriever} from './graph-retrieval.mjs';
// Authored demonstration queries; aliases were designed for these concepts, not an independent holdout.
const CASES=[
 [
  "component deficit",
  "procurement"
 ],
 [
  "warehouse quantity",
  "inventory"
 ],
 [
  "outstanding customer orders",
  "commercial"
 ],
 [
  "accounting imbalance",
  "finance"
 ],
 [
  "personnel absence",
  "people"
 ],
 [
  "force per area",
  "vibpe"
 ],
 [
  "defect containment",
  "qa"
 ],
 [
  "drawing revision",
  "engineering-configuration"
 ],
 [
  "squared separation",
  "jarvis"
 ],
 [
  "visual metadata",
  "jarvis"
 ],
 [
  "monthly throughput",
  "production"
 ],
 [
  "equipment prognosis",
  "maintenance"
 ],
 [
  "archived reference",
  "knowledge"
 ],
 [
  "assignment coordination",
  "orchestrator"
 ],
 [
  "spoken status",
  "jarvis"
 ],
 [
  "permission to view",
  "security"
 ],
 [
  "duplicate transaction",
  "orchestrator"
 ]
];
export function benchmarkAcademyRetrieval(){
 const rows=buildAcademyPilot(1000),lexical=createAcademyRetriever(rows),graph=createAcademyGraphRetriever(rows);
 const results=CASES.map(([query,role])=>({query,role,lexical:lexical(query,{limit:1}).matches[0]?.role===role,concept:graph(query,{limit:1}).matches[0]?.role===role}));
 return {samples:results.length,lexicalTop1:results.filter(x=>x.lexical).length,conceptTop1:results.filter(x=>x.concept).length,syntheticOnly:true,independentHoldout:false,pretrainedEmbeddingUsed:false,actionAuthorized:false,results};
}
