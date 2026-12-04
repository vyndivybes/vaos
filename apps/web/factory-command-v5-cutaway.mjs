const CALLOUTS = [
 ['Prepreg cleanroom', [-10.3, 1.3, -4.4], [-14.25, 4.5, -3.25]],
 ['Compression moulding / autoclave', [-4.1, 1.55, -4.4], [-5, 5.7, -5.5]],
 ['Paint booth', [12.3, 1.35, -4.4], [11.5, 5.3, -6]],
 ['Frame transfer line', [-3, .8, 5.3], [-4, 2.2, 8.1]],
 ['Fork transfer line', [-2.9, .8, 3.8], [-7.3, 2.6, 5.9]],
 ['ISO 4210 test lab', [12.3, 1.1, .4], [14.8, 3.5, 1.2]],
 ['Store and packing', [10.4, .7, 5.3], [12.5, 2.5, 7.8]]
];

export function buildCutawayEquipment({box, cylinder, segment, material, selectable}) {
 const steel = material(0xbac6cf, {metalness:.58, roughness:.29});
 const graphite = material(0x29353d, {metalness:.35, roughness:.53});
 const yellow = material(0xeeb536, {metalness:.23, roughness:.35});
 const robotPaint = material(0xe49943, {metalness:.24, roughness:.44});
 const guide = material(0xaef5ff, {emissive:0x54cae5, emissiveIntensity:.8});

 function conveyor(left, right, z, parts) {
  const middle = (left + right) / 2;
  for (const offset of [-.36,.36]) {
   const rail = box(right-left,.12,.065,middle,.66,z+offset,steel);
   rail.userData = {equipment:true, zoneId:'transfer'};
   selectable.push(rail);
   box(right-left,.025,.022,middle,.61,z+offset*1.23,guide);
   for (let x=left+.16; x<right; x+=1.1) {
    box(.065,.6,.065,x,.3,z+offset,graphite);
    box(.18,.045,.16,x,.024,z+offset,steel);
   }
  }
  for (let x=left+.13; x<right-.06; x+=.155) {
   const roller = cylinder(.083,.65,x,.69,z,steel);
   roller.rotation.y = Math.PI/2;
   roller.userData = {equipment:true, zoneId:'transfer'};
   selectable.push(roller);
  }
  for (const x of parts) {
   const point = ([dx,dz]) => [x+dx,.79,z+dz];
   const shape = z > 4 ? [[-.43,-.21],[.36,-.16],[.09,.19],[-.43,-.21],[.38,.17]] :
    [[-.26,-.19],[.23,-.12],[-.28,.21]];
   for (let i=1; i<shape.length; i++) segment(point(shape[i-1]),point(shape[i]),.027,graphite);
  }
 }
 conveyor(-6,5.4,5.28,[-4.9,-2.1,1.1,4.2]);
 conveyor(-6,1.6,3.76,[-5.1,-2.8,.3]);

 // Overhead handling beam and a compact four-column moulding press beside the autoclave.
 for (const x of [-6.3,-2.2]) {
  box(.16,2.82,.16,x,1.41,-5.86,graphite);
  box(.39,.08,.37,x,.04,-5.86,steel);
 }
 box(4.42,.27,.30,-4.25,2.84,-5.86,yellow);
 box(.5,.17,.37,-2.88,2.65,-5.86,graphite);
 segment([-2.88,2.62,-5.86],[-2.88,1.94,-5.86],.025,steel);
 for (const x of [-.7,.7]) for (const z of [-5.38,-4.27]) box(.085,1.91,.085,x,.98,z,steel);
 box(1.57,.16,1.29,0,.16,-4.825,graphite);
 const press = box(1.57,.14,1.29,0,1.87,-4.825,graphite);
 press.userData = {equipment:true, zoneId:'moulding-press'};
 selectable.push(press);
 box(1.32,.18,1.01,0,.98,-4.825,steel);
 cylinder(.34,.46,0,1.59,-4.825,steel).rotation.z = Math.PI/2;

 // Articulated spray arm, shown parked inside its enclosure.
 const base = box(.48,.14,.48,11.26,.10,-4.92,graphite);
 base.userData = {equipment:true, zoneId:'paint-booth'};
 selectable.push(base);
 const arm = [[11.26,.18,-4.92],[11.26,.66,-4.92],[11.52,1.13,-4.88],[12.02,1.2,-4.71],[12.23,.95,-4.49]];
 for (let i=1; i<arm.length; i++) {
  segment(arm[i-1],arm[i],i<3?.095:.055,robotPaint);
  cylinder(i<3?.23:.14,.14,...arm[i],graphite);
 }
 segment(arm.at(-1),[12.34,.93,-4.4],.027,steel);
}

export function createCutawayCallouts(THREE,host) {
 const layer = document.createElement('div');
 layer.className = 'command-cutaway-callouts';
 layer.setAttribute('aria-hidden','true');
 const labels = CALLOUTS.map(([text,anchor,position]) => {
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
