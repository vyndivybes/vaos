const photoRequests = new WeakMap();

const references = {
 'prepreg-storage': {
  name:'Hexcel HexPly 8552', type:'Carbon prepreg material',
  image:'https://www.hexcel.com/wp-content/uploads/2026/01/prepregs.jpg',
  imageCredit:'Hexcel · HexPly family photograph',
  photoSource:'https://www.hexcel.com/products/prepregs-resins/hexply-prepregs/',
  source:'https://www.hexcel.com/wp-content/uploads/2025/12/HexPly_8552_eu_DataSheet1.pdf',
  specs:[['Matrix','Toughened epoxy'],['UD carbon options','AS4 / IM7'],['Nominal cured ply thickness','0.130 mm AS4 / 0.131 mm IM7 (8552 / 35% / 134)']]
 },
 'prepreg-laser': {
  name:'Eastman Eagle C135', type:'Conveyor cutting reference',
  image:'https://img.nauticexpo.com/images_ne/photo-g/27499-12173646.jpg',
  imageCredit:'Eastman Machine Company via NauticExpo',
  photoSource:'https://www.nauticexpo.com/prod/eastman-machine-company/product-27499-185723.html',
  source:'https://www.eastmancuts.com/products/conveyor-cutting-system/',
  specs:[['System','Conveyorized automated cutter'],['Cutting application','Single- to low-ply materials']]
 },
 curing: {
  name:'ASC Econoclave EC1.5MX3M', type:'Composite autoclave',
  image:'https://www.aschome.com/media/p-autoclave.webp',
  imageCredit:'ASC Process Systems · Econoclave family photograph',
  source:'https://www.aschome.com/products/autoclaves/models/ec1-5mx3m',
  specs:[['Working diameter','1,500 mm'],['Working length','3,000 mm']]
 },
 'frame-dressing': {
  name:'Haas VF-2', type:'Vertical CNC machining center',
  image:'https://images.squarespace-cdn.com/content/v1/62473f002b3a3956587c2cc8/83c553d5-4ead-4194-8fb0-b06b34a126b7/Haas%2BVF-2.png?format=1000w',
  imageCredit:'EVS Metal · VF-2 machine-shop photograph',
  photoSource:'https://www.pennsylvaniamachining.com/',
  source:'https://www.haascnc.com/machines/vertical-mills/vf-series/models/small/vf-2.html',
  specs:[['X / Y / Z travels','762 × 406 × 508 mm'],['Spindle taper','40'],['Standard spindle speed','8,100 rpm']]
 },
 'tending-robot': {
  name:'ABB IRB 1600',type:'Six-axis machine-tending robot reference',
  image:'https://api.one.robotics.abb.com/medias/515Wx515H-IRB-1600-1-main.jpg?context=bWFzdGVyfHJvYm90c3wxNDMxMHxpbWFnZS9qcGVnfGFEWmpMMmd5TVM4NE9EQTBOalUzT1RnM05qRTBMelV4TlZkNE5URTFTRjlKVWtJZ01UWXdNRjh4WDIxaGFXNHVhbkJufDQ5Y2M0ZjQ3MGE1NDhhMzMyNWZiYWQ4MzQ2NzI0ZmJmZDU5Y2UwZWViMWYxMjNlNGVjMWEwYjgzODU1Zjc3NzA',
  imageCredit:'ABB Robotics product image',
  source:'https://one.robotics.abb.com/en/robots/p/IRB-1600',
  specs:[['Robot axes','6'],['Published maximum reach','Up to 1.45 m'],['Published maximum payload','Up to 10 kg, depending on variant']]
 },
 'paint-booth': {
  name:'FANUC P-40iA', type:'Industrial paint robot',
  image:'https://www.fanucamerica.com/uploads/accessories/P-40iA.jpg',
  imageCredit:'FANUC America · Product photograph',
  source:'https://www.fanucamerica.com/products/robot/p-40ia',
  specs:[['Reach','1,300 mm'],['Maximum payload','5 kg'],['Controlled axes','6']]
 },
 production: {
  name:'Park Tool PRS-3.3-2', type:'Bicycle work stand',
  image:'https://www.parktool.com/assets/img/product/_productDetail/PRS-3.3-2_base.jpg',
  imageCredit:'Park Tool · Product photograph',
  source:'https://www.parktool.com/en-int/product/single-arm-professional-work-stand-prs-3-3-2?category=Shop',
  specs:[['Clamp model','100-3D Micro-Adjust'],['Clamping range','23–76 mm']]
 },
 'moulding-press': {
  name:'Wabash Vantage Series', type:'Four-post compression press family',
  image:'https://wabashmpi.com/wp-content/uploads/2023/09/VantageFront.webp',
  imageCredit:'Wabash MPI',
  source:'https://wabashmpi.com/presses-and-equipment/compression-presses/four-post-presses/vantage-series/',
  specs:[['Series tonnage range','15–2,500 tons'],['Series platen size range','12 × 12 to 120 × 60 in']]
 },
 'iso-lab': {
  name:'Instron 8872', type:'Servohydraulic fatigue test system',
  image:'https://img.directindustry.fr/images_di/photo-g/18463-8921032.jpg',
  imageCredit:'Instron via DirectIndustry · Product photograph',
  photoSource:'https://www.directindustry.fr/prod/instron/product-18463-1662864.html',
  source:'https://www.instron.com/wp-content/uploads/2024/07/8872-servohydraulic-fatigue-testing-system-1.pdf',
  specs:[['Dynamic load capacity','±25 kN'],['Frame footprint','Less than 0.4 m²'],['Test system','Linear servohydraulic']]
 },
 'roller-table': {
  name:'Interroll RM 8110 / RM 8111',type:'Straight non-powered roller conveyor',
  image:'https://www.interroll.com/fileadmin/_processed_/6/5/csm_roller-conveyor-rm8110_1840x400_f00d970bbf.jpg',
  imageCredit:'Interroll · Product photograph',
  source:'https://www.interroll.com/products/mcp/rm-8110-rm-8111',
  specs:[['Maximum catalogue load','100 kg/m'],['Roller diameter','50 mm'],['Drive','Non-powered']]
 },
 'bridge-crane': {
  name:'Demag EPKE',type:'Single-girder overhead travelling crane',
  image:'https://www.demagcranes.com/sites/default/files/styles/medium/public/media/images/EPKE-B1-3-mini.png.webp?itok=saeMC2Pi',
  imageCredit:'Demag · EPKE product reference',
  source:'https://www.demagcranes.com/en-in/products/cranes/universal-cranes/epke-single-girder-overhead-travelling-cranes-16-tonnes',
  specs:[['Published range','Up to 16 tonnes'],['Configuration','Single-girder overhead travelling crane']]
 },
 transfer: {
  name:'Interroll Series 1700', type:'Conveyor roller reference',
  image:'https://www.interroll.com/fileadmin/_processed_/a/1/csm_roller-series-1700_1840x400_0a564662d0.jpg',
  imageCredit:'Interroll · Series 1700 product photograph',
  source:'https://www.interroll.com/products/rollers-and-wheels/series-1700-universal',
  specs:[['Conveyor types','Driven and non-driven'],['Example loads','Cartons, totes, drums and tyres']]
 }
};
references.preparation = references['prepreg-storage'];
references['jigs-moulds'] = references['moulding-press'];

