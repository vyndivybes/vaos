import test from 'node:test';
import assert from 'node:assert/strict';
import { intersectsKeepout, validKeepout } from './factory-twin-collision.mjs';
const box = {min:[90,-5,245],max:[110,5,255]};
test('detects narrow keepout between joint and midpoint',()=>{
 assert.equal(intersectsKeepout([0,0,250],[420,0,250],box),true);
});
test('rejects infinite and reversed bounds',()=>{
 assert.equal(validKeepout({min:[0,0,0],max:[Infinity,1,1]}),false);
 assert.equal(validKeepout({min:[2,0,0],max:[1,1,1]}),false);
 assert.equal(validKeepout(null),false);
});
test('parallel segment outside and infinite-line-only intersections are not collisions',()=>{
 assert.equal(intersectsKeepout([0,6,250],[420,6,250],box),false);
 assert.equal(intersectsKeepout([0,0,250],[50,0,250],box),false);
});
test('boundary contact and zero-length point inside count as collision',()=>{
 assert.equal(intersectsKeepout([0,5,250],[90,5,250],box),true);
 assert.equal(intersectsKeepout([100,0,250],[100,0,250],box),true);
});
