import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';

const key='private/quality-register/v1.json';
const validText=v=>typeof v==='string'&&v.trim().length>0&&v.length<=500;
function validFields(type,values){
 if(!Array.isArray(values)||values.length!==(type==='risk'?4:type==='ncr'?7:-1)||!values.every(validText))return false;
 const day=values.at(-1);
 return /^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
}

export function createRegister(getSession=req=>verifySessionToken(parseCookies(req.headers.cookie||'')[SESSION_COOKIE])){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  const fail=(code,error)=>res.status(code).json({error});
  const session=getSession(req);
  if(!session)return fail(401,'Sign in again');
  if(session.email!=='shyamsundhar1982@gmail.com')return fail(403,'Founder access required');
  const write=req.method==='POST';
  if(!write&&req.method!=='GET')return fail(405,'GET or POST required');
  if(write&&(req.headers.origin!==new URL(req.url).origin||req.headers['content-type']?.split(';')[0]!=='application/json'))return fail(403,'Same-origin JSON required');
  const bucket=req.env?.VAOS_ARTIFACTS;
  try{
   const obj=await bucket.get(key);
   const records=obj?await obj.json():[];
   if(!Array.isArray(records)||records.some(r=>!validFields(r.type,r.values)||!Array.isArray(r.history)||!r.history.length))throw Error();
   if(write){
    const {action,type,values,id,reason}=req.body||{};
    const event={actor:session.email,at:new Date().toISOString()};
    if(action==='submit'){
     if(!validFields(type,values)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return fail(422,'Check fields and review date');
     if(records.some(r=>r.id===id))return fail(409,'Already submitted. Refresh records.');
     if(records.length>=1000)return fail(409,'Register full. Archive required.');
     records.unshift({id,type,values,history:[{...event,status:'SUBMITTED'}]});
    }else{
     if(!['APPROVED_FOR_FOLLOW_UP','RETURNED'].includes(action)||!validText(reason))return fail(422,'A decision and reason are required');
     const record=records.find(r=>r.id===id);
     if(!record)return fail(404,'Unknown record');
     if(record.history.at(-1).status!=='SUBMITTED')return fail(409,'Decision already recorded. Refresh records.');
     record.history.push({...event,status:action,reason:reason.trim()});
    }
    const onlyIf=obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'};
    if(!await bucket.put(key,JSON.stringify(records),{onlyIf}))return fail(409,'Register changed. Refresh and retry.');
   }
   return res.status(200).json({records,independentClosure:false,productionAuthorized:false});
  }catch{return fail(503,'Register unavailable. Check saved records before retrying.');}
 };
}
export default createRegister();
