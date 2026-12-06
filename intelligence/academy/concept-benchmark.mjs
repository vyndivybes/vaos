import {buildAcademyPilot} from './dataset.mjs';
import {createAcademyRetriever} from './retrieval.mjs';
import {createAcademyConceptRetriever} from './concept-retrieval.mjs';
// Authored paraphrases used as development probes. Not an independent holdout.
export const PROBES=Object.freeze([
 ['Find a prior archived citation','knowledge'],
 ['Inspect dependent assignments before delegation','orchestrator'],
 ['Assess customer backlog remaining','commercial'],
 ['Estimate a sourcing replenishment deficit','procurement'],
 ['Reconcile warehouse stores stock','inventory'],
 ['Find a bookkeeping accounting discrepancy','finance'],
 ['Compute personnel timekeeping absences','people'],
 ['Estimate tensile mechanical stress','vibpe'],
 ['A failed inspection needs quarantine','qa'],
 ['Identify a BOM version mismatch','engineering-configuration'],
 ['Measure separation between points','jarvis'],
 ['What can a scan tell us about unseen picture metadata?','jarvis'],
 ['Determine a manufacturing output ceiling','production'],
 ['Calculate a rolling mean for forecast','maintenance'],
 ['Evaluate a verbal utterance transcript','jarvis'],
 ['Check privilege and expired login credentials','security'],
 ['Avoid a duplicate transaction already executed','orchestrator'],
 ['zzzzxxxxxvvvv',null]
]);
export function benchmarkConceptRetrieval(){
 const rows=buildAcademyPilot(),lexical=createAcademyRetriever(rows),concept=createAcademyConceptRetriever(rows);
 function measure(lookup){let correct=0,top3=0;const details=PROBES.map(([query,role])=>{const matches=lookup(query,{limit:3}).matches;const hit=role===null?!matches.length:matches[0]?.role===role,hit3=role===null?!matches.length:matches.some(x=>x.role===role);correct+=Number(hit);top3+=Number(hit3);return {query,expectedRole:role,topRole:matches[0]?.role??null,correct:hit,top3:hit3};});return {probes:PROBES.length,top1Correct:correct,top3Correct:top3,details};}
 return {schemaVersion:1,lexical:measure(lexical),concept:measure(concept),syntheticOnly:true,independentHoldout:false,learnedEmbedding:false,llmInvoked:false,productionAuthorized:false};
}
