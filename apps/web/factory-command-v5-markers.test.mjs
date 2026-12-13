import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {equipmentMarkers,zoneResult,contourFieldStatus} from './factory-command-v5-markers.mjs';

test('equipment markers rotate with the local footprint and never intercept picking',()=>{
  const meshes=[];
  const draw=equipmentMarkers((name,w,h,d,x,y,z)=>{
    const mesh={name,w,h,d,x,y,z,rotation:{},isPickable:true};
    meshes.push(mesh);
    return mesh;
  },()=>({}));
  const asset={id:'test',assetId:'CNC_TRIM',x:3,z:4};
  draw(asset,{size:[4,2,1]},{yaw:Math.PI/2});
  assert.equal(meshes.length,6);
  assert.equal(meshes[0].rotation.y,Math.PI/2);
  assert.equal(meshes[0].w,4.44);
  assert.equal(meshes[5].y,2.38);
  assert.ok(meshes.every(m=>!m.isPickable));
  const corners=meshes.slice(1,5).map(m=>[m.x.toFixed(2),m.z.toFixed(2)]);
  assert.deepEqual(corners.sort(),[['2.34','1.84'],['2.34','6.16'],['3.66','1.84'],['3.66','6.16']]);
  meshes.length=0;
  draw({...asset,assetId:'OTHER'},{size:[2,1,1]},{yaw:0});
  assert.equal(meshes.length,5);
});

test('zone previews, mismatched results and missing stress cannot substantiate a contour',()=>{
  const result={ok:true,solver:'CalculiX',zone:'DT',grade:'T700S',datPreview:'sample'};
  const show=data=>zoneResult(data,'DT','T700S');
  assert.match(show(result),/^HOLD/);
  const verified={...result,status:'VERIFIED',maxStressMpa:25};
  for(const patch of [{zone:'other'},{grade:'other'},{status:'HOLD'},{ok:false},
    ...[null,'',-1,Infinity,NaN].map(maxStressMpa=>({maxStressMpa}))]){
    assert.match(show({...verified,...patch}),/^HOLD/);
  }
  assert.match(show(verified),/25.0 MPa. No product contour/);
});
test('overhead beacons follow modeled equipment events and never claim plant authority',async()=>{
  const {buildFactoryControlLayer,CONTROL_STATE_COLORS}=await import('./factory-command-v5-control-layer.mjs');
  const {INDUSTRIAL_LAYOUT}=await import('./factory-twin-industrial-layout.mjs');
  const {buildDesMotionFrames}=await import('./factory-command-v5-des-motion.mjs');
  const bounds=Object.fromEntries(INDUSTRIAL_LAYOUT.map(a=>[a.assetId,{size:[1,2,3]}]));
  const box=()=>({rotation:{}});
  const material=(_,color)=>color;
  const draw=equipmentMarkers(box,material);
  const screens=new Map();
  for(const asset of INDUSTRIAL_LAYOUT){
    const beacon=draw(asset,bounds[asset.assetId],{yaw:0});
    if(beacon)screens.set(asset.id,[beacon]);
  }
  assert.ok(screens.has('COLD_STORAGE-1'));
  const layer=buildFactoryControlLayer({box,material,bounds,screenMeshes:screens});
  const id='AUTOCLAVE-1',lamp=screens.get(id)[0];
  const frames=buildDesMotionFrames(['STAGE_START','MACHINE_FAILURE','REPAIR_COMPLETE'].map((kind,i)=>({kind,equipmentId:id,timeMin:i+1})),4);
  for(const [i,state] of ['running','down','idle'].entries()){
    layer.setFrame(frames[i+1]);
    assert.equal(lamp.material,CONTROL_STATE_COLORS[state]);
    assert.equal(layer.read(id).physicalControl,false);
  }
  layer.setFrame(frames[1]);
  layer.setPlaying(false);
  assert.equal(lamp.material,CONTROL_STATE_COLORS.paused);
  layer.setFrame(null);
  assert.equal(layer.read(id).physicalControl,false);
  assert.equal(lamp.material,CONTROL_STATE_COLORS.reference);
});

test('verified CalculiX nodal stress fields unlock contour status while coupon-only and synthetic fields stay on hold',()=>{
  const artifact=JSON.parse(fs.readFileSync(new URL('../../digital-thread/reviews/r56-v28/V28_FRAME_FORK_NODAL_STRESS_FIELD.json',import.meta.url),'utf8'));
  const frameField=artifact.frame;

  // Coupon-only verified response still returns honest "No product contour available."
  const couponOnly={ok:true,solver:'CalculiX',zone:'DT',grade:'T700S',status:'VERIFIED',maxStressMpa:7.423};
  assert.match(zoneResult(couponOnly,'DT','T700S'),/7\.4 MPa\. No product contour available\./);

  // Real verified CalculiX nodal stress field unlocks contour status with honest screening scope banner
  const withField={...couponOnly,status:'SCREENING_SOLVED_NOT_ISO4210_CERTIFIED',nodalStressField:frameField};
  const msg=zoneResult(withField,'DT','T700S');
  assert.match(msg,/verified nodal contour ready/);
  assert.match(msg,/SCREENING_SOLVED_NOT_ISO4210_CERTIFIED/);
  assert.ok(msg.includes(frameField.frd_sha256.slice(0,12)));

  // Synthetic or coupon-only nodalStressField fails closed
  const syntheticResp={...couponOnly,nodalStressField:{...frameField,synthetic:true}};
  assert.match(zoneResult(syntheticResp,'DT','T700S'),/No product contour available\./);

  const badStatusField={...withField,nodalStressField:{...frameField,frd_sha256:'bad'}};
  assert.match(zoneResult(badStatusField,'DT','T700S'),/^HOLD — .*No product contour available\./);

  // contourFieldStatus helper
  assert.equal(contourFieldStatus(frameField).ready,true);
  assert.equal(contourFieldStatus({...frameField,couponOnly:true}).ready,false);
});
