// Conceptual 44 x 28 metre scenario; not a civil/MEP survey or safety approval.
export const INDUSTRIAL_HALL=Object.freeze({length:44,width:28,clearance:.9,aisleHalfWidth:1.2,displayMetresPerUnit:1.5});
export const INDUSTRIAL_LAYOUT=Object.freeze([
  {
    "id": "COLD_STORAGE-1",
    "assetId": "COLD_ROOM",
    "zoneId": "prepreg-storage",
    "x": -11.8,
    "z": -11,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "PLY_CUTTING-1",
    "assetId": "PLY_CUTTER",
    "zoneId": "prepreg-laser",
    "x": -5.8,
    "z": -11,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "AUTOCLAVE-1",
    "assetId": "AUTOCLAVE",
    "zoneId": "curing",
    "x": -17.6,
    "z": -11,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "CLEAN-01",
    "assetId": "CLEANROOM",
    "zoneId": "preparation",
    "x": -18.5,
    "z": -6.5,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FRAME_LAYUP-1",
    "assetId": "LAYUP_STATION",
    "zoneId": "jigs-moulds",
    "x": -18.5,
    "z": -3.1,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FRAME_LAYUP-2",
    "assetId": "LAYUP_STATION",
    "zoneId": "jigs-moulds",
    "x": -14.3,
    "z": -3.1,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FORK_LAYUP-1",
    "assetId": "LAYUP_STATION",
    "zoneId": "jigs-moulds",
    "x": -10.7,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "KITTING-1",
    "assetId": "LAYUP_STATION",
    "zoneId": "preparation",
    "x": -12.9,
    "z": -6.5,
    "representation": "GENERIC_WORKCELL_REPRESENTATION"
  },
  {
    "id": "FRAME_LAYUP-3",
    "assetId": "LAYUP_STATION",
    "zoneId": "jigs-moulds",
    "x": -10.1,
    "z": -3.1,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FRAME_LAYUP-4",
    "assetId": "LAYUP_STATION",
    "zoneId": "jigs-moulds",
    "x": -5.9,
    "z": -3.1,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FORK_LAYUP-2",
    "assetId": "LAYUP_STATION",
    "zoneId": "jigs-moulds",
    "x": -6.7,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "RCV-01",
    "assetId": "CONVEYOR",
    "zoneId": "receiving",
    "x": -18.5,
    "z": 6.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FRAME_MOULDING-1",
    "assetId": "FRAME_PRESS",
    "zoneId": "jigs-moulds",
    "x": -18.5,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FRAME_MOULDING-2",
    "assetId": "FRAME_PRESS",
    "zoneId": "jigs-moulds",
    "x": -14.6,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FORK_MOULDING-1",
    "assetId": "FORK_PRESS",
    "zoneId": "jigs-moulds",
    "x": -13.5,
    "z": 6.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "STORE-01",
    "assetId": "STORAGE_RACK",
    "zoneId": "store01",
    "x": -8.5,
    "z": -6.5,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "DEMOULDING-1",
    "assetId": "LAYUP_STATION",
    "zoneId": "frame-dressing",
    "x": 4.8,
    "z": -11,
    "representation": "GENERIC_WORKCELL_REPRESENTATION"
  },
  {
    "id": "UTIL-01",
    "assetId": "UTILITY_SKID",
    "zoneId": "tool-booth",
    "x": 3.5,
    "z": -3.1,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "TOOLS-01",
    "assetId": "STORAGE_RACK",
    "zoneId": "tool-booth",
    "x": -2.9,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "STORE-02",
    "assetId": "STORAGE_RACK",
    "zoneId": "receiving",
    "x": -8.5,
    "z": 6.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "PPE-01",
    "assetId": "PERSONNEL_SAFETY",
    "zoneId": "office-room",
    "x": -4.7,
    "z": -6.5,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "DEMOULDING-2",
    "assetId": "LAYUP_STATION",
    "zoneId": "frame-dressing",
    "x": 8,
    "z": -3.1,
    "representation": "GENERIC_WORKCELL_REPRESENTATION"
  },
  {
    "id": "MACHINING-1",
    "assetId": "CNC_TRIM",
    "zoneId": "frame-dressing",
    "x": 18.5,
    "z": -11,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "ROBOT-01",
    "assetId": "ROBOT_CELL",
    "zoneId": "frame-dressing",
    "x": 13.7,
    "z": -11,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "INSPECTION-1",
    "assetId": "NDT_METROLOGY",
    "zoneId": "frame-qa",
    "x": 9.2,
    "z": -11,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "TEST-01",
    "assetId": "TEST_LAB",
    "zoneId": "iso-lab",
    "x": 4.5,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "PAINTING-1",
    "assetId": "PAINT_BOOTH",
    "zoneId": "paint-booth",
    "x": 18.8,
    "z": 11.3,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "DRYING-1",
    "assetId": "DRYING_OVEN",
    "zoneId": "paint-booth",
    "x": 14.2,
    "z": 11.3,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "TEST-02",
    "assetId": "TEST_LAB",
    "zoneId": "iso-lab",
    "x": 8.5,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "TEST-03",
    "assetId": "TEST_LAB",
    "zoneId": "iso-lab",
    "x": 12.5,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "ASSEMBLY-1",
    "assetId": "ASSEMBLY_BAY",
    "zoneId": "production",
    "x": 4.5,
    "z": -6.7,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "ASSEMBLY-2",
    "assetId": "ASSEMBLY_BAY",
    "zoneId": "production",
    "x": 9.2,
    "z": -6.7,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "ASSEMBLY-3",
    "assetId": "ASSEMBLY_BAY",
    "zoneId": "production",
    "x": 13.6,
    "z": -6.7,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "ASSEMBLY-4",
    "assetId": "ASSEMBLY_BAY",
    "zoneId": "production",
    "x": 18,
    "z": -6.7,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FINAL-QA-01",
    "assetId": "NDT_METROLOGY",
    "zoneId": "quality",
    "x": 17,
    "z": -3.1,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "FINISHED-01",
    "assetId": "STORAGE_RACK",
    "zoneId": "finished",
    "x": 4.5,
    "z": 7.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "DISPATCH-1",
    "assetId": "PACK_DISPATCH",
    "zoneId": "dispatch",
    "x": 9,
    "z": 7.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "OUT-01",
    "assetId": "CONVEYOR",
    "zoneId": "dispatch",
    "x": 14,
    "z": 7.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "TEST-04",
    "assetId": "TEST_LAB",
    "zoneId": "iso-lab",
    "x": 16.5,
    "z": 3.4,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  },
  {
    "id": "SURFACE_PREP-1",
    "assetId": "LAYUP_STATION",
    "zoneId": "frame-dressing",
    "x": 12.4,
    "z": -3.1,
    "representation": "GENERIC_WORKCELL_REPRESENTATION"
  },
  {
    "id": "PPE-02",
    "assetId": "PERSONNEL_SAFETY",
    "zoneId": "quality",
    "x": 19,
    "z": 7.2,
    "representation": "REFERENCE_RECONSTRUCTED_GEOMETRY"
  }
].map(Object.freeze));
export function validateIndustrialLayout(instances,bounds,{length=44,width=28,clearance=.9,aisleHalfWidth=1.2}={}){
 const issues=[],boxes=[],ids=new Set();
 for(const p of instances){if(ids.has(p.id)){issues.push({id:p.id,reason:"DUPLICATE_ID"});continue}ids.add(p.id);const b=bounds[p.assetId];const hd=p.headingDeg??0;const validBounds=b&&Array.isArray(b.size)&&b.size.length>=3&&b.size.slice(0,3).every(v=>Number.isFinite(v)&&v>0);if(!validBounds||!Number.isFinite(p.x)||!Number.isFinite(p.z)||!Number.isFinite(hd)){issues.push({id:p.id,reason:"INVALID_INSTANCE"});continue}const yaw=(hd%360)*Math.PI/180;const c=Math.abs(Math.cos(yaw))<1e-12?0:Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))<1e-12?0:Math.abs(Math.sin(yaw));const x=(c*b.size[0]+s*b.size[2])/2,z=(s*b.size[0]+c*b.size[2])/2;const box={id:p.id,minX:p.x-x,maxX:p.x+x,minZ:p.z-z,maxZ:p.z+z,height:b.size[1]};boxes.push(box);if(box.minX< -length/2+.5||box.maxX>length/2-.5||box.minZ< -width/2+.5||box.maxZ>width/2-.5)issues.push({id:p.id,reason:"OUTSIDE_HALL"});if(box.minX<aisleHalfWidth&&box.maxX>-aisleHalfWidth||box.minZ<aisleHalfWidth&&box.maxZ>-aisleHalfWidth)issues.push({id:p.id,reason:"MAIN_AISLE_INTRUSION"});}
 for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const a=boxes[i],b=boxes[j];if(a.minX<b.maxX+clearance&&a.maxX>b.minX-clearance&&a.minZ<b.maxZ+clearance&&a.maxZ>b.minZ-clearance)issues.push({id:a.id,other:b.id,reason:"CLEARANCE_OVERLAP"});}
 return {status:issues.length?"HOLD":"SCENARIO",length,width,clearance,aisleWidth:aisleHalfWidth*2,physicalFactoryVerified:false,surveyCertified:false,productionWriteAuthorized:false,issues,boxes};
}

