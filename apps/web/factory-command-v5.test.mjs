import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
 FACTORY_COMMAND_V5_DEPARTMENTS,FACTORY_COMMAND_V5_KPIS,
 FACTORY_COMMAND_V5_CHARTS,resolveCommandDepartment,makeCommandEvidence,
 makeTrendPath
} from './factory-command-v5-model.mjs';
const read=path=>readFile(new URL(path,import.meta.url),'utf8');

test('seven distinct laboratory teaching models use bounded SI load calculations, never certify',async()=>{
 const {LAB_REFERENCE_METHODS:m,labReferenceSample:r}=await import('./factory-command-v5-scientific-lab.mjs');
 assert.equal(m.length,7);
 for(let i=0;i<m.length;i++){
  const peak=r(i,m[i].preset,.5),end=r(i,m[i].preset,1);
  assert.equal(peak.status,'SCENARIO');assert.equal(peak.values.forceN,m[i].preset);assert.equal(peak.rig,m[i].rig);
  assert.equal(peak.approvedTestRecord,false);assert.equal(peak.physicalControl,false);assert.equal(peak.certification,false);
  assert.equal(end.values.forceN,0);assert.equal(end.state,'complete');assert.equal(r(i,m[i].max+1,.5).status,'INVALID_SCENARIO');
 }
 assert.ok(Math.abs(r(0,100,.5).values.indicatedN-100.2)<1e-9);
 assert.equal(r(1,100,.5).values.torqueNm,33);
 assert.equal(r(3,600,.5).values.displacementMm,7.5);
 assert.equal(r(4,400,.5).values.displacementMm,2);
 assert.equal(r(5,400,.5).values.torqueNm,68);
 assert.equal(r(6,600,.5).values.displacementMm,5);
 assert.equal(r(7,100,.5).status,'INVALID_SCENARIO');
 assert.equal(r(0,100,NaN).status,'INVALID_SCENARIO');
});
test('41 unique virtual I/O board identifiers, correct loopback and corrupt/offline rejection',async()=>{
 const {encodeBoardFrame:encode,decodeBoardFrame:decode}=await import('./factory-command-v5-scientific-lab.mjs');
 const {INDUSTRIAL_LAYOUT}=await import('./factory-twin-industrial-layout.mjs');
 const ids=new Set();
 for(const p of INDUSTRIAL_LAYOUT){
  const frame=encode(p.id,{id:p.id,state:'running',source:'DES_REPLAY'},65535);
  ids.add(frame.canId);assert.equal(frame.payload.length,8);
  const result=decode(p.id,frame);assert.equal(result.status,'DECODED');assert.equal(result.sequence,65535);assert.equal(result.physicalControl,false);
  const bad={...frame,payload:[...frame.payload]};bad.payload[1]^=1;
  assert.equal(decode(p.id,bad).reason,'APPLICATION_CRC');
  assert.equal(decode(p.id,null).status,'REJECTED');
 }
 assert.equal(ids.size,41);
 const id=INDUSTRIAL_LAYOUT[0].id;
 assert.equal(decode(id,encode(id,{id,state:'unavailable',source:'NO_MODELED_SIGNAL'})).status,'UNAVAILABLE');
 assert.equal(encode(id,{id,state:'fake',source:'DES_REPLAY'}),null);
});

