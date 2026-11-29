import test from 'node:test';
import assert from 'node:assert/strict';
import {CAMERA_PRESETS,clampFactoryCamera,stepFactoryCamera,resolveCameraTarget,RENDER_QUALITY,factoryPixelRatio} from './factory-twin-cinematic.mjs';
test('factory camera presets include overhead, cinematic and detail view',()=>{
 for(const key of ['overview','top','production','quality'])assert.ok(CAMERA_PRESETS[key]);
 assert.ok(Object.values(CAMERA_PRESETS).every(x=>x.distance>=12&&x.distance<=55));
});
test('camera limits prevent inverted or clipped views and NaNs',()=>{
 const c=clampFactoryCamera({azimuth:Infinity,elevation:-99,distance:999});
 assert.ok(Number.isFinite(c.azimuth));assert.ok(c.elevation>=.22&&c.elevation<=1.52);
 assert.ok(c.distance<=55);
});
test('camera interpolation is bounded and converges to selection with reduced motion supported',()=>{
 const a=CAMERA_PRESETS.overview,b=CAMERA_PRESETS.production;
 const middle=stepFactoryCamera(a,b,.016,false);
 assert.ok(middle.distance>=Math.min(a.distance,b.distance));
 assert.ok(middle.distance<=Math.max(a.distance,b.distance));
 assert.deepEqual(stepFactoryCamera(a,b,.016,true),b);
 assert.deepEqual(stepFactoryCamera(b,b,.016,false),b);
});
test('zone focus uses measured visualization coordinates not physical machine certification',()=>{
 const p=resolveCameraTarget('production');
 assert.equal(p.targetX,-4);assert.equal(p.targetZ,2);
 assert.equal(resolveCameraTarget('unknown').targetX,0);
});
test('quality presets are capped to protect free/low-power browsers',()=>{
 assert.ok(RENDER_QUALITY.balanced.pixelRatio<=1.5);
 assert.ok(RENDER_QUALITY.eco.pixelRatio<=1);
 assert.equal(RENDER_QUALITY.eco.shadows,false);
});

test('ultra factory quality uses native density subject to actual graphics limits',()=>{
 assert.equal(factoryPixelRatio('ultra',2,1920,1080,16384),2);
 assert.equal(factoryPixelRatio('ultra',3,1280,720,16384),3);
 assert.equal(factoryPixelRatio('ultra',2,3840,2160,4096),4096/3840);
 assert.equal(factoryPixelRatio('balanced',2,1920,1080,16384),1.35);
 assert.equal(factoryPixelRatio('eco',2,1920,1080,16384),1);
 assert.equal(factoryPixelRatio('ultra',NaN,1920,1080,16384),1);
 assert.equal(factoryPixelRatio('unknown',2,1920,1080,16384),1.35);
 assert.equal(RENDER_QUALITY.ultra.animatedIndicators,true);
});