const referenceForAsset = {
 COLD_ROOM:'prepreg-storage', CLEANROOM:'preparation', PLY_CUTTER:'prepreg-laser',
 AUTOCLAVE:'curing', CNC_TRIM:'frame-dressing', PAINT_BOOTH:'paint-booth', PAINT_ROBOT:'paint-booth', ROBOT_CELL:'tending-robot',
 ASSEMBLY_BAY:'production', TEST_LAB:'iso-lab', FRAME_PRESS:'moulding-press',
 FORK_PRESS:'moulding-press', CONVEYOR:'transfer',
 ROLLER_TRANSFER:'roller-table', BRIDGE_CRANE:'bridge-crane'
};

export function openEquipmentReference(dialog, id, {name, detail}, hit) {
 if (hit?.assetId) id = referenceForAsset[hit.assetId];
 const reference = Object.hasOwn(references,id) ? references[id] : null;
 const find = key => dialog.querySelector('[data-equipment-' + key + ']');
 const image = find('image');
 const unavailable = find('unavailable');
 const credit = find('credit');
 const loading = find('loading');
 const details = find('specs');
 const origin = find('source');
 const figure = find('figure');
 const request = {};
 photoRequests.set(image,request);
 find('station').textContent = hit?.equipmentId ? name + ' / ' + hit.equipmentId : name;
 find('title').textContent = reference?.name ?? hit?.label ?? 'Equipment reference pending';
 find('type').textContent = reference?.type ?? 'Concept workcell';
 find('description').textContent = detail;
 figure.hidden = !reference?.image;
 image.onload = null;
 image.onerror = null;
 image.removeAttribute('src');
 image.hidden = true;
 unavailable.hidden = true;
 loading.hidden = !reference?.image;
 if (reference?.image) {
  image.alt = reference.imageCredit;
  const show = () => {
   if (photoRequests.get(image)!==request || !image.naturalWidth) return;
   unavailable.hidden=true;
   image.hidden=false;
   loading.hidden=true;
  };
  image.onload=show;
  image.onerror=()=>{
   if(photoRequests.get(image)!==request)return;
   unavailable.hidden=false;
   loading.hidden=true;
  };
  credit.href = reference.photoSource ?? reference.source;
  credit.textContent = reference.imageCredit;
  image.src = reference.image;
  if(image.complete)show();
  else image.decode().then(show,()=>{});
 }
 details.replaceChildren();
 for (const [label, value] of reference?.specs ?? []) {
  const pair = document.createElement('div');
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  description.textContent = value;
  pair.append(term,description);
  details.append(pair);
 }
 if (reference) origin.href = reference.source;
 else origin.removeAttribute('href');
 origin.hidden = !reference;
 find('provenance').textContent = reference
  ? 'Published reference specifications. Installed equipment and live plant readings are unverified.'
  : 'A verified product source has yet to be linked to this station.';
 if (!dialog.open) dialog.showModal();
 // Retain focus for WebGL and accessibility callers without a native trigger.
 dialog.querySelector('button').focus();
}

