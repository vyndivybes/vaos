import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const [suite,...extra]=process.argv.slice(2);
if(!['web','platform','factory-twin'].includes(suite))throw Error('Unknown suite');
const root=fileURLToPath(new URL('../',import.meta.url));
const files=readFileSync(new URL('./suites/'+suite+'.txt',import.meta.url),'utf8')
 .split(/\r?\n/).filter(Boolean);
if(!files.length||new Set(files).size!==files.length||
 files.some(path=>!/^([a-zA-Z0-9_-]+\/)+[a-zA-Z0-9_.-]+\.test\.mjs$/.test(path))){
 throw Error('Empty, duplicate or invalid test paths in '+suite);
}
const result=spawnSync(process.execPath,['--test',...extra,...files],{cwd:root,shell:false,stdio:'inherit'});
if(result.error)throw result.error;
process.exitCode=result.status??1;
