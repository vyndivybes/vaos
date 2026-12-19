import {mountV8PlyBook} from './v8-plybook.mjs';
import {mountV8Clt} from './v8-clt.mjs';
import {mountV8Bom} from './v8-bom.mjs';
import {mountV8DocumentVersions} from './v8-document-versions-ui.mjs';

// V8-owned Product Engineering landing surface. Specialist VAEA engines remain
// isolated until their source, validation and native-renderer parity gates pass.
export const PRODUCT_ENGINEERING_GATES=Object.freeze([
 {id:'geometry',label:'Geometry & CAD',status:'DEVELOPMENT',detail:'Synthetic/reference geometry is available for review. OEM CAD authority and released configuration are not established.'},
 {id:'materials',label:'Materials & Ply Book',status:'HOLD',detail:'Material certificates and a controlled, revision-matched Ply Book must be independently verified before engineering acceptance.'},
 {id:'clt',label:'Composite analysis · CLT',status:'DEVELOPMENT',detail:'The analytical engine is available for development studies. Inputs remain source-dependent; independent laminate validation is pending.'},
 {id:'fea-cfd',label:'FEA & CFD',status:'HOLD',detail:'NO_APPROVED_SOLVER_DATA. Do not treat screening fields, synthetic fixtures or unverified solver imports as certified stress or CFD results.'},
 {id:'bom-manufacturing',label:'BOM & Manufacturing',status:'HOLD',detail:'Scenario BOM and local development evidence are not a released engineering BOM, manufacturing instruction or production authorization.'},
]);
export const PRODUCT_ENGINEERING_LINKS=Object.freeze([
 {id:'vaea-cad',label:'CAD & FreeCAD',view:'cad',href:'/vaea-workbench/index.html#cad'},
 {id:'vaea-architecture',label:'Ply architecture',view:'ply-architecture',href:'/vaea-workbench/index.html#ply-architecture'},
 {id:'vaea-layup',label:'Ply Book & layup',view:'layup',href:'/vaea-workbench/index.html#layup'},
 {id:'vaea-clt',label:'Composite calculator / CLT',view:'clt',href:'/vaea-workbench/index.html#clt'},
 {id:'vaea-analysis',label:'FEA & CFD analysis',view:'analysis',href:'/vaea-workbench/index.html#analysis'},
 {id:'vaea-bom',label:'BOM & manufacturing',view:'bom',href:'/vaea-workbench/index.html#bom'},
 {id:'vaea-history',label:'Historical engineering archive',view:'history',href:'/vaea-workbench/index.html#history'},
]);
export function productEngineeringGateSummary(){
 return Object.freeze({
  schema:'VAOS_V8_PRODUCT_ENGINEERING_GATE_SUMMARY_V1',
  productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false,
  gates:PRODUCT_ENGINEERING_GATES.map(g=>({...g})),
 });
}
export function mountV8ProductEngineering(host,{onOpen=()=>{}}={}){
 if(!host)return null;
 const doc=host.ownerDocument;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const root=el('section','v8-product-engineering');
 const intro=el('div','v8-product-engineering-intro');
 intro.append(el('p','eyebrow','V8 · PRODUCT ENGINEERING'),el('h2','', 'Product Twin & Engineering Control'));
 intro.append(el('p','subtitle','A single V8 entry point for geometry, composites, analysis and manufacturing evidence. Specialist VAEA tools remain available while their engines and workflows are progressively qualified for native V8 integration.'));
 const boundary=el('p','v8-product-engineering-boundary','AUTHORITY: DEVELOPMENT ONLY · NO ENGINEERING RELEASE · NO PRODUCTION WRITE OR ACTUATION');
 intro.append(boundary);root.append(intro);
 const grid=el('div','v8-product-engineering-gates');grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:12px 0';
 for(const gate of PRODUCT_ENGINEERING_GATES){
  const card=el('article','panel v8-product-engineering-gate');
  card.style.cssText='padding:14px;min-width:0';
  card.append(el('h3','',gate.label),el('span','v8-product-engineering-status',gate.status),el('p','',gate.detail));
  grid.append(card);
 }
 root.append(grid);
 const plybook=el('section','v8-product-engineering-native-plybook');root.append(plybook);mountV8PlyBook(plybook);
 const clt=el('section','v8-product-engineering-native-clt');root.append(clt);mountV8Clt(clt);
 const bom=el('section','v8-product-engineering-native-bom');root.append(bom);mountV8Bom(bom);
 const documents=el('section','v8-product-engineering-native-documents');root.append(documents);mountV8DocumentVersions(documents);
 const links=el('section','panel v8-product-engineering-tools');
 links.append(el('h3','','Specialist workspaces'));
 const list=el('div','v8-product-engineering-links');list.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
 for(const link of PRODUCT_ENGINEERING_LINKS){
  const button=el('button','',link.label);button.type='button';button.addEventListener('click',()=>onOpen(link.id));list.append(button);
 }
 links.append(list);root.append(links);
 const note=el('p','subtitle','Opening a specialist workspace does not run a solver, approve a material, release a design, or submit evidence. Source provenance and human approval remain separate gates.');
 root.append(note);host.replaceChildren(root);
 return ()=>host.replaceChildren();
}
