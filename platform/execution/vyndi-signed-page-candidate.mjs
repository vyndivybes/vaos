/** Unreleased A01 fixture protocol consumer. Not wired into live routing.
 * Independently trusted expected witness/key are mandatory. Never infer authority
 * from a signed producer claim. No persistence, nonce consumption, or writes.
 */
function invalid(){const e=Error('VYNDI_SIGNED_PAGE_CANDIDATE_INVALID');e.code=e.message;throw e;}
const enc=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify(value))));
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const equalContext=(a,b)=>object(a)&&object(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&a[k]===b[k]);
function signatureBytes(s){
 if(typeof s!=='string'||!/^[A-Za-z0-9_-]{86}$/.test(s))invalid();
 const b=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0));
 if(b.length!==64||btoa(String.fromCharCode(...b)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')!==s)invalid();
 return b;
}
export async function verifyVyndiSignedPageCandidate({pages,expected,publicJwk}={}){
 try{
  if(!object(expected)||!object(expected.context)||!Number.isSafeInteger(expected.count)||expected.count<1||expected.count>10000||
   !/^[a-f0-9]{64}$/.test(expected.sourceDigest||'')||!Array.isArray(pages)||pages.length<1||pages.length>100)invalid();
  const ctx=expected.context;
  const fields=['tenant','query','nonce','sourceSha','generation_id','revision'];
  if(Object.keys(ctx).length!==fields.length||fields.some(k=>typeof ctx[k]!=='string'||!ctx[k].length||ctx[k].length>160)||
    !/^[a-f0-9]{40}$/.test(ctx.sourceSha)||!/^[0-9]+$/.test(ctx.revision))invalid();
  if(!object(publicJwk)||publicJwk.kty!=='EC'||publicJwk.crv!=='P-256'||Object.hasOwn(publicJwk,'d'))invalid();
  const key=await crypto.subtle.importKey('jwk',publicJwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  const records=[];let cursor=null;
  for(const [index,page] of pages.entries()){
   if(!object(page)||typeof page.body!=='string'||page.body.length>1000000)invalid();
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,signatureBytes(page.signature),enc.encode(page.body)))invalid();
   const p=JSON.parse(page.body);
   if(!object(p)||!equalContext(p.context,ctx)||p.count!==expected.count||p.sourceDigest!==expected.sourceDigest||
    p.page!==index||p.after!==cursor||p.sourceCompletenessVerified!==false||p.productionWriteAuthorized!==false||
    !Array.isArray(p.records)||p.records.length<1||p.records.length>100)invalid();
   for(const row of p.records){
    if(!object(row)||typeof row.id!=='string'||!/^[A-Z0-9-]+$/.test(row.id)||(cursor!==null&&row.id<=cursor))invalid();
    cursor=row.id;records.push(row);
   }
   if(records.length>expected.count||p.hasMore!==(records.length<expected.count)||p.hasMore!==(index<pages.length-1)||p.next!==(p.hasMore?cursor:null))invalid();
  }
  if(records.length!==expected.count||await hash(records)!==expected.sourceDigest)invalid();
  return Object.freeze({pageSetVerified:true,count:records.length,sourceCompletenessVerified:false,productionWriteAuthorized:false});
 }catch{invalid();}
}
