import {FACTORY_ZONES} from './factory-twin-model.mjs';
export const CAMERA_PRESETS=Object.freeze({
 overview:Object.freeze({azimuth:-.72,elevation:.82,distance:29,targetX:0,targetZ:0}),
 top:Object.freeze({azimuth:-.65,elevation:1.47,distance:32,targetX:0,targetZ:0}),
 production:Object.freeze({azimuth:-.95,elevation:.66,distance:21,targetX:-4,targetZ:2}),
 quality:Object.freeze({azimuth:-.43,elevation:.64,distance:21,targetX:4,targetZ:-3}),
 walkthrough:Object.freeze({azimuth:-.36,elevation:.26,distance:15.5,targetX:-1.2,targetZ:-.6})
});
export const RENDER_QUALITY=Object.freeze({
 eco:Object.freeze({pixelRatio:1,shadows:false,animatedIndicators:false}),
 balanced:Object.freeze({pixelRatio:1.35,shadows:false,animatedIndicators:true}),
 ultra:Object.freeze({pixelRatio:Infinity,shadows:false,animatedIndicators:true})
});
/** Ultra uses the native pixel density, constrained only by graphics buffer limits. */
export function factoryPixelRatio(profile,deviceRatio,width,height,maxBuffer){
 const quality=Object.hasOwn(RENDER_QUALITY,profile)?RENDER_QUALITY[profile]:RENDER_QUALITY.balanced;
 const native=Number.isFinite(deviceRatio)&&deviceRatio>0?deviceRatio:1;
 const largest=Math.max(1,width,height);
 return Math.min(native,quality.pixelRatio,maxBuffer/largest);
}
const sane=(value,fallback)=>Number.isFinite(value)?value:fallback;
const within=(n,min,max)=>Math.min(max,Math.max(min,n));
export function clampFactoryCamera(raw={}){
 return {azimuth:within(sane(raw.azimuth,CAMERA_PRESETS.overview.azimuth),-Math.PI*4,Math.PI*4),
  elevation:within(sane(raw.elevation,.82),.22,1.52),
  distance:within(sane(raw.distance,29),12,55),
  targetX:within(sane(raw.targetX,0),-15,15),
  targetZ:within(sane(raw.targetZ,0),-12,12)};
}
export function resolveCameraTarget(zoneId){
 const zone=FACTORY_ZONES.find(z=>z.id===zoneId);
 return {targetX:zone?.x??0,targetZ:zone?.z??0};
}
export function stepFactoryCamera(current,target,dt=.016,reducedMotion=false){
 const a=clampFactoryCamera(current),b=clampFactoryCamera(target);
 if(reducedMotion)return {...b};
 const interval=within(sane(dt,.016),0,.05);
 // Exponential damping avoids overshoot/jarring camera transitions at variable frame rates.
 const k=1-Math.exp(-8*interval);
 const next=Object.fromEntries(Object.keys(a).map(key=>[key,a[key]+(b[key]-a[key])*k]));
 return Object.keys(next).every(key=>Math.abs(next[key]-b[key])<.002)?{...b}:next;
}
