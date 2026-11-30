/** Decorative, read-only visualization of the existing voice UI state. */
export function hologramProfile(state, reduced=false){
 const profiles={
  listening:{color:0x36e3cf,speed:.45,scale:1.08,active:true},
  working:{color:0x9aaaff,speed:.8,scale:1.05,active:true},
  speaking:{color:0x6cdaff,speed:.65,scale:1.12,active:true},
  ready:{color:0x70d5e5,speed:0,scale:1,active:false}
 };
 const selected=Object.hasOwn(profiles,state)?profiles[state]:profiles.ready;
 return reduced?{...selected,active:false,speed:0}:selected;
}
function bindHologram(){
 const root=document.getElementById('vaos-main-voice');
 const stage=document.getElementById('jarvis-hologram-stage');
 const toggle=document.getElementById('jarvis-hologram-toggle');
 const notice=document.getElementById('jarvis-hologram-notice');
 if(!root||!stage||!toggle||!notice)return;
 let disposeScene=null,revision=0;
 function stop(message='3D off. Voice controls are unchanged.'){
  revision++;
  disposeScene?.();disposeScene=null;
  toggle.disabled=false;
  toggle.setAttribute('aria-pressed','false');
  toggle.textContent='Enable 3D hologram';
  notice.textContent=message;
 }
 toggle.addEventListener('click',async()=>{
  if(disposeScene){stop();return;}
  const current=++revision;
  toggle.disabled=true;
  notice.textContent='Loading local 3D visualization…';
  let renderer,geometry,material,ringGeometry,ringMaterial;
  let frame=0,observer,resizeObserver,intersection;
  let disposed=false,inView=true;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  function dispose(){
   if(disposed)return;
   disposed=true;
   if(frame)cancelAnimationFrame(frame);
   observer?.disconnect();resizeObserver?.disconnect();intersection?.disconnect();
   document.removeEventListener('visibilitychange',drawSoon);
   reduce.removeEventListener?.('change',drawSoon);
   window.removeEventListener('resize',resize);
   stage.removeEventListener('pointermove',pointer);stage.removeEventListener('pointerleave',resetPointer);
   renderer?.domElement.removeEventListener('webglcontextlost',lost);
   geometry?.dispose();material?.dispose();ringGeometry?.dispose();ringMaterial?.dispose();
   if(renderer){renderer.dispose();renderer.domElement.remove();}
  }
  function lost(event){event.preventDefault();stop('3D unavailable; the static visualization and voice controls remain available.');}
  let scene,camera,orb,rings,lastTime=null;
  let targetX=0,targetY=0,angleX=0,angleY=0,elapsed=0;
  function pointer(event){if(reduce.matches)return;const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;targetY=((event.clientX-b.left)/b.width-.5)*.9;targetX=((event.clientY-b.top)/b.height-.5)*-.65;drawSoon();}
  function resetPointer(){targetX=targetY=0;drawSoon();}
  function drawSoon(){
   if(!disposed&&inView&&!document.hidden&&!frame)frame=requestAnimationFrame(draw);
  }
  function draw(time){
   frame=0;
   if(disposed||document.hidden||!inView)return;
   const profile=hologramProfile(root.dataset.voiceState,reduce.matches);
   const dt=lastTime===null?0:Math.min(.05,(time-lastTime)/1000);
   if(reduce.matches){angleX=angleY=targetX=targetY=0;}
   else{angleX+=(targetX-angleX)*.16;angleY+=(targetY-angleY)*.16;}
   const moving=!reduce.matches&&(Math.abs(targetX-angleX)>.002||Math.abs(targetY-angleY)>.002);
   lastTime=profile.active||moving?time:null;
   if(profile.active)elapsed+=dt*profile.speed;
   material.uniforms.uColor.value.setHex(profile.color);
   material.uniforms.uTime.value=elapsed;
   scene.rotation.x=angleX;scene.rotation.y=angleY;
   ringMaterial.color.setHex(profile.color);
   orb.scale.setScalar(profile.scale);
   if(profile.active){orb.rotation.y+=dt*profile.speed;rings.rotation.z+=dt*profile.speed*.45;}
   renderer.render(scene,camera);
   if(profile.active||moving)drawSoon();
  }
  function resize(){
   if(disposed||!renderer)return;
   const width=Math.max(1,stage.clientWidth),height=Math.max(1,stage.clientHeight);
   const gl=renderer.getContext(),dims=gl.getParameter(gl.MAX_VIEWPORT_DIMS);
   const limit=Math.min(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),dims[0],dims[1]);
   if(!Number.isFinite(limit)||limit<=0)return;
   renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,limit/Math.max(width,height)));
   renderer.setSize(width,height,false);material.uniforms.uPixelRatio.value=renderer.getPixelRatio();camera.aspect=width/height;camera.updateProjectionMatrix();drawSoon();
  }
  try{
   const THREE=await import('./vendor/three.module.min.js');
   if(current!==revision)return;
   renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
   renderer.domElement.setAttribute('aria-hidden','true');
   scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(40,1,.1,40);camera.position.z=5;
   const count=12000,points=new Float32Array(count*3);
   for(let i=0;i<count;i++){
    const y=1-2*(i+.5)/count,angle=i*2.399963229728653,r=Math.sqrt(1-y*y);
    points.set([Math.cos(angle)*r,y,Math.sin(angle)*r],i*3);
   }
   geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.BufferAttribute(points,3));
   material=new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0x70d5e5)},uTime:{value:0},uPixelRatio:{value:1}},
    vertexShader:`uniform float uTime;uniform float uPixelRatio;varying float vGlow;
     void main(){float wave=sin(position.y*9.0+position.x*5.0+uTime*2.0);vec3 p=position*(1.0+0.045*wave);vec4 mv=modelViewMatrix*vec4(p,1.0);vGlow=0.55+0.45*wave;gl_PointSize=clamp(12.0*uPixelRatio/max(1.0,-mv.z),1.0,12.0*uPixelRatio);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uColor;varying float vGlow;
     void main(){float r=length(gl_PointCoord-vec2(0.5));float a=1.0-smoothstep(0.04,0.5,r);gl_FragColor=vec4(uColor*(0.8+vGlow*0.45),a*(0.4+vGlow*0.5));}`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
   });
   orb=new THREE.Points(geometry,material);scene.add(orb);
   ringGeometry=new THREE.TorusGeometry(1.35,.008,8,160);
   ringMaterial=new THREE.MeshBasicMaterial({color:0x70d5e5,transparent:true,opacity:.45});
   rings=new THREE.Group();
   for(const tilt of [.35,1.1,1.8]){
    const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.set(tilt,tilt*.7,0);rings.add(ring);
   }
   scene.add(rings);stage.append(renderer.domElement);
   disposeScene=dispose;
   renderer.domElement.addEventListener('webglcontextlost',lost);
   observer=new MutationObserver(drawSoon);observer.observe(root,{attributes:true,attributeFilter: ['data-voice-state']});
   if(typeof ResizeObserver!=='undefined'){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(stage);}
   if(typeof IntersectionObserver!=='undefined'){intersection=new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;lastTime=null;if(inView)drawSoon();});intersection.observe(stage);}
   document.addEventListener('visibilitychange',drawSoon);
   reduce.addEventListener?.('change',drawSoon);
   window.addEventListener('resize',resize,{passive:true});
   stage.addEventListener('pointermove',pointer,{passive:true});stage.addEventListener('pointerleave',resetPointer);
   resize();
   toggle.setAttribute('aria-pressed','true');toggle.textContent='Disable 3D hologram';
   notice.textContent='3D follows the existing voice status. It does not activate the microphone.';
  }catch{
   dispose();if(current===revision)stop('3D unavailable; the static visualization and voice controls remain available.');
  }finally{if(current===revision)toggle.disabled=false;}
 });
 window.addEventListener('pagehide',()=>stop());
}
if(typeof document!=='undefined')bindHologram();
