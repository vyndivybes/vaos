import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Script} from 'node:vm';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
function insert(text,token,value){
  if(text.split(token).length!==2)throw Error('Expected exactly one '+token);
  return text.replace(token,()=>value);
}
let js=read('runtime.js');
for(const key of ['wallpapers','deepAudit']){
  const json=read(key+'.json');
  JSON.parse(json);
  js=insert(js,'/*@'+key+'*/null',json);
}
new Script(js);
const shell=insert(read('shell.html'),'/*@theme.css*/',read('theme.css'));
const html=Buffer.from(insert(shell,'/*@runtime.js*/',js));
const digest=createHash('sha256').update(html).digest('hex');
if(digest!=='efdc20ae2f6f23a120bc10d235492901676063f45b8731e3ec9afe68c151b54c')throw Error('Output differs from approved M10 receipt');
const target=new URL('../../apps/web/vaos-v8.html',import.meta.url);
if(process.argv[2]==='--write')writeFileSync(target,html);
else if(process.argv.length!==2)throw Error('Expected no arguments or --write');
if(!html.equals(readFileSync(target)))throw Error('V8 page differs from split source');
console.log('V8 byte identity verified',digest);
