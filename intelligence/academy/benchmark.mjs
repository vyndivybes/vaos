import {benchmarkRoleRouter} from './role-router.mjs';
const report=benchmarkRoleRouter();
const {model,...metrics}=report;
console.log(JSON.stringify({...metrics,trainingExamples:model.trainingExamples,vocabularySize:model.vocabulary.length},null,2));