// --- Order10 RC graft from PR #773 layout (813093fd): placement pose + transfer lines.
// Advance-line layout coordinates/validator above remain canonical;
// these exports are required by factory-command-v5-babylon.mjs.
export function industrialPlacementPose(placement,bounds){
 const heading=placement.headingDeg===undefined?0:placement.headingDeg;
 if(!Number.isFinite(heading))throw new RangeError('Invalid equipment heading');
 const yaw=(heading%360)*Math.PI/180;
 const clean=value=>Math.abs(value)<1e-12?0:value;
 const c=clean(Math.cos(yaw)),s=clean(Math.sin(yaw));
 const [width,height,depth]=bounds.size;
 const centreX=bounds.min?(bounds.min[0]+bounds.max[0])/2:0;
 const centreZ=bounds.min?(bounds.min[2]+bounds.max[2])/2:0;
 return {yaw,x:placement.x-c*centreX-s*centreZ,y:-(bounds.min?.[1]??0),z:placement.z+s*centreX-c*centreZ,
  spanX:Math.abs(c)*width+Math.abs(s)*depth,height,spanZ:Math.abs(s)*width+Math.abs(c)*depth};
}

export const INDUSTRIAL_TRANSFER_LINES=Object.freeze([
 Object.freeze({id:'FRAME-ROLLER-01',assetId:'ROLLER_TRANSFER',zoneId:'jigs-moulds',x:-11.5,z:9,label:'Line 1 Â· Carbon frames'}),
 Object.freeze({id:'FORK-ROLLER-01',assetId:'ROLLER_TRANSFER',zoneId:'jigs-moulds',x:-11.5,z:12,label:'Line 2 Â· Carbon forks'})
]);
export const INDUSTRIAL_TRANSFER_MODULES=5;

