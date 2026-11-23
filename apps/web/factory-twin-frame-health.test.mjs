import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assessFactoryFirstFrame,describeFactoryFirstFrame} from './factory-twin-frame-health.mjs';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');

test('real first WebGL frame is READY only with visible drawable pixels and a live context',()=>{
 const v=assessFactoryFirstFrame({contextAvailable:true,contextLost:false,
  viewportWidth:945,viewportHeight:450,canvasWidth:1260,canvasHeight:600,
  drawCalls:12,elapsedMs:120});
 assert.equal(v.status,'READY');
 assert.equal(v.reason,'FRAME_DRAWN');
});

test('zero draw calls or a zero-sized canvas is retried before the deadline',()=>{
 const base={contextAvailable:true,contextLost:false,viewportWidth:945,
  viewportHeight:450,canvasWidth:1260,canvasHeight:600,elapsedMs:350};
 assert.equal(assessFactoryFirstFrame({...base,drawCalls:0}).status,'WAIT');
 assert.equal(assessFactoryFirstFrame({...base,drawCalls:0,canvasHeight:1}).reason,'BUFFER_TOO_SMALL');
 assert.equal(assessFactoryFirstFrame({...base,drawCalls:12,viewportHeight:0}).status,'WAIT');
});

test('repeated zero draw calls must eventually FAIL, never be claimed as success',()=>{
 const v=assessFactoryFirstFrame({contextAvailable:true,contextLost:false,
  viewportWidth:945,viewportHeight:450,canvasWidth:1260,canvasHeight:600,
  drawCalls:0,elapsedMs:8000});
 assert.equal(v.status,'FAIL');
 assert.equal(v.reason,'NO_DRAW_CALLS');
 assert.match(describeFactoryFirstFrame(v),/drawCalls=0/);
 assert.match(describeFactoryFirstFrame(v),/945x450/);
});

test('lost WebGL context fails closed instead of claiming the factory is rendered',()=>{
 const verdict=assessFactoryFirstFrame({contextAvailable:false,contextLost:true,
  viewportWidth:900,viewportHeight:500,canvasWidth:1200,canvasHeight:650,
  drawCalls:0,elapsedMs:50});
 assert.equal(verdict.status,'FAIL');
 assert.equal(verdict.reason,'CONTEXT_LOST');
});

test('visible SVG fallback overlays the scene instead of being squeezed in the flex row',async()=>{
 const [css,html]=await Promise.all([read('./factory-twin.css'),read('./factory-twin.html')]);
 assert.match(html,/id="ft-print-plan" class="ft-screen-fallback"/);
 assert.match(css,/\.ft-stage\s*>\s*#ft-print-plan/);
 assert.match(css,/position:\s*absolute\s*!important/);
 assert.match(css,/height:\s*100%\s*!important/);
 assert.match(css,/width:\s*100%\s*!important/);
 assert.match(css,/pointer-events:\s*none/);
});

test('Factory Twin retries transient WebGL readiness without hiding the floor-plan fallback',async()=>{
 const script=await read('./factory-twin.mjs');
 assert.match(script,/assessFactoryFirstFrame\(/);
 assert.match(script,/if\(verdict\.status==='WAIT'\)/);
 assert.match(script,/requestDraw\(\)/);
 assert.match(script,/describeFactoryFirstFrame\(verdict\)/);
 assert.match(script,/ft-screen-fallback/);
 assert.match(script,/await firstFrame/);
});
