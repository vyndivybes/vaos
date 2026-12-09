import {INDUSTRIAL_HALL, INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';

const scale = INDUSTRIAL_HALL.displayMetresPerUnit;
const CALLOUTS = [
 ['Prepreg cleanroom', 'COLD_ROOM', [-3, 4.8, -1]],
 ['Compression moulding', 'FRAME_PRESS', [-1, 5, -2]],
 ['Autoclave', 'AUTOCLAVE', [1, 4.6, -2]],
 ['Paint booth', 'PAINT_BOOTH', [1, 4.3, -2]],
 ['Roller transfer', 'CONVEYOR', [-4, 2.4, 3]],
 ['ISO 4210 test lab', 'TEST_LAB', [2.8, 3.4, 1]],
 ['Store and packing', 'PACK_DISPATCH', [1.8, 2.5, 2.6]]
];

export function createCutawayCallouts(THREE,host) {
 const layer = document.createElement('div');
 layer.className = 'command-cutaway-callouts';
 layer.setAttribute('aria-hidden','true');
 const labels = CALLOUTS.map(([text,assetId,offset]) => {
  const placement = INDUSTRIAL_LAYOUT.find(asset => asset.assetId === assetId);
  const anchor = [placement.x / scale, 1, placement.z / scale];
  const position = anchor.map((value,index) => value + offset[index]);
  const label = document.createElement('span');
  label.className = 'command-cutaway-label';
  label.textContent = text;
  const line = document.createElement('i');
  layer.append(line,label);
  return {label,line,anchor:new THREE.Vector3(...anchor),position:new THREE.Vector3(...position)};
 });
 host.append(layer);
 const projected = new THREE.Vector3();
 return {
  render(camera,visible) {
   const width = host.clientWidth, height = host.clientHeight;
   layer.hidden = !visible || width < 650;
   if (layer.hidden) return;
   for (const item of labels) {
    projected.copy(item.position).project(camera);
    const x = (projected.x*.5+.5)*width, y = (.5-projected.y*.5)*height;
    const inside = projected.z < 1 && x > 80 && x < width-80 && y > 65 && y < height-55;
    item.label.hidden = item.line.hidden = !inside;
    if (!inside) continue;
    item.label.style.left = x + "px";
    item.label.style.top = y + "px";
    projected.copy(item.anchor).project(camera);
    const dx=(projected.x*.5+.5)*width-x, dy=(.5-projected.y*.5)*height-y;
    item.line.style.width = `${Math.hypot(dx,dy)}px`;
    item.line.style.left = x + "px";
    item.line.style.top = y + "px";
    item.line.style.rotate = Math.atan2(dy,dx) + "rad";
   }
  },
  dispose() { layer.remove(); }
 };
}
