/**
 * First-frame guard for the conceptual Three.js Factory Twin.
 *
 * A successful renderer.render() call is not evidence of a usable scene.
 * Draw-call, buffer, viewport and context checks must all pass; intermittent
 * zero-sized first frames are retried instead of permanently breaking the view.
 * Timeouts fail closed to the visible SVG floor plan.
 */
const finiteNonnegative=n=>Number.isFinite(n)&&n>=0?n:0;
export function assessFactoryFirstFrame({
 contextAvailable=false,contextLost=false,
 viewportWidth=0,viewportHeight=0,canvasWidth=0,canvasHeight=0,
 drawCalls=0,elapsedMs=0,timeoutMs=8000
}={}){
 const dimensions=[viewportWidth,viewportHeight,canvasWidth,canvasHeight]
  .map(finiteNonnegative).map(Math.floor);
 const [vw,vh,cw,ch]=dimensions;
 const calls=Math.floor(finiteNonnegative(drawCalls));
 const elapsed=finiteNonnegative(elapsedMs);
 let reason='FRAME_DRAWN';
 if(contextLost)reason='CONTEXT_LOST';
 else if(!contextAvailable)reason='NO_CONTEXT';
 else if(vw<2||vh<2)reason='VIEWPORT_TOO_SMALL';
 else if(cw<2||ch<2)reason='BUFFER_TOO_SMALL';
 else if(calls<1)reason='NO_DRAW_CALLS';
 return Object.freeze({
  status:reason==='FRAME_DRAWN'?'READY':
   reason==='CONTEXT_LOST'||reason==='NO_CONTEXT'||elapsed>=finiteNonnegative(timeoutMs)?'FAIL':'WAIT',
  reason,viewportWidth:vw,viewportHeight:vh,canvasWidth:cw,canvasHeight:ch,
  drawCalls:calls,elapsedMs:Math.floor(elapsed)
 });
}
export function describeFactoryFirstFrame(verdict){
 return verdict.reason+' · viewport='+verdict.viewportWidth+'x'+verdict.viewportHeight+
  ' buffer='+verdict.canvasWidth+'x'+verdict.canvasHeight+
  ' drawCalls='+verdict.drawCalls+' elapsed='+verdict.elapsedMs+'ms';
}
