/* Local decorative WebGL; never handles credentials or session state. */
// Decorative raster budget leaves GPU headroom for the interactive factory.
export function galacticRasterSize(width,height,dpr=1,quiet=false){
 const w=Number.isFinite(width)&&width>0?Math.floor(width)||1:1;
 const h=Number.isFinite(height)&&height>0?Math.floor(height)||1:1;
 const ratio=Math.min(Number.isFinite(dpr)&&dpr>0?dpr:1,quiet?1:1.25,Math.sqrt(1400000/(w*h)));
 return {width:Math.max(1,Math.min(1400000,Math.floor(w*ratio))),height:Math.max(1,Math.min(1400000,Math.floor(h*ratio)))};
}
export function mountGalacticScene(host,{entry=false,quiet=false}={}){
 if(!host||typeof window==='undefined'||host.querySelector('[data-galactic-canvas]'))return;
 const canvas=document.createElement('canvas');canvas.dataset.galacticCanvas='';canvas.setAttribute('aria-hidden','true');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)');
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)return;
 const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
 const fs=`precision mediump float;uniform vec2 res,mouse;uniform float time,arrival,quiet;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=a*noise(p);p=p*2.12+7.;a*=.5;}return n;}
 float stars(vec2 q,float scale){vec2 v=q*scale,i=floor(v),f=fract(v)-.5;float h=hash(i);return step(.976,h)*(1.-smoothstep(.015,.12,length(f)));}
 void main(){vec2 uv=(gl_FragCoord.xy-.5*res)/res.y;vec2 p=uv+mouse*.08;float zoom=1.+arrival*.55;p/=zoom;
 vec3 col=vec3(.016,.026,.035);float cloud=fb(p*4.+vec2(time*.012,0));float band=exp(-pow((p.y+p.x*.36)*3.,2.));col+=vec3(.04,.24,.15)*pow(cloud,2.)*band+vec3(.03,.16,.22)*pow(fb(p*5.-3.),3.)*band;
 col+=vec3(.62,.96,.78)*stars(p+mouse*.07,38.);col+=vec3(.38,.84,.92)*stars(p+mouse*.22,65.);col+=vec3(.88,.98,.92)*stars(p+mouse*.45,19.);
 vec2 planet=p-vec2(-.58,-.53);float d=length(planet)-.51;float rim=exp(-abs(d)*42.);col+=vec3(.12,.68,.40)*rim;col=mix(col,vec3(.012,.022,.028)+vec3(.03,.16,.11)*max(0.,planet.y+.18),1.-smoothstep(-.006,.008,d));
 col*=1.-quiet*.52;col*=1.-.25*min(1.,length(uv));gl_FragColor=vec4(col,1.);}`;
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('GALACTIC_SHADER');}return s;};
 let program,v,f,buffer;try{v=shader(gl.VERTEX_SHADER,vs);f=shader(gl.FRAGMENT_SHADER,fs);program=gl.createProgram();gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('GALACTIC_LINK');buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.useProgram(program);const p=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);}catch{if(program)gl.deleteProgram(program);if(v)gl.deleteShader(v);if(f)gl.deleteShader(f);return;}
 host.prepend(canvas);host.dataset.galacticRenderer='webgl';let frame=0,x=0,y=0,tx=0,ty=0,disposed=false,start=performance.now(),last=start,lastDraw=-Infinity;
 const u=Object.fromEntries(['res','mouse','time','arrival','quiet'].map(n=>[n,gl.getUniformLocation(program,n)]));
 function schedule(){if(!disposed&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
 function draw(now){frame=0;if(disposed||document.hidden)return;if(!reduced.matches&&now-lastDraw<1000/30-1){schedule();return;}lastDraw=now;const dt=Math.min(.05,(now-last)/1000);last=now;const k=1-Math.exp(-dt*10);x+=(tx-x)*k;y+=(ty-y)*k;const {width:w,height:h}=galacticRasterSize(canvas.clientWidth,canvas.clientHeight,devicePixelRatio,quiet);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h);}gl.uniform2f(u.res,w,h);gl.uniform2f(u.mouse,reduced.matches?0:x,reduced.matches?0:y);gl.uniform1f(u.time,reduced.matches?0:(now-start)/1000);gl.uniform1f(u.arrival,entry&&!reduced.matches?Math.exp(-(now-start)/450):0);gl.uniform1f(u.quiet,quiet?1:0);gl.drawArrays(gl.TRIANGLES,0,3);if(!reduced.matches&&(!quiet||Math.abs(tx-x)+Math.abs(ty-y)>.003||entry&&now-start<1800))schedule();}
 const move=e=>{if(reduced.matches||!fine.matches||e.pointerType==='touch')return;tx=e.clientX/Math.max(1,innerWidth)*2-1;ty=1-e.clientY/Math.max(1,innerHeight)*2;schedule();};
 const reset=()=>{tx=ty=0;schedule();};const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else schedule();};
 const dispose=()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('pointermove',move);window.removeEventListener('blur',reset);window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener?.('change',reset);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(v);gl.deleteShader(f);canvas.remove();delete host.dataset.galacticRenderer;window.removeEventListener('pagehide',pageHide);window.removeEventListener('pageshow',pageShow);};
 const pageHide=e=>{if(e.persisted){cancelAnimationFrame(frame);frame=0;}else dispose();};
 const pageShow=e=>{if(e.persisted){last=performance.now();lastDraw=-Infinity;schedule();}};
 window.addEventListener('pointermove',move,{passive:true});window.addEventListener('blur',reset);window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',visibility);reduced.addEventListener?.('change',reset);canvas.addEventListener('webglcontextlost',dispose,{once:true});window.addEventListener('pagehide',pageHide);window.addEventListener('pageshow',pageShow);schedule();
}
