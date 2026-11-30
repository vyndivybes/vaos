/** Read-only spatial projection of the already filtered, source-backed knowledge view.
 * Positions are layout coordinates, not evidence. Edges are never inferred.
 */
import {universeColor} from './unified-knowledge-render.mjs';

export function spatialKnowledgeGeometry(view){
 const nodes=Array.isArray(view?.nodes)?view.nodes:[];
 const others=nodes.filter(n=>n.id!==view?.focus);
 const positions=new Map();
 others.forEach((node,i)=>{
  const y=1-2*(i+.5)/Math.max(1,others.length),theta=i*2.399963229728653,r=Math.sqrt(Math.max(0,1-y*y));
  const distance=2.25+(.35*(i%5)/4);
  positions.set(node.id,[Math.cos(theta)*r*distance,y*distance,Math.sin(theta)*r*distance]);
 });
 if(nodes.some(n=>n.id===view?.focus))positions.set(view.focus,[0,0,0]);
 return {nodes:nodes.map(n=>({id:n.id,source:n.source,position:positions.get(n.id)})),
  edges:(view?.edges||[]).filter(e=>positions.has(e.from)&&positions.has(e.to)).map(e=>({from:e.from,to:e.to,source:e.source}))};
}

export async function mountKnowledgeThree(stage,view,{onSelect,onUnavailable}={}){
 const THREE=await import('./vendor/three.module.min.js');
 const geometry=spatialKnowledgeGeometry(view);
 if(!geometry.nodes.length)throw Error('EMPTY_SPATIAL_VIEW');
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-hidden','true');
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.1,100),pivot=new THREE.Group();
 scene.add(pivot);camera.position.z=9;
 const sphere=new THREE.IcosahedronGeometry(.095,2);
 const materials=new Map(),positions=new Map(),meshes=[];
 function nodeMaterial(source,selected){
  const key=source+'|'+selected;
  if(!materials.has(key))materials.set(key,new THREE.MeshBasicMaterial({color:selected?'#f5df9c':universeColor(source)}));
  return materials.get(key);
 }
 for(const node of geometry.nodes){
  const mesh=new THREE.Mesh(sphere,nodeMaterial(node.source,node.id===view.focus));
  mesh.position.set(...node.position);
  mesh.userData.id=node.id;
  if(node.id===view.focus)mesh.scale.setScalar(1.9);
  positions.set(node.id,mesh.position);meshes.push(mesh);pivot.add(mesh);
 }
 const segments=[],colors=[];
 for(const edge of geometry.edges){
  const a=positions.get(edge.from),b=positions.get(edge.to);
  segments.push(a.x,a.y,a.z,b.x,b.y,b.z);
  const c=new THREE.Color(universeColor(edge.source));
  colors.push(c.r,c.g,c.b,c.r,c.g,c.b);
 }
 const lines=new THREE.BufferGeometry();
 lines.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));
 lines.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const lineMaterial=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.38,depthWrite:false});
 pivot.add(new THREE.LineSegments(lines,lineMaterial));
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let drag=null,disposed=false,frame=0,zoom=1;
 function draw(){frame=0;if(!disposed&&!document.hidden)renderer.render(scene,camera);}
 function request(){if(!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
 function resize(){
  if(disposed)return;
  const w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
  const gl=renderer.getContext(),dims=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
  const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),dims[0],dims[1]);
  if(!Number.isFinite(limit)||limit<=0)return;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,limit/Math.max(w,h)));
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();request();
 }
 function down(e){if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,ox:pivot.rotation.x,oy:pivot.rotation.y,moved:false};canvas.setPointerCapture(e.pointerId);}
 function move(e){if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;if(!drag.moved)return;pivot.rotation.x=Math.max(-Math.PI/2,Math.min(Math.PI/2,drag.ox+dy*.008));pivot.rotation.y=drag.oy+dx*.008;request();}
 function up(e){
  if(!drag)return;const select=!drag.moved;drag=null;if(!select)return;
  const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
  pointer.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObjects(meshes,false)[0];if(hit)onSelect?.(hit.object.userData.id);
 }
 function cancel(){drag=null;}
 function adjust(factor){zoom=Math.max(.6,Math.min(2.3,zoom*factor));camera.position.z=9/zoom;request();}
 function reset(){pivot.rotation.set(0,0,0);zoom=1;camera.position.z=9;request();}
 function wheel(e){e.preventDefault();adjust(e.deltaY<0?1.12:.89);}
 function lost(e){e.preventDefault();dispose();onUnavailable?.();}
 const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
 function dispose(){
  if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);
  observer?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',request);
  canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);
  canvas.removeEventListener('pointercancel',cancel);canvas.removeEventListener('lostpointercapture',cancel);
  canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('webglcontextlost',lost);
  sphere.dispose();lines.dispose();lineMaterial.dispose();for(const m of materials.values())m.dispose();
  renderer.dispose();canvas.remove();
 }
 try{
  stage.append(canvas);observer?.observe(stage);window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',request);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);
  canvas.addEventListener('pointercancel',cancel);canvas.addEventListener('lostpointercapture',cancel);
  canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('webglcontextlost',lost);
  resize();return {dispose,adjust,reset};
 }catch(e){dispose();throw e;}
}