test('reference-inspired operational view has ten distinct, actionable departments',()=>{
 // RC harmonization: mainline model adds Composites & Curing and Surface
 // Finishing & Paint departments and zones maintenance/utilities to tool-booth.
 assert.equal(FACTORY_COMMAND_V5_DEPARTMENTS.length,10);
 assert.deepEqual(FACTORY_COMMAND_V5_DEPARTMENTS.map(x=>x.name),[
  'Receiving & GRN','Store 01 · Raw Materials','Composites & Curing','Surface Finishing & Paint','Inspection & QA','Bicycle Assembly',
  'Finished Goods','Packing & Dispatch','Maintenance','Utilities & Energy']);
 assert.equal(new Set(FACTORY_COMMAND_V5_DEPARTMENTS.map(x=>x.id)).size,10);
 assert.ok(FACTORY_COMMAND_V5_DEPARTMENTS.every(x=>x.sourceStatus==='UNVERIFIED'&&x.demo===true));
 assert.equal(resolveCommandDepartment('quality').zoneId,'quality');
 assert.equal(resolveCommandDepartment('maintenance').zoneId,'tool-booth');
 assert.equal(resolveCommandDepartment('unknown'),null);
});
test('sample throughput, OEE, WIP and quality metrics are never represented as actual measurements',()=>{
 assert.equal(FACTORY_COMMAND_V5_KPIS.length,6);
 assert.ok(FACTORY_COMMAND_V5_KPIS.every(x=>x.evidence==='DEMO'));
 assert.ok(FACTORY_COMMAND_V5_KPIS.some(x=>x.id==='throughput'&&x.value==='412'));
 assert.ok(FACTORY_COMMAND_V5_KPIS.some(x=>x.id==='bottleneck'));
 assert.equal(FACTORY_COMMAND_V5_CHARTS.length,5);
});
test('enterprise reads cannot upgrade the concept factory or AI status into LIVE',()=>{
 for(const packet of [null,{status:'OBSERVED',observedAt:'2026-11-23T10:00:00Z',
  observedFamilies:7,expectedFamilies:8,physicalFactoryVerified:true,agentHealthVerified:true}]){
  const x=makeCommandEvidence(packet,{time:'2026-11-23T11:00:00Z'});
  assert.equal(x.mode,'SCENARIO');
  assert.equal(x.factoryLive,false);
  assert.equal(x.aiVerified,false);
  assert.equal(x.writesAuthorized,false);
  assert.equal(x.status,'UNVERIFIED');
 }
});
test('chart paths are bounded, deterministic, free of NaN and do not expose raw HTML',()=>{
 assert.equal(makeTrendPath([],100,45),'');
 const d=makeTrendPath([20,75,40,100],120,50);
 assert.match(d,/^M/);
 assert.doesNotMatch(d,/NaN|Infinity|<|>/);
 assert.equal(makeTrendPath([5],120,50),'M0.00 25.00');
});
test('reference cockpit HTML exposes actual controls, accessible scene and prominent demo provenance',async()=>{
 const [html,css,client,scene,sceneBabylon]=await Promise.all([
  read('./factory-command-v5.html'),read('./factory-command-v5.css'),
  read('./factory-command-v5.mjs'),read('./factory-command-v5-scene.mjs'),
  read('./factory-command-v5-babylon.mjs')
 ]);
 for(const id of ['command-main','command-stage','command-render-host','command-fallback',
  'command-departments','command-kpis','command-bottom-cards','command-ai',
  'command-pause','command-immersive','command-quality','command-evidence',
  'command-render-diagnostic','command-time','command-focus','command-source-refresh','command-retry-render','command-exit-immersive'])
  assert.ok(html.includes('id="'+id+'"'),id);
 assert.match(html,/SCENARIO ONLY/);
 assert.match(html,/NOT LIVE TELEMETRY/);
 assert.match(css,/\.command-scene/);
 assert.match(css,/\.command-department/);
 assert.match(css,/prefers-reduced-motion:\s*reduce/);
 assert.match(client,/import\s*\{[^}]*requireTwinSession[^}]*\}\s*from\s*'\.\/twin-session\.mjs'/);
 assert.match(client,/await requireTwinSession\(\)/);
 assert.match(client,/readFactorySourceHealth\(/);
 assert.match(client,/mountCommandScene\(/);
 assert.match(client,/restartScene\(/);
 // RC: Three.js scene builds the industrial hall; Babylon scene is canonical for /v3.
 assert.match(scene,/buildIndustrialHall\(/);
 assert.match(scene,/assessFactoryFirstFrame\(/);
 assert.match(scene,/ft-screen-fallback/);
 assert.match(sceneBabylon,/new ArcRotateCamera\(/);
 assert.match(sceneBabylon,/instantiateModelsToScene\(/);
 assert.match(sceneBabylon,/buildFactoryLogistics\(/);
 assert.match(sceneBabylon,/scene\.render\(/);
 assert.match(html,/<dialog id="command-equipment-reference"/);
 assert.match(client,/openEquipmentReference\(/);
 assert.match(html,/id="command-equipment-photos"/);
 assert.match(client,/renderEquipmentPhotos\(/);
 assert.doesNotMatch(client,/productionWriteAuthorized:\s*true/);
});
test('original Factory Twin provides one-click access to the new command webpage',async()=>{
 const html=await read('./factory-twin.html');
 assert.match(html,/\/factory-command-v5\.html/);
});

test('facility layout has distinct selectable footprints and ISO 4210 method stations',async()=>{
 const {COMMAND_FACILITIES,COMMAND_ISO_TEST_STATIONS,COMMAND_MATERIAL_FLOW,
  buildCommandFacilities,getCommandFacility}=await import('./factory-command-v5-facilities.mjs');
 assert.equal(new Set(COMMAND_FACILITIES.map(({id})=>id)).size,17);
 assert.deepEqual(COMMAND_MATERIAL_FLOW,[
  'receiving','prepreg-storage','prepreg-laser','preparation','jigs-moulds','curing',
  'frame-dressing','frame-qa','paint-booth','production','quality','finished','dispatch'
 ]);
 for(const id of COMMAND_MATERIAL_FLOW)assert.ok(getCommandFacility(id));
 // Composite wing, transfer spine, then finishing and assembly wing.
 for(const id of ['receiving','store01','office-room','prepreg-storage','prepreg-laser','preparation','jigs-moulds','curing'])
  assert.equal(getCommandFacility(id).wing,'composite',id);
 assert.equal(getCommandFacility('tool-booth').wing,'spine');
 for(const id of ['frame-dressing','frame-qa','paint-booth','production','quality','iso-lab','finished','dispatch'])
  assert.equal(getCommandFacility(id).wing,'finishing',id);
 for(const [a,b] of [['receiving','prepreg-storage'],['receiving','store01'],['prepreg-storage','prepreg-laser'],
  ['prepreg-laser','preparation'],['preparation','jigs-moulds'],['jigs-moulds','curing'],
  ['tool-booth','jigs-moulds'],['tool-booth','production'],['frame-dressing','frame-qa'],['frame-qa','paint-booth'],
  ['production','quality'],['quality','iso-lab'],['quality','finished'],['finished','dispatch']]){
  const first=getCommandFacility(a),second=getCommandFacility(b);
  assert.equal(Math.abs(first.column-second.column)+Math.abs(first.row-second.row),1,a+' beside '+b);
 }
 // Cured frames cross the spine directly to frame dressing.
 assert.equal(getCommandFacility('curing').row,getCommandFacility('frame-dressing').row);
 for(const [index,a] of COMMAND_FACILITIES.entries()){
  for(const b of COMMAND_FACILITIES.slice(index+1)){
   assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.z-b.z)>=(a.d+b.d)/2);
  }
 }
 assert.deepEqual(COMMAND_ISO_TEST_STATIONS.map(([part])=>part),
  Array.from({length:7},(_,index)=>'ISO 4210-'+(index+3)));
 const floors=[];
 buildCommandFacilities({zones:COMMAND_FACILITIES,selectable:floors,
  box:()=>({userData:{}}),cylinder:()=>{},segment:()=>{},wheel:()=>{},material:color=>color});
 assert.deepEqual(floors.filter(floor=>!floor.userData.equipment).map(floor=>floor.userData.zoneId),COMMAND_FACILITIES.map(({id})=>id));
});

test('workbench compares the current layout and parallel curing scenarios',async()=>{
 const {compareFacilityPlacement}=await import('./factory-command-v5-workbench.mjs');
 const {compareCarbonScenarios}=await import('./factory-twin-carbon-sim-v2.mjs');
 const unchanged=compareFacilityPlacement('curing',-4.1,-4.5);
 assert.equal(unchanged.baseline,unchanged.alternative);
 const move=compareFacilityPlacement('curing',-3.9,-4.2);
 assert.ok(move.alternative<move.baseline);
 assert.equal(compareFacilityPlacement('curing',20,-4.5),null);
 const comparison=compareCarbonScenarios({},{autoclaves:2});
 assert.equal(comparison.alternative.curedFramesPerShift,2*comparison.base.curedFramesPerShift);
 assert.equal(compareCarbonScenarios({},{autoclaves:0}).status,'HOLD');
});

test('XR capability is detected per mode and handles a rejected capability request',async()=>{
 const {getCommandXRSupport}=await import('./factory-command-v5-xr.mjs');
 assert.deepEqual(await getCommandXRSupport(null),{'immersive-vr':false,'immersive-ar':false});
 assert.deepEqual(await getCommandXRSupport({async isSessionSupported(mode){
  if(mode==='immersive-ar')throw new Error('Unsupported');
  return true;
 }}),{'immersive-vr':true,'immersive-ar':false});
});

test('reference telemetry repeats the pilot cycle and stays simulation-only across the equipment registry',async()=>{
 const {REFERENCE_FACTORY_PROFILE,readReferenceFactorySample}=await import('./factory-command-v5-simulation.mjs');
 const phases=[0,15,30,50,60].map(time=>readReferenceFactorySample('CURE-01',time,0).phase);
 assert.deepEqual(phases,['Loading','Ramp','Hold','Cooldown','Loading']);
 for(const asset of REFERENCE_FACTORY_PROFILE.equipment){
  const sample=readReferenceFactorySample(asset.id,10,0);
  assert.equal(sample.origin,'SIMULATED');
  assert.equal(sample.productionWriteAuthorized,false);
  assert.ok(Object.keys(sample.readings).length);
 }
 assert.equal(readReferenceFactorySample('missing',0,0),null);
});

test('operations practice gates QA transitions and accepts only known local station links',async()=>{
 const {nextReferenceQA,resolveReferenceStation,calculateReferenceSchedule}=await import('./factory-command-v5-operations.mjs');
 assert.equal(nextReferenceQA('QA hold',''),null);
 assert.equal(nextReferenceQA('QA hold','DEMO-REPORT'),'Rework');
 assert.equal(nextReferenceQA('Rework','DEMO-REPORT'),'Retest');
 assert.equal(nextReferenceQA('Retest','DEMO-REPORT'),'Released in scenario');
 const origin='https://vaos.example';
 assert.equal(resolveReferenceStation('curing',origin),'curing');
 assert.equal(resolveReferenceStation(origin+'/factory-command-v5?station=quality',origin),'quality');
 assert.equal(resolveReferenceStation('https://example.com/factory-command-v5?station=quality',origin),null);
 assert.equal(calculateReferenceSchedule({queued:12,missedSlots:0,operators:10,paintDown:true}).shifts,null);
 assert.equal(calculateReferenceSchedule({queued:12,missedSlots:0,operators:0,paintDown:false}).perShift,0);
});

test('investment scenario caps sales at demand, calculates break-even and simple payback',async()=>{
 const {evaluateFactoryInvestment}=await import('./factory-command-v5-economics.mjs');
 const r=evaluateFactoryInvestment({monthlyCapacity:100,monthlyDemand:80,netPrice:50000,variableCost:30000,fixedCost:400000,capex:2400000});
 assert.equal(r.status,'SCENARIO');assert.equal(r.monthlySales,80);assert.equal(r.monthlyContribution,1600000);
 assert.equal(r.monthlyOperatingSurplus,1200000);assert.equal(r.breakEvenUnits,20);assert.equal(r.simplePaybackMonths,2);
 assert.equal(r.productionWriteAuthorized,false);assert.equal(r.physicalFactoryVerified,false);
});
test('capacity shortage and zero output remain visible without inventing profit or payback',async()=>{
 const {evaluateFactoryInvestment}=await import('./factory-command-v5-economics.mjs');
 const r=evaluateFactoryInvestment({monthlyCapacity:0,monthlyDemand:80,netPrice:50000,variableCost:30000,fixedCost:400000,capex:2400000});
 assert.equal(r.unservedDemand,80);assert.equal(r.monthlyOperatingSurplus,-400000);assert.equal(r.simplePaybackMonths,null);
 assert.equal(r.breakEvenFeasible,false);
});
test('nonpositive margin has no break-even or payback and invalid input fails closed',async()=>{
 const {evaluateFactoryInvestment}=await import('./factory-command-v5-economics.mjs');
 const example={monthlyCapacity:100,monthlyDemand:80,netPrice:50000,variableCost:30000,fixedCost:400000,capex:2400000};
 const r=evaluateFactoryInvestment({...example,netPrice:30000});
 assert.equal(r.breakEvenUnits,null);assert.equal(r.simplePaybackMonths,null);
 for(const bad of [{monthlyDemand:-1},{netPrice:NaN},{capex:Infinity},{monthlyCapacity:1.5},{fixedCost:'100'},{variableCost:0.1}]){
  assert.equal(evaluateFactoryInvestment({...example,...bad}).status,'HOLD');
 }
});
test('investment planner is mounted within the existing workbench with explicit scenario provenance',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-workbench.mjs')]);
 assert.match(html,/id="command-investment-form"/);
 assert.match(html,/Make-to-order scenario only/);
 assert.match(js,/evaluateFactoryInvestment\(/);
 assert.match(js,/projectedGoodPerMonth/);
});

 test('seeded factory risk simulation respects its bounded hypothetical assumptions',async()=>{
 const {simulateInvestmentRisk}=await import('./factory-command-v5-economics.mjs');
 const eq=assert.equal,ok=assert.ok;
 const example={monthlyCapacity:100,monthlyDemand:80,netPrice:50000,variableCost:30000,fixedCost:400000,capex:2400000};
const zero={capacityLoss:0,demandVariation:0,costIncrease:0};
const cases=[
 ['no uncertainty reproduces deterministic economics',()=>{
 const r=simulateInvestmentRisk(example,zero);eq(r.status,'SCENARIO');eq(r.trials,1000);
 eq(r.surplus.p10,1200000);eq(r.surplus.p50,1200000);eq(r.surplus.p90,1200000);eq(r.lossPercent,0);eq(r.shortfallPercent,0);
 }],
 ['stress results are deterministic, bounded and ordered',()=>{
 const stress={capacityLoss:50,demandVariation:30,costIncrease:30};
 const r=simulateInvestmentRisk(example,stress);eq(JSON.stringify(r),JSON.stringify(simulateInvestmentRisk(example,stress)));
 ok(r.surplus.p10<=r.surplus.p50&&r.surplus.p50<=r.surplus.p90);
 ok(r.lossPercent>=0&&r.lossPercent<=100&&r.shortfallPercent>0&&r.shortfallPercent<=100);
 eq(r.sensitivity.find(x=>x.factor==='capacity').surplusDelta,-600000);
 eq(r.productionWriteAuthorized,false);eq(r.physicalFactoryVerified,false);
 }],
 ['zero capacity means no sales and all months show a loss',()=>{
 const r=simulateInvestmentRisk({...example,monthlyCapacity:0},zero);
 eq(r.lossPercent,100);eq(r.shortfallPercent,100);eq(r.surplus.p50,-400000);
 }],
 ['rejects invalid risk parameters and unsupported stressed values',()=>{
 for(const bad of [{capacityLoss:-1},{demandVariation:101},{costIncrease:NaN},{capacityLoss:'10'}])
 eq(simulateInvestmentRisk(example,{...zero,...bad}).status,'HOLD');
 eq(simulateInvestmentRisk({...example,monthlyDemand:1000000},{...zero,demandVariation:1}).status,'HOLD');
 eq(simulateInvestmentRisk(null,zero).status,'HOLD');
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
 test('risk controls and result are mounted in the investment workbench',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-workbench.mjs')]);
 assert.match(html,/id="command-investment-risk"/);
 assert.match(html,/not calibrated real-world probabilities/);
 assert.match(js,/simulateInvestmentRisk\(inputs,inputs\)/);
});

test('bounded resource optimization ranks actual carbon model results without write authority',async()=>{
 const {optimizeFactoryResources}=await import('./factory-command-v5-optimization.mjs');
 const eq=assert.equal;
 
const baseline={autoclaves:1,stations:1,availableOperators:4,cureBatchSize:2,workingDays:22};
const limits={target:88,maxAutoclaves:3,maxStations:4,autoclaveCost:100000,stationCost:10000,budget:120000};
const cases=[
 ['least-cost demand-feasible expansion uses real carbon simulation',()=>{
  const r=optimizeFactoryResources(baseline,limits);eq(r.status,'SCENARIO');eq(r.baseline.monthlyOutput,22);
  eq(r.recommendation.autoclaves,2);eq(r.recommendation.stations,3);eq(r.recommendation.monthlyOutput,88);
  eq(r.recommendation.incrementalCapex,120000);eq(r.recommendation.shortfall,0);eq(r.demandMet,true);
  eq(r.productionWriteAuthorized,false);eq(r.physicalFactoryVerified,false);
 }],
 ['budget-limited recommendation reports unmet demand',()=>{
  const r=optimizeFactoryResources(baseline,{...limits,budget:20000});
  eq(r.recommendation.monthlyOutput,66);eq(r.recommendation.incrementalCapex,10000);
  eq(r.recommendation.shortfall,22);eq(r.demandMet,false);
 }],
 ['baseline meeting demand avoids unnecessary expenditure',()=>{
  const r=optimizeFactoryResources(baseline,{...limits,target:20});
  eq(r.recommendation.incrementalCapex,0);eq(r.recommendation.stations,1);eq(r.recommendation.autoclaves,1);
 }],
 ['fixed operator limit prevents recommendations for unstaffed additional stations',()=>{
  const r=optimizeFactoryResources({...baseline,availableOperators:1},limits);
  eq(r.recommendation.stations,1);eq(r.recommendation.monthlyOutput,22);eq(r.demandMet,false);
 }],
 ['invalid inputs fail closed; zero available operators is valid but cannot supply output',()=>{
  for(const bad of [{budget:-1},{target:1.5},{maxAutoclaves:0},{maxStations:61},{stationCost:NaN}])
   eq(optimizeFactoryResources(baseline,{...limits,...bad}).status,'HOLD');
  eq(optimizeFactoryResources({...baseline,stations:0},limits).status,'HOLD');
  const r=optimizeFactoryResources({...baseline,availableOperators:0},limits);
  eq(r.recommendation.monthlyOutput,0);eq(r.demandMet,false);
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('equipment optimization is accessible through the existing capacity workbench',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-workbench.mjs')]);
 assert.match(html,/id="command-optimization-form"/);
 assert.match(html,/id="command-optimization-result"/);
 assert.match(js,/optimizeFactoryResources\(numbers\(capacityForm\),numbers\(optimizationForm\)\)/);
});

test('scenario passport projects traceability and fails closed without certification',async()=>{
 const {buildScenarioPassport}=await import('./factory-command-v5-passport.mjs');
 const eq=assert.equal,ok=assert.ok;
 
const frame={serial:'DEMO-F002',order:'WO-102',model:'Road',lot:'PP-101',kit:'KIT-202',mould:'M-ROAD-R3',batch:'CURE-DEMO-01',stage:'quality',state:'QA hold'};
const material={location:'Freezer A / Rack 2',days:21,outHours:3,review:false};
const timestamp='2026-11-27T13:00:00.000Z';
const cases=[
 ['passport identifies selected frame and its material genealogy',()=>{
  const p=buildScenarioPassport({frame,material,generatedAt:timestamp});
  eq(p.status,'SCENARIO_DRAFT');eq(p.identity.frameSerial,'DEMO-F002');eq(p.identity.bicycleSerial,null);
  eq(p.material.prepregLot,'PP-101');eq(p.manufacturing.plyKit,'KIT-202');
  eq(p.manufacturing.mouldRevision,'M-ROAD-R3');eq(p.manufacturing.cureBatch,'CURE-DEMO-01');
  eq(p.quality.practiceState,'QA hold');eq(p.quality.verifiedRelease,false);
  eq(p.generatedAt,timestamp);eq(p.productionWriteAuthorized,false);
 }],
 ['practice release is never a real product release or a compliance certificate',()=>{
  const p=buildScenarioPassport({frame,material,record:{qa:'Released in scenario',reference:'PRACTICE-REPORT',history:['Rework','Retest','Released in scenario'],attachment:{name:'report.pdf',data:'PRIVATE-BINARY'}},generatedAt:timestamp});
  eq(p.identity.bicycleSerial,'BIKE-DEMO-F002');eq(p.quality.reference,'PRACTICE-REPORT');
  eq(p.quality.verifiedRelease,false);eq(p.physicalFactoryVerified,false);eq(p.complianceCertified,false);
  eq(p.quality.practiceHistory.length,3);ok(p.gaps.includes('Verified quality release'));
  ok(!JSON.stringify(p).includes('PRIVATE-BINARY'));ok(!JSON.stringify(p).includes('report.pdf'));
 }],
 ['missing batch and expired material are visible without inventing lifecycle data',()=>{
  const p=buildScenarioPassport({frame:{...frame,batch:null},material:{days:-1,outHours:12,review:true},generatedAt:timestamp});
  eq(p.material.reviewHold,true);eq(p.material.expiredInReference,true);
  eq(p.manufacturing.cureBatch,null);ok(p.gaps.includes('Cure batch identity'));
  eq(p.lifecycle.warrantyRecord,null);eq(p.lifecycle.serviceHistory,null);
 }],
 ['rejects non-demo identities and invalid dates; filters malformed local QA data',()=>{
  eq(buildScenarioPassport({frame:{...frame,serial:'LIVE-F002'},generatedAt:timestamp}).status,'HOLD');
  eq(buildScenarioPassport({frame,generatedAt:'not-a-date'}).status,'HOLD');
  const p=buildScenarioPassport({frame,record:{qa:'CERTIFIED',reference:{secret:'value'},history:['Retest','CERTIFIED',null]},generatedAt:timestamp});
  eq(p.quality.practiceState,'QA hold');eq(p.quality.reference,null);eq(p.quality.practiceHistory.length,1);
  eq(p.quality.verifiedRelease,false);eq(p.identity.bicycleSerial,null);
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('passport is exposed inside the frame genealogy practice panel',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-operations.mjs')]);
 assert.match(html,/id="ops-passport-export"/);
 assert.match(html,/Do not publish this as a real product passport/);
 assert.match(js,/buildScenarioPassport\(\{frame,material:MATERIAL\[frame.lot\],record:records\[frame.serial\]\}\)/);
});

test('sustainability planning combines modeled production and explicit energy and waste assumptions',async()=>{
 const {evaluateFactorySustainability}=await import('./factory-command-v5-sustainability.mjs');
 const {simulateCarbonFactory}=await import('./factory-twin-carbon-sim-v2.mjs');
 const eq=assert.equal,near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8);
 
const base={autoclaves:1,stations:4,availableOperators:10,cureBatchSize:6,workingDays:22};
const assumptions={cureKwhPerBatch:36,storageKwh:12,cuttingKwh:8,machiningKwh:10,paintKwh:10,assemblyKwh:5,otherKwh:5,tariff:9,gridFactor:0.8,prepregKg:10,cutWastePercent:20};
const cases=[
 ['uses batch count and explicitly allocated auxiliary loads',()=>{
  const r=evaluateFactorySustainability(base,assumptions);eq(r.status,'SCENARIO');eq(r.shift.curingKwh,72);eq(r.shift.auxiliaryKwh,50);
  eq(r.shift.totalKwh,122);eq(r.shift.electricityCost,1098);eq(r.month.totalKwh,2684);eq(r.month.electricityCost,24156);
  near(r.shift.gridEmissionsKg,97.6);near(r.month.gridEmissionsKg,2147.2);
  eq(r.goodPerShift,simulateCarbonFactory(base).goodBicyclesPerShift);
  near(r.intensity.kwhPerGoodBicycle,122/r.goodPerShift);
  eq(r.productionWriteAuthorized,false);eq(r.physicalFactoryVerified,false);eq(r.lifecycleFootprintCertified,false);
 }],
 ['cutting waste mass balance is independent of QA holds',()=>{
  const r=evaluateFactorySustainability(base,assumptions);eq(r.shift.cuttingWasteKg,2);eq(r.shift.remainingPrepregKg,8);
  eq(r.month.cuttingWasteKg,44);eq(r.month.prepregInputKg,220);
 }],
 ['zero output retains burdens without dividing by zero',()=>{
  const r=evaluateFactorySustainability({...base,availableOperators:0},assumptions);
  eq(r.goodPerShift,0);eq(r.shift.totalKwh,122);eq(r.intensity.kwhPerGoodBicycle,null);eq(r.intensity.cuttingWasteKgPerGoodBicycle,null);
 }],
 ['zero assumptions remain zero, 100 percent cutting waste preserves mass balance',()=>{
  const zero=Object.fromEntries(Object.keys(assumptions).map(k=>[k,0]));
  const r=evaluateFactorySustainability(base,zero);eq(r.shift.totalKwh,0);eq(r.shift.gridEmissionsKg,0);
  const waste=evaluateFactorySustainability(base,{...assumptions,cutWastePercent:100});
  eq(waste.shift.cuttingWasteKg,10);eq(waste.shift.remainingPrepregKg,0);
 }],
 ['invalid quantities or invalid process parameters fail closed',()=>{
  for(const bad of [{storageKwh:-1},{gridFactor:NaN},{tariff:'9'},{cutWastePercent:101},{prepregKg:Infinity}])
   eq(evaluateFactorySustainability(base,{...assumptions,...bad}).status,'HOLD');
  eq(evaluateFactorySustainability({...base,autoclaves:0},assumptions).status,'HOLD');
  eq(evaluateFactorySustainability({...base,workingDays:32},assumptions).status,'HOLD');
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('sustainability is mounted in existing workbench with explicit footprint limits',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-workbench.mjs')]);
 assert.match(html,/id="command-sustainability-form"/);
 assert.match(html,/Not a product LCA or verified emissions inventory/);
 assert.match(js,/evaluateFactorySustainability\(numbers\(capacityForm\),numbers\(sustainabilityForm\)\)/);
});

test('maintenance scenario calculates bounded reliability, review and impact estimates',async()=>{
 const {evaluateMaintenanceScenario}=await import('./factory-command-v5-maintenance.mjs');
 const eq=assert.equal,near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-8);
 
const input={assetId:'CURE-01',operatingHours:180,repairHours:20,failures:4,horizonHours:100,repairCost:1500,unitsPerDowntimeHour:2,condition:80,reviewThreshold:50,degradationPer100Hours:10,hoursSinceService:90,serviceInterval:100};
const cases=[
 ['derives historical scenario reliability and projected downtime burden',()=>{
  const r=evaluateMaintenanceScenario(input);eq(r.status,'SCENARIO');eq(r.mtbfHours,45);eq(r.mttrHours,5);
  near(r.availabilityPercent,90);near(r.expectedDowntimeHours,10);near(r.estimatedLostOutput,20);near(r.estimatedRepairCost,3000);
  eq(r.assetId,'CURE-01');eq(r.physicalFactoryVerified,false);eq(r.maintenanceOrderCreated,false);eq(r.productionWriteAuthorized,false);
 }],
 ['condition trend and scheduled service produce advisory review horizons',()=>{
  const r=evaluateMaintenanceScenario(input);eq(r.hoursToConditionReview,300);eq(r.hoursToScheduledService,10);eq(r.nextReviewOperatingHours,10);
  const due=evaluateMaintenanceScenario({...input,condition:40,hoursSinceService:110});eq(due.hoursToConditionReview,0);eq(due.hoursToScheduledService,0);eq(due.nextReviewOperatingHours,0);
 }],
 ['no failures means insufficient reliability evidence, not predicted perfect uptime',()=>{
  const r=evaluateMaintenanceScenario({...input,failures:0,repairHours:0});eq(r.mtbfHours,null);eq(r.mttrHours,null);
  eq(r.expectedDowntimeHours,null);eq(r.estimatedLostOutput,null);eq(r.estimatedRepairCost,null);eq(r.availabilityPercent,100);
 }],
 ['zero trend and no observation window remain explicit',()=>{
  const r=evaluateMaintenanceScenario({...input,operatingHours:0,repairHours:0,failures:0,degradationPer100Hours:0});
  eq(r.availabilityPercent,null);eq(r.hoursToConditionReview,null);eq(r.nextReviewOperatingHours,10);
 }],
 ['rejects unknown asset and inconsistent or malformed scenarios',()=>{
  for(const bad of [{assetId:'UNREGISTERED'},{operatingHours:-1},{failures:1.5},{repairHours:NaN},{condition:101},{serviceInterval:0},{reviewThreshold:'50'},{failures:0},{operatingHours:0},{horizonHours:Infinity}])
   eq(evaluateMaintenanceScenario({...input,...bad}).status,'HOLD');
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('maintenance scenario is wired to proposed equipment in the operations lab',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-operations.mjs')]);
 assert.match(html,/id="ops-maintenance-scenario-form"/);
 assert.match(html,/No certified remaining safe life/);
 assert.match(js,/for\(const asset of PROPOSED_EQUIPMENT\)/);
 assert.match(js,/evaluateMaintenanceScenario\(inputs\)/);
});

test('factory replay reconstructs bounded event snapshots without physical authority',async()=>{
 const {replayFactoryTimeline,REFERENCE_FACTORY_EVENTS}=await import('./factory-command-v5-replay.mjs');
 const eq=assert.equal;
 
const cases=[
 ['initial and final snapshots reconstruct WIP and completed output without future leakage',()=>{
  const first=replayFactoryTimeline(0),last=replayFactoryTimeline(480);
  eq(first.status,'SCENARIO');eq(first.wip,0);eq(first.dispatched,0);
  eq(last.started,2);eq(last.wip,1);eq(last.dispatched,1);eq(last.qualityHolds,1);
  eq(last.physicalFactoryVerified,false);eq(last.productionWriteAuthorized,false);
  eq(last.frames.find(x=>x.serial==='DEMO-REPLAY-002').workcell,'quality');
 }],
 ['replay tracks downtime intervals and quality hold release only at event time',()=>{
  const a=replayFactoryTimeline(130),b=replayFactoryTimeline(160),c=replayFactoryTimeline(335),d=replayFactoryTimeline(365);
  eq(a.downAssets.length,1);eq(a.downtimeMinutes,10);eq(b.downAssets.length,0);eq(b.downtimeMinutes,30);
  eq(c.qualityHolds,1);eq(d.qualityHolds,1);eq(d.dispatched,0);
  eq(replayFactoryTimeline(390).dispatched,1);
 }],
 ['invalid timelines fail closed even when invalid event is after selected time',()=>{
  const events=[{minute:1,type:'START',serial:'DEMO-REPLAY-001',workcell:'receiving'},
   {minute:100,type:'MOVE',serial:'DEMO-REPLAY-001',workcell:'quality'}];
  eq(replayFactoryTimeline(10,events).status,'HOLD');
  eq(replayFactoryTimeline(481).status,'HOLD');
  eq(replayFactoryTimeline(0,[{minute:1,type:'DOWN',assetId:'UNKNOWN'}]).status,'HOLD');
  eq(replayFactoryTimeline(0,[{minute:1,type:'UP',assetId:'CURE-01'}]).status,'HOLD');
 }],
 ['replay is reversible, repeatable and does not mutate fixtures',()=>{
  const before=JSON.stringify(REFERENCE_FACTORY_EVENTS);
  const a=replayFactoryTimeline(130);
  replayFactoryTimeline(480);
  eq(JSON.stringify(replayFactoryTimeline(130)),JSON.stringify(a));eq(JSON.stringify(REFERENCE_FACTORY_EVENTS),before);
 }],
 ['duplicate starts and release without inspection hold fail closed',()=>{
  const start={minute:1,type:'START',serial:'DEMO-REPLAY-001',workcell:'receiving'};
  eq(replayFactoryTimeline(480,[start,{...start,minute:2}]).status,'HOLD');
  eq(replayFactoryTimeline(480,[start,{minute:2,type:'RELEASE',serial:start.serial}]).status,'HOLD');
 }],
 ['pre-paint frame-qa gate blocks paint-booth until released and supports rework and scrap rejection',()=>{
  const s='DEMO-REPLAY-003';
  const toFrameQA=[
   {minute:1,type:'START',serial:s,workcell:'receiving'},
   {minute:2,type:'MOVE',serial:s,workcell:'prepreg-storage'},
   {minute:3,type:'MOVE',serial:s,workcell:'prepreg-laser'},
   {minute:4,type:'MOVE',serial:s,workcell:'preparation'},
   {minute:5,type:'MOVE',serial:s,workcell:'jigs-moulds'},
   {minute:6,type:'MOVE',serial:s,workcell:'curing'},
   {minute:7,type:'MOVE',serial:s,workcell:'frame-dressing'},
   {minute:8,type:'MOVE',serial:s,workcell:'frame-qa'}
  ];
  // Unreleased frame cannot enter paint-booth.
  eq(replayFactoryTimeline(480,[...toFrameQA,{minute:9,type:'MOVE',serial:s,workcell:'paint-booth'}]).status,'HOLD');
  // Held frame can rework to frame-dressing, return to frame-qa, release, and enter paint-booth.
  const reworked=replayFactoryTimeline(480,[...toFrameQA,
   {minute:9,type:'HOLD',serial:s,ncr:'NCR-VOID-01'},
   {minute:10,type:'REWORK',serial:s},
   {minute:15,type:'MOVE',serial:s,workcell:'frame-qa'},
   {minute:16,type:'RELEASE',serial:s},
   {minute:17,type:'MOVE',serial:s,workcell:'paint-booth'}
  ]);
  eq(reworked.status,'SCENARIO');eq(reworked.reworks,1);eq(reworked.scrapped,0);
  eq(reworked.frames[0].workcell,'paint-booth');eq(reworked.frames[0].ncr,'NCR-VOID-01');
  // Rejected frame is scrapped, removed from WIP, and cannot move further.
  const rejectedEvents=[...toFrameQA,
   {minute:9,type:'HOLD',serial:s,ncr:'NCR-DELAM-02'},
   {minute:10,type:'REJECT',serial:s}
  ];
  const rejected=replayFactoryTimeline(480,rejectedEvents);
  eq(rejected.status,'SCENARIO');eq(rejected.wip,0);eq(rejected.scrapped,1);eq(rejected.qualityHolds,0);
  eq(replayFactoryTimeline(480,[...rejectedEvents,{minute:11,type:'MOVE',serial:s,workcell:'paint-booth'}]).status,'HOLD');
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('prepreg out-time quarantine and frame-qa workcell guidance fail closed',async()=>{
 const {evaluatePrepregLot,resolveReferenceStation}=await import('./factory-command-v5-operations.mjs');
 assert.equal(evaluatePrepregLot({days:10,outHours:4,maxOutHours:24,review:false}).releaseAllowed,true);
 assert.equal(evaluatePrepregLot({days:-1,outHours:4,maxOutHours:24,review:false}).reason,'EXPIRED');
 assert.equal(evaluatePrepregLot({days:10,outHours:25,maxOutHours:24,review:false}).reason,'OUT_TIME_EXCEEDED');
 assert.equal(evaluatePrepregLot({days:10,outHours:4,maxOutHours:24,review:true}).releaseAllowed,false);
 assert.equal(evaluatePrepregLot(null).releaseAllowed,false);
 assert.equal(resolveReferenceStation('frame-qa','https://vaos.example'),'frame-qa');
});
test('factory timeline is mounted in existing operations lab with cleanup and source labels',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-operations.mjs')]);
 assert.match(html,/id="ops-factory-timeline"/);
 assert.match(html,/not an actual MES or PLC history/);
 assert.match(js,/replayFactoryTimeline\(Number\(timeline.value\)\)/);
 assert.match(js,/stopReplay\(\);stopFactoryReplay\(\)/);
});

test('factory JARVIS read-only intent routing and evidence boundary',async()=>{
 const {factoryQueryIntent,answerFactoryQuery}=await import('./factory-command-v5-jarvis.mjs');
 const eq=assert.equal;
 
const cases=[
 ['wake-prefixed and typed queries route to the same allowlisted intent',()=>{
  eq(factoryQueryIntent('Hey JARVIS, production capacity?'),'capacity');
  eq(factoryQueryIntent('Show maintenance forecast.'),'maintenance');
  eq(factoryQueryIntent('Factory replay'),'replay');
  eq(factoryQueryIntent('Show business intelligence'),'business');
 }],
 ['write requests, combined commands and unsupported queries fail closed',()=>{
  for(const q of ['start autoclave','purchase machinery','release quality hold','show capacity and send email','actual production today','delete stock',''])eq(factoryQueryIntent(q),null);
 }],
 ['dispatches only the exact approved reader and keeps scenario authority false',()=>{
  let calls=0;const r=answerFactoryQuery('capacity',{capacity:()=>{calls++;return 'Modeled output 88 bicycles/month.'}});
  eq(r.status,'SCENARIO');eq(r.answer,'Scenario only. Modeled output 88 bicycles/month.');eq(calls,1);
  eq(r.productionWriteAuthorized,false);eq(r.physicalFactoryVerified,false);
 }],
 ['missing inputs never fabricate results and arbitrary callback keys cannot be selected',()=>{
  eq(answerFactoryQuery('maintenance',{}).status,'HOLD');
  eq(answerFactoryQuery('capacity',{capacity:()=>null}).status,'HOLD');
  eq(answerFactoryQuery('constructor',{constructor:()=>{throw Error('not permitted')}}).status,'HOLD');
  eq(answerFactoryQuery('capacity',{capacity:()=>{throw Error('missing input')}}).status,'HOLD');
 }],
 ['business and passport queries refer to the existing evidence surfaces',()=>{
  const b=answerFactoryQuery('business intelligence',{}),p=answerFactoryQuery('product passport',{});
  eq(b.status,'HOLD');eq(b.panel,'command-business-bi');eq(p.status,'HOLD');eq(p.panel,'ops-frame');
  eq(b.physicalFactoryVerified,false);eq(p.productionWriteAuthorized,false);
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('factory JARVIS uses existing local wake and neural voice paths',async()=>{
 const [html,main,ui]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5.mjs'),read('./factory-command-v5-jarvis-ui.mjs')]);
 assert.match(html,/id="command-jarvis-form"/);
 assert.match(main,/setupFactoryJarvis\(document,\{readSalesEvidence:.*businessBI/);
 assert.match(ui,/createWakeListener/);
 assert.match(ui,/processLocally=true/);
 assert.match(ui,/createNeuralSynthesis/);
 assert.doesNotMatch(ui,/speechSynthesis/);
});

test('industrial commissioning review rejects physical authority and validates simulated contracts',async()=>{
 const {buildOtCommissioningReview,reviewOtPracticePacket}=await import('./factory-command-v5-ot.mjs');
 const {makeSyntheticTelemetry}=await import('./factory-twin-commissioning.mjs');
 const eq=assert.equal,ok=assert.ok;
 
const now=Date.parse('2026-11-27T12:00:00Z');
const cases=[
 ['register includes all 19 proposed systems with no physical or command authority',()=>{
  const r=buildOtCommissioningReview('CURE-01',now);
  eq(r.status,'HOLD');eq(r.systems.length,19);eq(r.systems.filter(x=>x.physicallyQualified).length,0);
  eq(r.liveTelemetryVerified,false);eq(r.actuationEnabled,false);eq(r.productionWriteAuthorized,false);
  eq(r.selected.equipmentId,'CURE-01');ok(r.selected.missing.length>0);
  eq(r.virtualCheck.status,'SIMULATED');eq(r.virtualCheck.readings.temperatureC,185);
 }],
 ['robot and gateway retain commissioning hold',()=>{
  const r=buildOtCommissioningReview('ROBOT-01',now);eq(r.status,'HOLD');eq(r.virtualCheck.status,'SIMULATED');eq(r.actuationEnabled,false);
  eq(r.selected.physicallyQualified,false);eq(r.virtualCheck.payload.eStopQualified,false);
  eq(buildOtCommissioningReview('OT-GW-01',now).virtualCheck.status,'NOT_APPLICABLE');
 }],
 ['live claims and unregistered assets cannot cross browser boundary',()=>{
  const p=makeSyntheticTelemetry('CURE-01',now);
  const r=reviewOtPracticePacket({...p,origin:'LIVE',signatureVerified:true,sourceVerified:true},now);
  eq(r.status,'HOLD');eq(r.physicalFactoryVerified,false);eq(r.actuationEnabled,false);
  eq(reviewOtPracticePacket({...p,deviceId:'UNKNOWN'},now).status,'HOLD');
  eq(buildOtCommissioningReview('UNKNOWN',now).status,'HOLD');
 }],
 ['practice packets validate allowlisted sensor values and freshness',()=>{
  const p=makeSyntheticTelemetry('CURE-01',now);eq(reviewOtPracticePacket(p,now).status,'SIMULATED');
  eq(reviewOtPracticePacket({...p,readings:{temperatureC:401}},now).status,'HOLD');
  eq(reviewOtPracticePacket({...p,readings:{temperatureC:'185'}},now).status,'HOLD');
  eq(reviewOtPracticePacket({...p,readings:{bogus:1}},now).status,'HOLD');
  eq(reviewOtPracticePacket({...p,readings:{}},now).status,'HOLD');
  eq(reviewOtPracticePacket(p,now+120001).status,'HOLD');
  eq(reviewOtPracticePacket({...p,sequence:0},now).status,'HOLD');
 }],
 ['future contract is simulation-only and rejects unauthorized robot state',()=>{
  const p={schemaVersion:'VAOS_FUTURE_OBSERVATION_V1',type:'ROBOT_STATUS',assetId:'ROBOT-01',origin:'SIMULATED',observedAt:new Date(now).toISOString(),payload:{state:'OFFLINE_SIMULATION',eStopQualified:false}};
  eq(reviewOtPracticePacket(p,now).status,'SIMULATED');
  eq(reviewOtPracticePacket({...p,payload:{state:'RUNNING',eStopQualified:true}},now).status,'HOLD');
  eq(reviewOtPracticePacket({...p,origin:'LIVE'},now).status,'HOLD');
 }],
 ['review export is not a procurement order or operational authorization',()=>{
  const r=buildOtCommissioningReview('ROBOT-01',now);
  eq(r.purchaseDraft.purchaseIssued,false);eq(r.purchaseDraft.messageSent,false);
  eq(r.purchaseDraft.founderApprovalRequired,true);eq(r.writesExecuted,0);
  eq(buildOtCommissioningReview('CURE-01',NaN).status,'HOLD');
 }]
];
 for(const [name,fn] of cases)assert.doesNotThrow(fn,name);
});
test('industrial commissioning console is mounted as offline review only',async()=>{
 const [html,js]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5-workbench.mjs')]);
 assert.match(html,/id="command-ot-packet-form"/);
 assert.match(html,/No OPC UA\/MQTT, PLC, SCADA or robot network connection/);
 assert.match(js,/buildOtCommissioningReview\(otAsset.value\)/);
 assert.match(js,/reviewOtPracticePacket\(JSON.parse\(raw\)\)/);
});


test('P0D4 factory opens focused overview and reveals deep-linked specialist panels',async()=>{
 const [html,client,css,shell]=await Promise.all([read('./factory-command-v5.html'),read('./factory-command-v5.mjs'),read('./factory-command-v5.css'),read('./vaos-shell.mjs')]);
 assert.match(html,/data-tab="overview" aria-pressed="true"/);
 assert.match(html,/data-tab="all" aria-pressed="false"/);
 assert.match(client,/setWorkspaceTab\('overview'\);/);
 assert.match(client,/target\.closest\(selector\)/);
 assert.match(client,/revealWorkspaceTarget\(location\.hash\)/);
 assert.match(client,/command-bi-jump'\)\?\.addEventListener\('click',\(\)=>setWorkspaceTab\('bi'\),true\)/);
 assert.match(css,/\.command-main :is\(\.command-facilities,#command-bottom-cards,\.command-workbench,#command-business-bi\)\[hidden\]\{display:none!important\}/);
 assert.match(shell,/\['Twin', '\/factory-command-v5\.html', 'factory-command-v5'\]/);
 assert.match(shell,/\['Advanced engineering twin','\/factory-twin\.html','factory-twin'\]/);
 assert.match(html,/Ctrl\+Shift\+K/);
 assert.match(client,/!e\.defaultPrevented.*e\.shiftKey/);
 assert.match(html,/UNCOMMISSIONED · DESIGN CONCEPT/);
});

test('Babylon control layer is bound to DES and virtual PLC samples without physical authority',async()=>{
 const {projectMachineIndicator:p,LAB_METHOD_RIGS}=await import('./factory-command-v5-control-layer.mjs');
 const {INDUSTRIAL_LAYOUT}=await import('./factory-twin-industrial-layout.mjs');
 const sample={"minute":15,"state":"RAMP_TO_CURE","chamberTempC":65,"pressureBar":2,"vacuumBagKpa":-92,"heaterDutyPct":80,"ventValveOpen":false};
 assert.equal(p('MACHINING-1',{timeMin:1,active:['MACHINING-1']},true,null,true).state,'running');
 assert.equal(p('MACHINING-1',{timeMin:1,active:['MACHINING-1']},false,null,true).state,'paused');
 assert.equal(p('MACHINING-1',{states:{'MACHINING-1':'down'}},true,null,true).state,'down');
 assert.equal(p('TEST-01',null,true,null,false).state,'unavailable');
 assert.equal(p('AUTOCLAVE-1',null,true,sample,true).temperatureC,65);
 assert.equal(p('AUTOCLAVE-1',null,true,{...sample,state:'SAFE_HOLD'},true).state,'down');
 assert.equal(p('AUTOCLAVE-1',null,true,{...sample,heaterDutyPct:101},true).state,'unavailable');
 assert.equal(p('AUTOCLAVE-1',null,true,sample,true).physicalControl,false);
 assert.equal(LAB_METHOD_RIGS.length,7);
 assert.ok(LAB_METHOD_RIGS.every(id=>INDUSTRIAL_LAYOUT.some(p=>p.id===id&&p.assetId==='TEST_LAB')));
});
test('Babylon uses the same metric hall builder as Three and exposes working scene controls',async()=>{
 const [render,legacy,html,client,work]=await Promise.all(['./factory-command-v5-babylon.mjs','./factory-command-v5-scene.mjs','./factory-command-v5.html','./factory-command-v5.mjs','./factory-command-v5-workbench.mjs'].map(read));
 assert.match(render,/buildIndustrialHall\(\{/);assert.match(legacy,/buildIndustrialHall\(\{/);
 assert.match(render,/buildFactoryControlLayer\(\{/);assert.match(render,/controlLayer\?\.setFrame\(frame\)/);
 assert.match(render,/controlLayer\?\.setPlaying\(next\)/);assert.match(render,/controlLayer\?\.setPlcSample\(sample\)/);
 assert.match(client,/scene\?\.setPlcSample\(sample\)/);
 assert.match(work,/onPlcSample\(sample\)/);
 assert.match(html,/id="command-machine-id"/);assert.match(html,/id="command-plc-sample"/);
 assert.match(html,/id="command-lab-method"/);
});


test('virtual PLC replay includes the terminal physical-model state and never displays stale DES running activity',async()=>{
 const {runSoftPlcCommissioningCycle}=await import('./factory-twin-soft-plc.mjs');
 const {shouldShowDesActivity}=await import('./factory-command-v5-control-layer.mjs');
 for(const fault of ['NONE','ESTOP_PRESSED','DOOR_LOCK_DROP','THERMOCOUPLE_OPEN']){
  const result=runSoftPlcCommissioningCycle({fault,injectAtMinute:45,holdMinutes:45});
  assert.equal(result.status,'SCENARIO');
  const last=result.samples.at(-1);
  assert.equal(last.state,result.finalState);
  assert.equal(last.chamberTempC,result.finalTempC);
  assert.equal(last.pressureBar,result.finalPressureBar);
  assert.equal(last.heaterDutyPct,0);
  assert.equal(result.samples[0].state,'INTERLOCK_CHECK');
  assert.equal(result.actuationEnabled,false);
 }
 const frame={active:['AUTOCLAVE-1','MACHINING-1'],states:{'AUTOCLAVE-1':'running','MACHINING-1':'running'}};
 assert.equal(shouldShowDesActivity('AUTOCLAVE-1',frame,true,null),true);
 assert.equal(shouldShowDesActivity('AUTOCLAVE-1',frame,true,{state:'SAFE_HOLD'}),false);
 assert.equal(shouldShowDesActivity('MACHINING-1',frame,false,null),false);
 assert.equal(shouldShowDesActivity('MACHINING-1',{...frame,states:{'MACHINING-1':'down'}},true,null),false);
 assert.equal(shouldShowDesActivity('MACHINING-1',frame,true,null),true);
});

test('Babylon overview reproduces the actual legacy Three.js camera in metric units',async()=>{
 const {industrialOverview,industrialBabylonOverview,industrialThreeEye}=await import('./factory-twin-industrial-runtime.mjs');
 const {INDUSTRIAL_HALL}=await import('./factory-twin-industrial-layout.mjs');
 const S=INDUSTRIAL_HALL.displayMetresPerUnit;
 for(const aspect of [16/9,4/3,390/844]){
  const old=industrialOverview(aspect);
  const v=industrialBabylonOverview(aspect);
  const eye=industrialThreeEye(old).map(n=>n*S);
  const projected=[v.target[0]+v.radius*Math.cos(v.alpha)*Math.sin(v.beta),v.target[1]+v.radius*Math.cos(v.beta),v.target[2]+v.radius*Math.sin(v.alpha)*Math.sin(v.beta)];
  for(let i=0;i<3;i++)assert.ok(Math.abs(projected[i]-eye[i])<1e-9,'camera axis '+i);
  assert.equal(v.fov,Math.PI/4);
  assert.deepEqual(v.target,[0,.55*S,.4*S]);
 }
 const [legacy,babylon]=await Promise.all(['./factory-command-v5-scene.mjs','./factory-command-v5-babylon.mjs'].map(read));
 assert.match(legacy,/industrialOverview\(/);
 assert.match(babylon,/industrialBabylonOverview\(/);
});
test('both renderers use the same centered equipment pose including yaw and display scaling',async()=>{
 const {industrialPlacementPose}=await import('./factory-twin-industrial-layout.mjs');
 const {industrialThreePlacement}=await import('./factory-twin-industrial-runtime.mjs');
 const p={x:-12,z:6,headingDeg:90},bounds={min:[1,-.2,-2],max:[5,2,1],size:[4,2.2,3]};
 const a=industrialPlacementPose(p,bounds),b=industrialThreePlacement(p,bounds);
 assert.equal(b.yaw,a.yaw);
 for(const key of ['x','y','z'])assert.ok(Math.abs(b[key]*1.5-a[key])<1e-10);
 const [legacy,babylon]=await Promise.all(['./factory-twin-industrial-runtime.mjs','./factory-command-v5-babylon.mjs'].map(read));
 assert.match(legacy,/root\.rotation\.y=pose\.yaw/);
 assert.match(babylon,/root\.rotation\.y=pose\.yaw/);
});

test('archived V3 discovery and shipped twin recovery preserve authentication',async()=>{
 const [v3,command,legacy,product,css,shell,worker]=await Promise.all(['../../archive/legacy-web/v3/index.html','./factory-command-v5.html','./factory-twin.html','./product-twin.html','./v3.css','./vaos-shell.mjs','./cloudflare-worker.mjs'].map(read));
 for(const html of [v3,command,legacy,product])assert.match(html,/data-twin-access/);
 assert.match(v3,/<nav[^>]*data-twin-access[\s\S]*?href="\/factory-command-v5\.html"/);
 assert.match(v3,/<nav[^>]*data-twin-access[\s\S]*?href="\/factory-command-v5\.html#command-product-panel"/);
 assert.match(command,/id="command-main"[^>]*hidden/);
 assert.match(legacy,/id="ft-main"[^>]*hidden/);
 assert.match(css,/\.v3-boot-splash\s*\{pointer-events:none/);
 assert.match(shell,/engineeringRendererOwnsGpu/);
 assert.match(worker,/\['\/factory-twin', '\/factory-command-v5\.html'\]/);
 assert.match(worker,/'\/product-twin', '\/product-twin\.html'/);
});
test('session diagnostics distinguish missing sign-in from service and network failures',async()=>{
 const {requireTwinSession}=await import('./twin-session.mjs');
 const response=(status,data)=>new Response(JSON.stringify(data),{status});
 assert.equal(await requireTwinSession(async(url,options)=>{
  assert.equal(url,'/api/session');
  assert.deepEqual(options,{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
  return response(200,{authenticated:true});
 }),true);
 await assert.rejects(requireTwinSession(async()=>response(403,{})),/AUTH_REQUIRED/);
 await assert.rejects(requireTwinSession(async()=>response(401,{})),/AUTH_REQUIRED/);
 await assert.rejects(requireTwinSession(async()=>response(503,{})),/SESSION_SERVICE_503/);
 await assert.rejects(requireTwinSession(async()=>response(200,{authenticated:false})),/AUTH_REQUIRED/);
 await assert.rejects(requireTwinSession(async()=>{throw Error('network')}),/SESSION_NETWORK_UNAVAILABLE/);
 await assert.rejects(requireTwinSession(async()=>new Response('<html>',{status:200})),/SESSION_INVALID_RESPONSE/);
});
