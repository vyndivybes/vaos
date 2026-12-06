import {parseCookies,SESSION_COOKIE,verifySessionToken} from '../lib/auth.mjs';
import {apiError} from '../lib/api-contracts.mjs';
import evidence from '../../../intelligence/academy/research/summary.json' with {type:'json'};
export function createAcademyEvidenceHandler({getSession=req=>verifySessionToken(parseCookies(req.headers?.cookie||'')[SESSION_COOKIE])}={}){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json(apiError('METHOD_NOT_ALLOWED','GET required'));}
  const session=getSession(req);if(!session)return res.status(401).json(apiError('UNAUTHENTICATED','Founder session required'));
  if(session.email!=='shyamsundhar1982@gmail.com')return res.status(403).json(apiError('FOUNDER_ONLY','Founder-only research evidence'));
  let url;try{url=new URL(req.url);}catch{return res.status(422).json(apiError('ACADEMY_QUERY_INVALID','Valid URL required'));}
  if(url.search)return res.status(422).json(apiError('ACADEMY_QUERY_INVALID','No query parameters accepted'));
  return res.status(200).json({data:evidence});
 };
}
export default createAcademyEvidenceHandler();
