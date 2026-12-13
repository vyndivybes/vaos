import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentMarkers,zoneResult} from './factory-command-v5-markers.mjs';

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
  assert.equal(lamp.material,CONTROL_STATE_COLORS.reference);
});
