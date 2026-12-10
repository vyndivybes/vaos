// Bounded analytical teaching examples, not ISO 4210 procedure, limits, calibration or hardware authorization.
import {INDUSTRIAL_LAYOUT} from './factory-twin-industrial-layout.mjs';
export const LAB_REFERENCE_METHODS=Object.freeze([
 {
  "part": 3,
  "rig": "TEST-01",
  "name": "Force gauge reference",
  "max": 500,
  "preset": 100,
  "model": "Synthetic 0.2% gain error",
  "kind": "calibration"
 },
 {
  "part": 4,
  "rig": "TEST-02",
  "name": "Brake torque and work",
  "max": 300,
  "preset": 100,
  "model": "0.33 m effective radius; one revolution; no thermal model",
  "kind": "braking"
 },
 {
  "part": 5,
  "rig": "TEST-01",
  "name": "Steering torsion",
  "max": 500,
  "preset": 100,
  "model": "0.30 m lever; 1000 N·m/rad torsional stiffness",
  "kind": "steering"
 },
 {
  "part": 6,
  "rig": "TEST-03",
  "name": "Frame/fork elastic load",
  "max": 1200,
  "preset": 600,
  "model": "80 N/mm linear reference stiffness; not fatigue life",
  "kind": "frame"
 },
 {
  "part": 7,
  "rig": "TEST-02",
  "name": "Wheel radial compliance",
  "max": 1000,
  "preset": 400,
  "model": "200 N/mm linear reference stiffness",
  "kind": "wheel"
 },
 {
  "part": 8,
  "rig": "TEST-04",
  "name": "Pedal/crank load",
  "max": 1000,
  "preset": 400,
  "model": "0.17 m crank lever; no failure model",
  "kind": "drive"
 },
 {
  "part": 9,
  "rig": "TEST-04",
  "name": "Saddle/seatpost compression",
  "max": 1000,
  "preset": 400,
  "model": "120 N/mm linear reference stiffness",
  "kind": "saddle"
 }
].map(Object.freeze));
const BOARD_STATES=Object.freeze(["unavailable","reference","idle","running","paused","down","complete"]);
const BOARD_SOURCES=Object.freeze(["NO_MODELED_SIGNAL","REFERENCE_MOTION","DES_REPLAY","DES_HORIZON","VIRTUAL_PLC","VIRTUAL_PLC_INVALID","ANALYTICAL_LAB_REFERENCE"]);
export function labReferenceSample(method,peakN,progress){
 const m=LAB_REFERENCE_METHODS[method];
 if(!Number.isInteger(method)||!m||!Number.isFinite(peakN)||peakN<=0||peakN>m.max||!Number.isFinite(progress)||progress<0||progress>1)return {status:'INVALID_SCENARIO',physicalControl:false};
 const forceN=progress===0||progress===1?0:peakN*Math.sin(Math.PI*progress);
 const values={forceN};
 if(m.kind==='calibration')Object.assign(values,{indicatedN:forceN*1.002,errorN:forceN*.002});
 else if(m.kind==='braking')Object.assign(values,{torqueNm:forceN*.33,workPerTurnJ:forceN*.33*2*Math.PI});
 else if(m.kind==='steering')Object.assign(values,{torqueNm:forceN*.3,twistDeg:forceN*.3/1000*180/Math.PI});
 else if(m.kind==='frame')values.displacementMm=forceN/80;
 else if(m.kind==='wheel')values.displacementMm=forceN/200;
 else if(m.kind==='drive')values.torqueNm=forceN*.17;
 else if(m.kind==='saddle')values.displacementMm=forceN/120;
 return {status:'SCENARIO',source:'ANALYTICAL_LAB_REFERENCE',rig:m.rig,method,peakN,progress,state:progress===0?'idle':progress===1?'complete':'running',stroke:forceN/m.max,values,physicalControl:false,certification:false,approvedTestRecord:false};
}
// Custom application checksum on a virtual CAN-shaped 11-bit identifier and 8-byte payload.
// This is an offline register loopback; it is not a CAN controller, wire protocol or real PCI driver.
function checksum(bytes){let crc=0;for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=((crc&128)?(crc<<1)^7:crc<<1)&255;}return crc;}
export function encodeBoardFrame(id,state,seq=0){
 const index=INDUSTRIAL_LAYOUT.findIndex(x=>x.id===id);
 if(index<0||state?.id!==id||!BOARD_STATES.includes(state.state)||!BOARD_SOURCES.includes(state.source)||!Number.isInteger(seq)||seq<0||seq>65535)return null;
 const canId=0x300+index;
 const valid=state.state!=='unavailable';
 const payload=[1,BOARD_STATES.indexOf(state.state),BOARD_SOURCES.indexOf(state.source),valid?1:0,seq&255,seq>>8,Number.isFinite(state.heaterPct)&&state.heaterPct>=0&&state.heaterPct<=100?Math.round(state.heaterPct):255];
 payload.push(checksum([canId>>8,canId&255,...payload]));
 return {canId,payload,physicalControl:false};
}
export function decodeBoardFrame(id,frame){
 const idx=INDUSTRIAL_LAYOUT.findIndex(x=>x.id===id);
 const fail=reason=>({status:'REJECTED',reason,physicalControl:false});
 if(idx<0||!frame||frame.canId!==0x300+idx||!Array.isArray(frame.payload)||frame.payload.length!==8||!frame.payload.every(n=>Number.isInteger(n)&&n>=0&&n<=255))return fail('INVALID_FRAME');
 const p=frame.payload;
 if(checksum([frame.canId>>8,frame.canId&255,...p.slice(0,7)])!==p[7])return fail('APPLICATION_CRC');
 if(p[0]!==1||p[1]>=BOARD_STATES.length||p[2]>=BOARD_SOURCES.length||p[3]!==Number(p[1]!==0)||(p[6]>100&&p[6]!==255))return fail('INVALID_REGISTER');
 return {status:p[3]?'DECODED':'UNAVAILABLE',state:BOARD_STATES[p[1]],source:BOARD_SOURCES[p[2]],sequence:p[4]+256*p[5],heaterPct:p[6]===255?null:p[6],physicalControl:false};
}
