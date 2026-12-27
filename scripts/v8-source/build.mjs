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
if(digest!=='b90c5e5d9eac293a7e29ec51e553c064251393925304152ca87d11f3e5694bd5')throw Error('Output differs from approved M10 receipt');
const target=new URL('../../apps/web/vaos-v8.html',import.meta.url);
if(process.argv[2]==='--write')writeFileSync(target,html);
else if(process.argv.length!==2)throw Error('Expected no arguments or --write');
if(!html.equals(readFileSync(target)))throw Error('V8 page differs from split source');
console.log('V8 byte identity verified',digest);
