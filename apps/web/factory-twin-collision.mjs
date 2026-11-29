// Scenario-only line-segment/AABB geometry; not physical robot safety validation.
const point = p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
export function validKeepout(box) {
  return point(box?.min) && point(box?.max) && box.min.every((v,i)=>v<=box.max[i]);
}
export function intersectsKeepout(a,b,box) {
  if (!point(a) || !point(b) || !validKeepout(box)) throw new TypeError('Invalid segment or keepout');
  let enter=0, exit=1;
  for (let i=0;i<3;i++) {
    const d=b[i]-a[i];
    if (d===0) {
      if (a[i]<box.min[i] || a[i]>box.max[i]) return false;
      continue;
    }
    const t1=(box.min[i]-a[i])/d, t2=(box.max[i]-a[i])/d;
    enter=Math.max(enter,Math.min(t1,t2));
    exit=Math.min(exit,Math.max(t1,t2));
    if (enter>exit) return false;
  }
  return true;
}
