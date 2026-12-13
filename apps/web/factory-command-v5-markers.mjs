import {validateNodalStressField,SCOPE_BANNER} from './lib/v28-fea-contour.mjs';

export function equipmentMarkers(box,material){
  const apron=material('safety apron','#152534',.35,.55);
  const yellow=material('bollard','#f0b429',.25,.35);
  return ({id,x,z,assetId},{size:[w,h,d]},{yaw})=>{
    const pad=box('safety apron '+id,w+.44,.03,d+.44,x,.015,z,apron);
    pad.rotation.y=yaw;
    pad.isPickable=false;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const dx of [-w/2-.16,w/2+.16]){
      for(const dz of [-d/2-.16,d/2+.16]){
        const post=box('bollard-'+id,.08,.42,.08,x+c*dx+s*dz,.21,z-s*dx+c*dz,yellow);
        post.isPickable=false;
      }
    }
    if(['AUTOCLAVE','COLD_ROOM','CNC_TRIM','FORK_PRESS','TEST_LAB'].includes(assetId)){
      const beacon=box('scenario beacon-'+id,.11,.14,.11,x,h+.38,z,apron);
      beacon.isPickable=false;
      return beacon;
    }
  };
}

// Coupon-only zone responses stay on the honest "No product contour available" hold;
// only validated CalculiX nodal stress fields with FRD SHA-256 provenance unlock contour status.
export function zoneResult(data,zone,grade){
  const peak=data?.maxStressMpa??data?.vonMisesMaxMpa;
  const statusOk=data?.status==='VERIFIED'||(data?.status===SCOPE_BANNER&&data?.nodalStressField!=null);
  if(data?.ok!==true||data.solver!=='CalculiX'||data.zone!==zone||data.grade!==grade||
     !statusOk||!Number.isFinite(peak)||peak<0){
    return 'HOLD — no verified peak stress for this zone. No product contour available.';
  }
  if(data.nodalStressField!=null){
    const check=validateNodalStressField(data.nodalStressField);
    if(check.valid){
      return 'CalculiX zone '+zone+' peak '+peak.toFixed(1)+' MPa · verified nodal contour ready ('+
        check.normalized.nodeCount+' nodes · FRD '+check.normalized.frd_sha256.slice(0,12)+' · '+check.scopeBanner+').';
    }
    if(data.status!== 'VERIFIED'){
      return 'HOLD — '+check.reason+'. No product contour available.';
    }
  }
  return 'CalculiX zone '+zone+' peak '+peak.toFixed(1)+' MPa. No product contour available.';
}

export function contourFieldStatus(field,expected={}){
  const check=validateNodalStressField(field,expected);
  if(!check.valid){
    return {ready:false,scopeBanner:null,reason:check.reason,message:check.holdMessage};
  }
  return {
    ready:true,
    scopeBanner:check.scopeBanner,
    reason:null,
    message:'CalculiX '+check.normalized.component+' nodal contour ready ('+
      check.normalized.nodeCount+' nodes · peak '+check.normalized.peakVonMisesMpa.toFixed(3)+
      ' MPa · FRD '+check.normalized.frd_sha256.slice(0,12)+' · '+check.scopeBanner+').'
  };
}
