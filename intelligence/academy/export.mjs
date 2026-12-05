import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildAcademyPilot,validateAcademyPilot,splitTrainingRows} from './dataset.mjs';
const args=process.argv.slice(2);
if(args.length!==2||args[0]!=='--out'||!args[1].trim())throw Error('Usage: node intelligence/academy/export.mjs --out NEW_DIRECTORY');
const out=resolve(args[1]),rows=buildAcademyPilot(),summary=validateAcademyPilot(rows);
await mkdir(out); // never overwrite an existing dataset release
const files={};
async function store(name,data){
 const content=data.map(x=>JSON.stringify(x)).join('\n')+'\n';
 await writeFile(join(out,name),content,{flag:'wx'});
 files[name]={records:data.length,sha256:createHash('sha256').update(content).digest('hex')};
}
for(const family of Object.keys(summary.families))await store(family+'.jsonl',rows.filter(r=>r.family===family));
await store('sft-train.jsonl',splitTrainingRows(rows));
await store('validation.jsonl',rows.filter(r=>r.split==='validation'));
await store('synthetic-test.jsonl',rows.filter(r=>r.split==='test'));
const manifest={...summary,files,license:'Original synthetic VAOS project data; repository license and owner terms apply',limitations:['Template-derived structured examples, not real-world ground truth','No original media or audio','Public synthetic test is not an independently sealed holdout','No training or production commissioning performed']};
await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(summary));
