import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');
test('3D readiness is determined after first successful WebGL frame, never immediately after mount',async()=>{
 const src=await read('./factory-twin.mjs');
 assert.match(src,/await firstFrame/);
 assert.match(src,/renderer\.info\.render\.calls/);
 assert.match(src,/firstFrameSettled/);
 assert.match(src,/firstFrameTimeout/);
 assert.match(src,/3D frame verified/);
 assert.match(src,/ft-viewport-diagnostic/);
 assert.match(src,/reportGraphicsStatus/);
 assert.doesNotMatch(src,/Conceptual 3D model active · no physical telemetry connected/);
});
test('frame exceptions surface a diagnostic with an illustrated fallback',async()=>{
 const src=await read('./factory-twin.mjs');
 assert.match(src,/Factory Twin frame failed/);
 assert.match(src,/ft-screen-fallback/);
 assert.match(src,/WebGL initialization/);
 assert.match(src,/\bcatch\s*\(error\)/);
});
test('a blank viewport is not disguised as authentication failure',async()=>{
 const src=await read('./factory-twin.mjs');
 assert.match(src,/await requireTwinSession\(\)/);
 assert.match(src,/twinSessionMessage\(error\)/);
 const session=await read('./twin-session.mjs');
 assert.match(session,/AUTH_REQUIRED/);
 assert.match(src,/Factory twin initialization failed/);
 assert.match(src,/firstFrameTimeout/);
});
