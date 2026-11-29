const rows=[
['security',{subject:'SYN-USER',sessionValid:false,granted:[],requested:['WRITE']},'DENY','SESSION_INVALID'],
['orchestrator',{missionId:'SYN-MISSION',requestedJobs:['QA.VERIFY_RESULT'],availableOwners:[],completedPrerequisites:[]},'HOLD','OWNER_UNAVAILABLE:qa'],
['project',{taskId:'SYN-TASK',dueEpoch:100,observedEpoch:200,completed:false},'HOLD','TASK_OVERDUE'],
['vibpe',{expectedRevision:'R1',observedRevision:'R2',units:'mm',allowablesEvidence:true},'HOLD','CONFIGURATION_MISMATCH'],
['qa',{itemId:'SYN-ITEM',measurementMicrons:120,minimumMicrons:90,maximumMicrons:110,retestEvidence:true},'HOLD','MEASUREMENT_OUTSIDE_LIMITS'],
['risk',{riskId:'SYN-RISK',likelihood:5,severity:5,tolerance:10},'HOLD','RISK_EXCEEDS_SUPPLIED_TOLERANCE'],
['knowledge',{sourceId:'SYN-SOURCE',expectedRevision:'R1',observedRevision:'R1',ageDays:30,maxAgeDays:7},'HOLD','SOURCE_STALE'],
['release',{requiredGates:['QA'],evidencedGates:[],engineeringHold:false},'HOLD','GATE_EVIDENCE_MISSING:QA'],
['commercial',{orderId:'SYN-SO',status:'cancelled',quantity:10,unitPricePaise:10000},'HOLD','CANCELLED_ORDER_NOT_DEMAND'],
['procurement',{itemId:'SYN-SKU',required:10,available:2,unit:'kg',quoteUnit:'each',quotePaise:100},'HOLD','QUOTE_UNIT_MISMATCH'],
['inventory',{itemId:'SYN-SKU',lotId:'SYN-LOT',opening:5,receipts:0,issues:4,reserved:2},'HOLD','NEGATIVE_AVAILABLE_STOCK'],
['production',{jobId:'SYN-JOB',status:'proposed',engineeringReleased:true,qualityHold:true,required:1,available:1},'HOLD','QUALITY_HOLD'],
['maintenance',{assetId:'SYN-ASSET',dueEpoch:100,observedEpoch:200,calibrationEvidence:true},'HOLD','MAINTENANCE_OVERDUE'],
['finance',{invoiceId:'SYN-INV',debits:[100],credits:[90],poPaise:100,grnPaise:100,invoicePaise:100},'HOLD','LEDGER_UNBALANCED'],
['people',{subject:'SYN-EMP',approvedDays:20,attendedDays:21,ratePaise:100,compensationApproved:true},'HOLD','ATTENDANCE_EXCEEDS_APPROVED_DAYS'],
['engineering-configuration',{expectedRevision:'R1',observedRevision:'R1',bomRevision:'R2',effectivityApproved:true,engineeringHold:false},'HOLD','BOM_REVISION_MISMATCH']
];
export const cases=rows.map(([employeeId,record])=>({employeeId,ref:'SYN-'+employeeId,revision:'v1',classification:'SYNTHETIC_ISOLATED',record}));
export const expected=Object.fromEntries(rows.map(([id,record,decision,finding])=>[id,{decision,finding}]));
