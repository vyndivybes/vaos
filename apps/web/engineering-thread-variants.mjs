// Preliminary development variants of an admitted Rev-1 ply register.
// Never copies private design rows or supplier correspondence into this module.
// Reference coupon properties are not exact prepreg design allowables.
import {TORAY_TECHNICAL_DATASHEETS} from './factory-twin-laminate-test-data.mjs';
import {validateSourcePlyBook} from './engineering-thread.mjs';

export const TORAY_DEVELOPMENT_TIERS=Object.freeze(['economical','premium','pro']);
const validPositive=x=>typeof x==='number'&&Number.isFinite(x)&&x>0;
const hold=message=>{throw Error(message)};
const sha256=x=>typeof x==='string'&&/^[a-f0-9]{64}$/i.test(x);
const udGrade=id=>{
 const s=id.toUpperCase();
 const m=s.match(/^(?:UD-)?(T300|T700S|T800S|T800H|M40J)(?:-UD)?(?:-\d+)?$/);
 return m?.[1]||null;
};
const woven=id=>/^WOV-|(?:^|-)TW(?:ILL)?(?:-?\d+)?$/i.test(id);
const axial=angle=>Math.abs(angle%180)<1e-9;
const idSet=(ids,rows,label)=>{
 if(!Array.isArray(ids)||ids.some(x=>typeof x!=='string')||new Set(ids).size!==ids.length)hold('Invalid '+label+' ply IDs');
 const known=new Set(rows.map(x=>x.id));
 if(ids.some(x=>!known.has(x)))hold('Unknown '+label+' ply ID');
 return new Set(ids);
};

// The input basis is a project scenario, never an inferred supplier SKU.
// Use the stated FAW/RC and constituent densities, not the superseded old CPT.
// Halpin-Tsai is a screening estimate; isotropic-fibre shear is an approximation.
export function deriveCandidatePly(grade,basis){
 const t=Object.hasOwn(TORAY_TECHNICAL_DATASHEETS,grade)?TORAY_TECHNICAL_DATASHEETS[grade]:null;
 if(!t)hold('Unknown supplier-reference grade');
 const {fawGm2,resinMassFraction,matrixDensityGcm3}=basis||{};
 if(!validPositive(fawGm2)||fawGm2>2000||!validPositive(resinMassFraction)||resinMassFraction>=1||!validPositive(matrixDensityGcm3)||matrixDensityGcm3>5)hold('Explicit valid FAW, resin mass fraction and matrix density required');
 const fiberDensity=t.fiber.densityKgM3/1000;
 const arealMassGm2=fawGm2/(1-resinMassFraction);
 const fiberThicknessMm=fawGm2/(fiberDensity*1000);
 const resinThicknessMm=(arealMassGm2-fawGm2)/(matrixDensityGcm3*1000);
 const thicknessMm=fiberThicknessMm+resinThicknessMm;
 const densityGcm3=arealMassGm2/(thicknessMm*1000);
 const fiberVolumeFraction=fiberThicknessMm/thicknessMm;
 const Vf=t.fiberVolumeFraction,Em=3.2e9,vm=.35,vf=.2,Ef=t.fiber.tensileModulusPa;
 const halpin=(f,m,xi)=>{const ratio=f/m,eta=(ratio-1)/(ratio+xi);return m*(1+xi*eta*Vf)/(1-eta*Vf)};
 const E2=halpin(Ef,Em,2);
 const G12=halpin(Ef/(2*(1+vf)),Em/(2*(1+vm)),1);
 const nu12=Vf*vf+(1-Vf)*vm;
 return {grade,thicknessMm,arealMassGm2,densityGcm3,fiberVolumeFraction,
   classification:'DEVELOPMENT_ESTIMATE',supplierCouponVf:Vf,referenceResin:t.resinSystem,
   card:{E1MPa:t.composite.E1Pa/1e6,E2MPa:E2/1e6,G12MPa:G12/1e6,nu12,
     prepregArealMassGm2:arealMassGm2,resinSystem:null,
     source:'Toray '+grade+' TDS '+t.date+'; E1 at reference Vf '+(Vf*100)+'%, '+t.resinSystem+' coupon. E2/G12/nu12 screening estimates; CPT/mass from scenario FAW/RC, actual prepreg/resin unverified.'},
   productionAuthorized:false};
}

export function buildTorayTierSource(source,{tier,basis,secondaryPlyIds=[],highModulusPlyIds=[]}={}){
 if(!TORAY_DEVELOPMENT_TIERS.includes(tier))hold('Unknown development tier');
 if(!sha256(source?.cadSha256))hold('Loaded STEP SHA-256 required');
 if(!/^rev[\s_-]*1(?:[\s_-]*issue[\s_-]*a)?$/i.test(source?.plyBook?.revision||''))hold('Admit a Rev-1 Issue A ply schedule first');
 const rows=validateSourcePlyBook({...source,scopeConfirmed:true});
 const secondary=idSet(secondaryPlyIds,rows,'secondary'),high=idSet(highModulusPlyIds,rows,'high-modulus');
 if((tier!=='economical'&&secondary.size)||(tier!=='pro'&&high.size))hold('Ply assignments do not belong to selected tier');
 if(tier==='pro'&&!high.size)hold('Pro tier requires explicit axial M40J candidate ply IDs');
 const cards={},density={},derived=new Map();
 const plies=rows.map(row=>{
  const old=udGrade(row.materialId);
  if(!old){
   if(!woven(row.materialId)||secondary.has(row.id)||high.has(row.id))hold('Unsupported material or substitution: '+row.materialId);
   // Do not substitute a UD coupon card for an unqualified woven product.
   cards[row.materialId]={source:'Historical woven reference: supplier-specific woven prepreg and elastic card unverified',resinSystem:null};
   return {...row};
  }
  if(high.has(row.id)&&(!['T800S','T800H'].includes(old)||!axial(row.orientationDeg)))hold('M40J candidates must be explicitly selected existing axial T800 plies');
  const grade=secondary.has(row.id)?'T300':high.has(row.id)?'M40J':tier==='economical'?'T700S':['T800S','T800H','M40J'].includes(old)?'T800H':'T700S';
  if(!derived.has(grade))derived.set(grade,deriveCandidatePly(grade,basis));
  const p=derived.get(grade);cards[grade]=p.card;density[grade]=p.densityGcm3;
  return {...row,materialId:grade,thicknessMm:p.thicknessMm};
 });
 const configurationId=source.configurationId+'-'+tier;
 // Retain source ply IDs, quantity, orientation, station, side and order. Clear all
 // derived geometry-dependent mass and area claims; recompute against current CAD.
 return {...source,configurationId,scopeConfirmed:true,
  plyBook:{...source.plyBook,configurationId,plies},materialCards:cards,
  materialDensity:density,patchAreas:{},bom:{items:(source.bom?.items||[]).map(x=>({...x,massG:null}))},
  status:'DEVELOPMENT',productionAuthorized:false,releaseAuthorized:false,actuationAuthorized:false};
}
