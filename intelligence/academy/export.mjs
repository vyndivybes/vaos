import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {buildAcademyPilot,validateAcademyPilot,splitTrainingRows} from './dataset.mjs';
const args=process.argv.slice(2);
if(![2,4].includes(args.length)||args[0]!=='--out'||!args[1].trim()||(args.length===4&&args[2]!=='--per-family'))throw Error('Usage: node intelligence/academy/export.mjs --out NEW_DIRECTORY [--per-family N]');
const perFamily=args.length===4?Number(args[3]):100;
const out=resolve(args[1]),rows=buildAcademyPilot(perFamily),summary=validateAcademyPilot(rows,perFamily);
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
const curriculum=Object.fromEntries(summary.roles.map(role=>{const scoped=rows.filter(r=>r.role===role);return [role,{families:[...new Set(scoped.map(r=>r.family))].sort(),train:scoped.filter(r=>r.split==='train').length,validation:scoped.filter(r=>r.split==='validation').length,test:scoped.filter(r=>r.split==='test').length,independentQualification:false}];}));
const manifest={...summary,curriculum,files,license:'Original synthetic VAOS project data; repository license and owner terms apply',limitations:['Template-derived structured examples, not real-world ground truth','No original media or audio','Public synthetic test is not an independently sealed holdout','No training or production commissioning performed']};
await writeFile(join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(summary));
