export function equipmentMarkers(box,material){
  const apron=material('safety apron','#152534',.35,.55);
  const yellow=material('bollard','#f0b429',.25,.35);
  const light=material('illustrative beacon','#37d8ff',.2,.2,'#37d8ff');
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
    if(['AUTOCLAVE','PREPREG','CNC_TRIM','FORK_PRESS','TEST_LAB'].includes(assetId)){
      box('illustrative beacon-'+id,.11,.14,.11,x,h+.22,z,light).isPickable=false;
    }
  };
}

// The zone companion currently returns a coupon preview, not a product mesh field.
export function zoneResult(data,zone,grade){
  const peak=data?.maxStressMpa??data?.vonMisesMaxMpa;
  if(data?.ok!==true||data.solver!=='CalculiX'||data.zone!==zone||data.grade!==grade||
     data.status!=='VERIFIED'||!Number.isFinite(peak)||peak<0){
    return 'HOLD — no verified peak stress for this zone. No product contour available.';
  }
  return 'CalculiX zone '+zone+' peak '+peak.toFixed(1)+' MPa. No product contour available.';
}