// Directed schematic process paths, not certified material handling routes.
// The four frame and two fork workcells are parallel alternatives, not sequential stages.
const freezePaths=paths=>Object.freeze(paths.map(path=>Object.freeze(path)));
export const INDUSTRIAL_FLOW_PATHS=Object.freeze({
 inbound:freezePaths([['RCV-01','STORE-01','COLD_STORAGE-1','PLY_CUTTING-1','CLEAN-01','KITTING-1']]),
 frame:freezePaths([1,2,3,4].map(i=>['KITTING-1','FRAME_LAYUP-'+i,'FRAME_MOULDING-'+(i<=2?1:2),'AUTOCLAVE-1'])),
 fork:freezePaths([1,2].map(i=>['KITTING-1','FORK_LAYUP-'+i,'FORK_MOULDING-1','AUTOCLAVE-1'])),
 finishing:freezePaths([['AUTOCLAVE-1','DEMOULDING-1','MACHINING-1','SURFACE_PREP-1','INSPECTION-1','PAINTING-1','DRYING-1'],['AUTOCLAVE-1','DEMOULDING-2','MACHINING-1'],...[1,2,3,4].map(i=>['DRYING-1','ASSEMBLY-'+i,'FINAL-QA-01']),['FINAL-QA-01','FINISHED-01','DISPATCH-1','OUT-01']])
});
export const INDUSTRIAL_LAYOUT_REVISION='CENTRAL_TOOL_SPINE_V2';
export const INDUSTRIAL_CRANE_ANCHOR=Object.freeze({x:-17.6,z:-11});
export const INDUSTRIAL_TOOL_CONTROL=Object.freeze({id:'TOOL-CONTROL-01',x:-2.9,z:6.1,width:1.4,depth:.7});
export const INDUSTRIAL_PANEL_ANCHOR=Object.freeze({x:2,z:-5.2,width:.59,depth:.56});
export function centralSpineFootprints(bounds){
 const transferWidth=bounds.CONVEYOR.size[0]*INDUSTRIAL_TRANSFER_MODULES;
 return [...INDUSTRIAL_TRANSFER_LINES.map(p=>({id:p.id,x:p.x,z:p.z,width:transferWidth,depth:bounds.CONVEYOR.size[2]})),INDUSTRIAL_TOOL_CONTROL,{id:'PDB-01',...INDUSTRIAL_PANEL_ANCHOR}];
}

