import {COMMAND_AISLES,COMMAND_MATERIAL_FLOW,getCommandFacility} from './factory-command-v5-facilities.mjs';

export const COMMAND_XR_MODES=Object.freeze(['immersive-vr','immersive-ar']);
export async function getCommandXRSupport(xr=globalThis.navigator?.xr){
 const checks=await Promise.allSettled(COMMAND_XR_MODES.map(async mode=>Boolean(await xr?.isSessionSupported(mode))));
 return Object.fromEntries(COMMAND_XR_MODES.map((mode,index)=>[mode,checks[index].status==='fulfilled'&&checks[index].value]));
}

export function createCommandXR({THREE,renderer,scene,plant,camera,selectable,renderDesktop,notify,inspect,overlay,xrSystem=globalThis.navigator?.xr,
 rigidTransform=(position,orientation)=>new XRRigidTransform(position,orientation)}){
 const ray=new THREE.Raycaster();
 const background=scene.background;
 let session=null,hitSource=null,busy=false,disposed=false,stop=0;
 const reticle=new THREE.Mesh(new THREE.RingGeometry(.055,.068,32),
  new THREE.MeshBasicMaterial({color:0x6afbe3,side:THREE.DoubleSide}));
 reticle.matrixAutoUpdate=false;
 reticle.visible=false;
 const floorRotation=new THREE.Matrix4().makeRotationX(-Math.PI/2);
 scene.add(reticle);
 let placed=false;

 function teleport(reference,index){
  const room=getCommandFacility(COMMAND_MATERIAL_FLOW[index]);
  const facing=room.row===3?{x:0,y:1,z:0,w:0}:undefined;
  renderer.xr.setReferenceSpace(reference.getOffsetReferenceSpace(rigidTransform({
   x:room.x,y:0,z:COMMAND_AISLES[room.row===1?0:1]
  },facing)));
  notify((index+1)+' of '+COMMAND_MATERIAL_FLOW.length+' · '+room.name);
 }
 function restore(current){
  if(current!==session)return;
  renderer.setAnimationLoop(null);
  hitSource?.cancel();hitSource=null;
  session=null;
  renderer.xr.enabled=false;
  plant.position.set(0,0,0);plant.quaternion.identity();plant.scale.setScalar(1);plant.visible=true;
  reticle.visible=false;scene.background=background;
  renderer.shadowMap.needsUpdate=true;
  if(!disposed){notify('XR session ended.');renderDesktop()}
 }

 async function start(mode){
  if(disposed||busy||session||!COMMAND_XR_MODES.includes(mode))return;
  busy=true;
  const ar=mode==='immersive-ar';
  try{
   // Request runs in the launch button's user activation.
   const current=await xrSystem.requestSession(mode,ar
    ?{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:overlay}}
    :{requiredFeatures:['local-floor']});
   session=current;
   current.addEventListener('end',()=>restore(current),{once:true});
   if(disposed){await current.end();return}
   const originType=ar?'local':'local-floor';
   renderer.xr.setReferenceSpaceType(originType);
   renderer.xr.enabled=true;
   await renderer.xr.setSession(current);
   const origin=renderer.xr.getReferenceSpace();
   if(disposed||session!==current)return;
   if(ar){
    const source=await current.requestHitTestSource({space:await current.requestReferenceSpace('viewer')});
    if(disposed||session!==current){source.cancel();return}
    hitSource=source;
    placed=false;plant.visible=false;scene.background=null;
    notify('Move your device to find a flat surface. Tap the ring to place the factory.');
   }else{stop=0;teleport(origin,stop)}
   if(disposed||session!==current)return;
   current.addEventListener('select',event=>{
    if(ar&&!placed){
     if(!reticle.visible)return;
     plant.position.setFromMatrixPosition(reticle.matrix);
     plant.quaternion.setFromRotationMatrix(reticle.matrix.clone().multiply(floorRotation.clone().invert()));
     plant.scale.setScalar(.06);plant.visible=true;placed=true;reticle.visible=false;
     renderer.shadowMap.needsUpdate=true;
     notify('Factory placed. Select a room to inspect it.');
     return;
    }
    const space=renderer.xr.getReferenceSpace();
    const pose=event.frame.getPose(event.inputSource.targetRaySpace,space);
    if(!pose)return;
    const matrix=new THREE.Matrix4().fromArray(pose.transform.matrix);
    ray.ray.origin.setFromMatrixPosition(matrix);
    ray.ray.direction.set(0,0,-1).transformDirection(matrix);
    const hit=ray.intersectObjects(selectable)[0]?.object.userData;
    if(hit?.zoneId){
     inspect(hit.zoneId);
     notify(getCommandFacility(hit.zoneId).name);
    }else if(!ar){
     stop=(stop+1)%COMMAND_MATERIAL_FLOW.length;
     teleport(origin,stop);
    }
   });
   // A headset controller's secondary action advances even when pointed at equipment.
   if(!ar)current.addEventListener('squeeze',()=>{
    stop=(stop+1)%COMMAND_MATERIAL_FLOW.length;
    teleport(origin,stop);
   });
   renderer.setAnimationLoop((_,frame)=>{
    if(ar&&!placed&&frame){
     const pose=frame.getHitTestResults(hitSource).map(hit=>hit.getPose(origin))
      .find(hit=>hit?.transform.matrix[5]>=.85);
     reticle.visible=Boolean(pose);
     if(pose){
      reticle.matrix.fromArray(pose.transform.matrix).multiply(floorRotation);
      reticle.matrixWorldNeedsUpdate=true;
     }
    }
    renderer.render(scene,camera);
   });
   return true;
  }catch(error){
   const current=session;
   if(current)try{await current.end()}catch{restore(current)}
   if(!disposed)notify('Could not start '+(ar?'AR':'VR')+'. '+(error?.message??'Check device permissions.'));
   return false;
  }finally{busy=false}
 }
 return {start,get active(){return Boolean(session)},dispose(){
  disposed=true;
  const current=session;
  if(current){restore(current);void current.end().catch(()=>{});}
  reticle.removeFromParent();reticle.geometry.dispose();reticle.material.dispose();
 }};
}
