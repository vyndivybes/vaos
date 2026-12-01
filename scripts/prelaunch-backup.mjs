import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {pipeline} from 'node:stream/promises';
import {createReadStream} from 'node:fs';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compareTableFingerprints} from './prelaunch-recovery.mjs';

const ID=/^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$/;
const TABLE=/^[a-z0-9_]+$/;
const ALGO='SHA256_OF_LF_JOINED_C_SORTED_JSONB_ROWS';

export function validateBackupSource(env){
 const host=env.PGHOST;
 if(typeof host!=='string'||!/^[a-zA-Z0-9.:-]+$/.test(host)||
 !ID.test(env.PGDATABASE||'')||!ID.test(env.PGUSER||'')||
 ['PGHOSTADDR','PGSERVICE','PGSERVICEFILE','PGSYSCONFDIR'].some(k=>env[k]!==undefined&&env[k]!==''))
   throw Error('BACKUP_EXPLICIT_SOURCE_REQUIRED');
 if(!['localhost','127.0.0.1','::1'].includes(host)&&!['verify-full','verify-ca'].includes(env.PGSSLMODE))
   throw Error('BACKUP_VERIFIED_TLS_REQUIRED');
 return {...env,PGCONNECT_TIMEOUT:'15',PGOPTIONS:'-c default_transaction_read_only=on',PGAPPNAME:'vaos-encrypted-backup'};
}
function start(command,args,env,stdio){
 const child=spawn(command,args,{env,stdio,windowsHide:true});
 child.on('error',()=>{});
 child.stdin?.on('error',()=>{});
 const closed=new Promise(resolveClose=>child.once('close',code=>resolveClose(code===0)));
 return {child,closed};
}
async function encryptDump(snapshot,archive,recipient,env){
 const dump=start('pg_dump',['--no-password','--format=custom','--schema=vaos_private','--strict-names','--lock-wait-timeout=15s','--snapshot='+snapshot],env,['ignore','pipe','ignore']);
 const age=start('age',['-r',recipient,'-o',archive],env,['pipe','ignore','ignore']);
 try{
  const [_,dumpOK,ageOK]=await Promise.all([pipeline(dump.child.stdout,age.child.stdin),dump.closed,age.closed]);
  if(!dumpOK||!ageOK)throw Error('BACKUP_ENCRYPTED_DUMP_FAILED');
 }catch{
  dump.child.kill();age.child.kill();
  await Promise.all([dump.closed,age.closed]);
  throw Error('BACKUP_ENCRYPTED_DUMP_FAILED');
 }
}
async function digestFile(file){
 const hash=createHash('sha256');
 for await(const bytes of createReadStream(file))hash.update(bytes);
 return hash.digest('hex');
}
export async function createPrelaunchBackup({directory,recipient,env=process.env}){
 const sourceEnv=validateBackupSource(env);
 if(typeof directory!=='string'||!directory.trim()||typeof recipient!=='string'||!/^age1[023456789acdefghjklmnpqrstuvwxyz]{58}$/.test(recipient))
  throw Error('BACKUP_NEW_DIRECTORY_AND_AGE_RECIPIENT_REQUIRED');
 const dir=resolve(directory);
 // Never replace an existing backup. Only remove the new directory on a failed attempt.
 await mkdir(dir,{mode:0o700});
 let source,lines,complete=false;
 try{
  source=start('psql',['--no-psqlrc','--no-password','--quiet','--tuples-only','--no-align','--set','ON_ERROR_STOP=on'],sourceEnv,['pipe','pipe','ignore']);
  lines=createInterface({input:source.child.stdout,crlfDelay:Infinity});
  const iterator=lines[Symbol.asyncIterator]();
  const query=async sql=>{
   source.child.stdin.write(sql+'\n');
   const result=await iterator.next();
   if(result.done)throw Error('BACKUP_SOURCE_QUERY_FAILED');
   return result.value;
  };
  const snapshot=await query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY; SET LOCAL statement_timeout='120s'; SELECT pg_export_snapshot();");
  if(!/^[0-9A-Fa-f]+-[0-9A-Fa-f]+-[0-9]+$/.test(snapshot))throw Error('BACKUP_SNAPSHOT_INVALID');
  const capturedAt=new Date().toISOString();
  const names=JSON.parse(await query("select coalesce(json_agg(tablename order by tablename collate \"C\"),'[]'::json)::text from pg_tables where schemaname='vaos_private';"));
  if(!Array.isArray(names)||!names.length||new Set(names).size!==names.length||names.some(name=>typeof name!=='string'||!TABLE.test(name)))throw Error('BACKUP_TABLE_INVENTORY_INVALID');
  const tables=[];
  for(const name of names){
   const sql="select jsonb_build_object('name','"+name+"','rows',count(*),'sha256',encode(extensions.digest(convert_to(coalesce(string_agg(to_jsonb(t)::text,E'\\n' order by to_jsonb(t)::text collate \"C\"),''),'UTF8'),'sha256'),'hex'))::text from vaos_private.\""+name+"\" t;";
   tables.push(JSON.parse(await query(sql)));
  }
  if(!compareTableFingerprints(tables,tables).allMatched)throw Error('BACKUP_FINGERPRINT_INVALID');
  const archive=join(dir,'archive.age');
  await encryptDump(snapshot,archive,recipient,sourceEnv);
  // The exported snapshot stays live until the dump has completed.
  source.child.stdin.end('ROLLBACK;\n\\q\n');
  if(!await source.closed)throw Error('BACKUP_SOURCE_SESSION_FAILED');
  const manifest={schemaVersion:'VAOS_ENCRYPTED_BACKUP_V1',capturedAt,completedAt:new Date().toISOString(),
    scope:'VAOS_PRIVATE_APPLICATION_SCHEMA_ONLY',snapshotConsistency:'POSTGRES_EXPORTED_SNAPSHOT',
    tableFingerprintAlgorithm:ALGO,tables,ciphertextSha256:await digestFile(archive),
    productionCutoverAuthorized:false,platformAuthRestored:false,externalFilesRestored:false};
  await writeFile(join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{encoding:'utf8',flag:'wx',mode:0o600});
  complete=true;
  return manifest;
 }finally{
  lines?.close();
  if(source){source.child.kill();await source.closed;}
  if(!complete)await rm(dir,{recursive:true,force:true});
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 createPrelaunchBackup({directory:process.argv[2],recipient:process.env.VAOS_BACKUP_AGE_RECIPIENT})
 .then(m=>console.log(JSON.stringify({scope:m.scope,capturedAt:m.capturedAt,tables:m.tables.length,ciphertextSha256:m.ciphertextSha256,productionCutoverAuthorized:false})))
 .catch(()=>{console.error('VAOS_BACKUP_FAILED: verify protected source settings, tools, and a new destination; no recovery qualification recorded.');process.exitCode=1;});
}
