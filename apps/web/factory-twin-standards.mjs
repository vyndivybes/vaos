/**
 * VYNDI carbon bicycle factory standards baseline.
 * Reference mapping only, not a claim of certification or regulatory compliance.
 * Human-reviewed evidence is not itself proof of physical commissioning.
 */
export const FACTORY_STANDARDS=Object.freeze([
 {id:'ISO-23247',reference:'ISO 23247-1:2021 and ISO 23247-5:2026',scope:'Digital twin reference architecture and manufacturing digital thread',owner:'VAOS architecture'},
 {id:'IEC-62541',reference:'IEC 62541 / OPC UA, including IEC 62541-2:2026',scope:'Authenticated industrial equipment information exchange',owner:'OT integration'},
 {id:'ISA-IEC-62443',reference:'ISA/IEC 62443 series (applicable current editions)',scope:'Industrial cybersecurity, zones and conduits, suppliers and operators',owner:'OT cybersecurity'},
 {id:'ISO-12100',reference:'ISO 12100:2010',scope:'Machinery hazard identification, risk assessment and risk reduction',owner:'Machine integrator and site safety'},
 {id:'ISO-13849-1',reference:'ISO 13849-1:2023',scope:'Design and verification of safety-related control functions',owner:'Machine safety engineer'},
 {id:'ISO-10218',reference:'ISO 10218-1:2025 and ISO 10218-2:2025',scope:'Industrial robot and robot-cell safety',owner:'Robot integrator'},
 {id:'ISO-4210',reference:'ISO 4210-2:2023 and ISO 4210-6:2023',scope:'Bicycle safety requirements and frame/fork test methods',owner:'Product QA and independent test lab'},
 {id:'ISO-9001',reference:'ISO 9001:2015 (verify applicable current amendments)',scope:'Quality management, traceability, corrective action and control of documented information',owner:'VYNDI OS quality'},
 {id:'ISO-14119',reference:'ISO 14119:2024',scope:'Guard-associated interlocking devices and prevention of defeat',owner:'Machine safety engineer'},
 {id:'ISO-13850',reference:'ISO 13850:2015',scope:'Emergency-stop design principles',owner:'Machine safety engineer'},
 {id:'ISO-13857',reference:'ISO 13857:2019',scope:'Safety distances for access to hazard zones',owner:'Machine safety engineer'},
 {id:'ISO-17025',reference:'ISO/IEC 17025:2017',scope:'Laboratory competence and traceable measurement results',owner:'Testing and calibration provider'}
].map(x=>Object.freeze({...x,status:'REFERENCE_ONLY',certified:false})));
export const ASSESSMENT_GATES=Object.freeze([
 {id:'digital-thread',standardIds:['ISO-23247','ISO-9001'],evidence:'Approved engineering baseline, lot-to-frame serial, MES/QA record reconciliation'},
 {id:'ot-security',standardIds:['IEC-62541','ISA-IEC-62443'],evidence:'Gateway certificate identity, segmented OT network, replay test, signed read transport'},
 {id:'machine-safety',standardIds:['ISO-12100','ISO-13849-1','ISO-14119','ISO-13850','ISO-13857'],evidence:'Independent machine risk assessment, E-stop/guard validation, acceptance report'},
 {id:'robotics',standardIds:['ISO-10218'],evidence:'Integrator cell risk assessment, safeguarding, functional tests and acceptance'},
 {id:'composite-process',standardIds:['ISO-9001','ISO-17025'],evidence:'Approved material/resin/layup/cure process, calibrated instruments and validated test reports'},
 {id:'bicycle-product',standardIds:['ISO-4210','ISO-17025'],evidence:'Applicable frame/fork and complete bicycle test results, approved release'},
 {id:'personnel',standardIds:['ISO-12100','ISO-9001'],evidence:'Training, operating procedures, emergency response, equipment authorization'}
].map(x=>Object.freeze({...x,status:'HOLD',physicallyQualified:false})));
export function qualifyFactoryStandardEvidence(data={}){
 const standard=FACTORY_STANDARDS.find(x=>x.id===data.standardId);
 if(!standard)return {status:'HOLD',reason:'UNKNOWN_STANDARD',certified:false};
 const valid=typeof data.evidenceId==='string'&&/^[a-zA-Z0-9:_-]{8,100}$/.test(data.evidenceId)
  &&typeof data.reviewer==='string'&&data.reviewer.trim().length>=4&&data.reviewer.length<=150
  &&data.documentIntegrityVerified===true&&data.scopeVerified===true&&data.reviewApproved===true;
 return valid?{status:'EVIDENCE_REVIEWED',standardId:standard.id,evidenceId:data.evidenceId,certified:false,
   reason:'Document-level review only; certification and physical acceptance require independent authority'}
  :{status:'HOLD',standardId:standard.id,reason:'REVIEW_EVIDENCE_INSUFFICIENT',certified:false};
}
export function assessFactoryReadiness(_claims={}){
 return {status:'HOLD',physicalActuationEnabled:false,productReleaseEnabled:false,
  industrialAutomationQualified:false,certified:false,
  gates:ASSESSMENT_GATES.map(x=>({...x})),
  reason:'Physical factory evidence and independent competent signoff not verified by VAOS'};
}
