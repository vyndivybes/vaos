import {mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {benchmarkRoleRouter} from './role-router.mjs';
const args=process.argv.slice(2);
if(args.length!==0&&(args.length!==2||args[0]!=='--out'||!args[1].trim()))throw Error('Usage: node intelligence/academy/benchmark.mjs [--out NEW_DIRECTORY]');
const report=benchmarkRoleRouter();
const {model,...metrics}=report;
const summary={...metrics,trainingExamples:model.trainingExamples,vocabularySize:model.vocabulary.length};
if(args.length){
 const out=resolve(args[1]);await mkdir(out);
 const files={};
 for(const [name,value] of [['model.json',model],['evaluation.json',summary]]){
  const content=JSON.stringify(value,null,2)+'\n';
  await writeFile(join(out,name),content,{flag:'wx'});
  files[name]={sha256:createHash('sha256').update(content).digest('hex')};
 }
 await writeFile(join(out,'manifest.json'),JSON.stringify({schemaVersion:1,files,syntheticOnly:true,independentHoldout:false,llmFineTuned:false,productionDispatchAuthorized:false},null,2)+'\n',{flag:'wx'});
}
console.log(JSON.stringify(summary,null,2));