const PHOTO_STATIONS = [
 ['paint-booth','paint-booth','PAINT_ROBOT','ROBOT-PAINT-01'],
 ['tending-robot','frame-dressing','ROBOT_CELL','ROBOT-01'],
 ['roller-table','production','ROLLER_TRANSFER','FRAME-ROLLER-01'],
 ['bridge-crane','curing','BRIDGE_CRANE','CRANE-CURE-01'],
 ['prepreg-storage','prepreg-storage','COLD_ROOM','COLD_STORAGE-1'],
 ['curing','curing','AUTOCLAVE','AUTOCLAVE-1'],
 ['moulding-press','jigs-moulds','FRAME_PRESS','FRAME_MOULDING-1'],
 ['prepreg-laser','prepreg-laser','PLY_CUTTER','PLY_CUTTING-1'],
 ['frame-dressing','frame-dressing','CNC_TRIM','MACHINING-1'],
 ['production','production','ASSEMBLY_BAY','ASSEMBLY-1'],
 ['iso-lab','iso-lab','TEST_LAB','TEST-01']
];

export function renderEquipmentPhotos(host, inspect) {
 const cards=PHOTO_STATIONS.map(([key,zoneId,assetId,equipmentId])=>{
  const reference=references[key],button=document.createElement('button');
  button.type='button';
  button.dataset.assetReference=key;
  const image=document.createElement('img');
  image.loading='lazy';
  image.decoding='async';
  image.referrerPolicy='no-referrer';
  image.src=reference.image;
  image.alt='';
  image.addEventListener('error',()=>{image.hidden=true;});
  const title=document.createElement('strong');
  title.textContent=reference.name;
  const type=document.createElement('small');
  type.textContent=reference.type;
  const caption=document.createElement('span');
  caption.append(title,type);
  button.append(image,caption);
  button.addEventListener('click',()=>inspect(zoneId,{assetId,equipmentId}));
  return button;
 });
 host.replaceChildren(...cards);
}
