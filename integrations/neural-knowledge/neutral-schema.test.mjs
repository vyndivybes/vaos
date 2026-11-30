import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeNeutralGraph,NEUTRAL_GRAPH_SOURCES} from './neutral-schema.mjs';

const pin='a'.repeat(40), time='2026-11-03T07:00:00Z';
const base=(sourceType,payload)=>({schemaVersion:'VAOS_NEUTRAL_GRAPH_SOURCE_V1',sourceType,sourceRevision:pin,observedAt:time,payload});
const vedm=base('vyndi-vedm',{
 schemaVersion:'VYNDI_VEDM_AUTHORITY_READ_V1',sourceRepository:'vayu-shastr/veloxis-engineering-design-manual',
 sourceCommit:pin,asOfDate:'2026-11-03',readOnly:true,actionAuthorized:false,
 releaseReady:false,currentRuntimeAuthorityVerified:false,
 nodes:[{id:'VEDM-301-R539-EK75',title:'Candidate frame geometry',kind:'document_revision',sourceRef:'VEDM-301',releaseEffect:'none'},{id:'G10',title:'Gate',kind:'release_gate',sourceRef:'G10',releaseEffect:'none'}],
 edges:[{from:'VEDM-301-R539-EK75',to:'G10',relation:'BLOCKED_BY'}]
});
test('normalize signed VYNDI source without inventing current release authority',()=>{
 const graph=normalizeNeutralGraph(vedm,{integrityVerified:true});
 assert.equal(graph.schemaVersion,'VAOS_NEUTRAL_GRAPH_V1');
 assert.equal(graph.source,'vyndi-vedm');
 assert.equal(graph.nodes.length,2);
 assert.equal(graph.edges[0].relation,'BLOCKED_BY');
 assert.equal(graph.nodes[0].authorityClass,'reviewed-reference');
 assert.equal(graph.independentVerification,false);
 assert.equal(graph.currentBusinessTruthCertified,false);
 assert.equal(graph.actionAuthorized,false);
 assert.equal(graph.integrityVerified,true);
 assert.equal(graph.sourceRevision,pin);
});
test('VEDM open gates retain their hold status, revision and effective evidence context',()=>{
 const input=structuredClone(vedm);
 Object.assign(input.payload,{blockingGateIds:['G10'],issueCodes:['OPEN_GATE'],graphValid:true});
 Object.assign(input.payload.nodes[1],{releaseEffect:'release_authority',gateStatus:'open',lifecycle:'candidate',evidenceState:'missing',revision:'R1',effectiveFrom:'2026-09-28',effectiveTo:null});
 const graph=normalizeNeutralGraph(input);
 assert.equal(graph.asOfDate,'2026-11-03');
 assert.deepEqual(graph.blockingGateIds,['G10']);
 assert.deepEqual(graph.issueCodes,['OPEN_GATE']);
 assert.equal(graph.sourceReleaseReady,false);
 assert.equal(graph.nodes[1].gateStatus,'open');
 assert.equal(graph.nodes[1].lifecycle,'candidate');
 assert.equal(graph.nodes[1].evidenceState,'missing');
 assert.equal(graph.nodes[1].revision,'R1');
 assert.equal(graph.nodes[1].effectiveFrom,'2026-09-28');
 assert.equal(graph.nodes[1].effectiveTo,null);
 assert.equal(graph.releaseAuthorized,false);
});
test('Graphify and Brain Atlas preserve only curated node/edge metadata, not text bodies or contacts',()=>{
 for(const sourceType of ['graphify','brain-atlas']){
  const a=base(sourceType,{nodes:[{id:'a',title:'Engineering design',type:'project',body:'SECRET ORIGINAL BODY'},{id:'b',title:'QA revision',type:'document'},{id:'c',type:'contact',title:'Private person'}],edges:[{source:'a',target:'b',type:'LINKS_TO'},{source:'b',target:'c',type:'RELATES'}]});
  const result=normalizeNeutralGraph(a);
  assert.equal(result.nodes.length,2);
  assert.equal(result.edges.length,1);
  assert.equal(JSON.stringify(result).includes('SECRET ORIGINAL BODY'),false);
  assert.equal(JSON.stringify(result).includes('Private person'),false);
  assert.equal(result.nodes.every(n=>n.authorityClass==='advisory'),true);
 }
});
test('Graphiti temporal facts preserve validity/invalidation and do not confer causality',()=>{
 const a=base('graphiti',{entities:[{id:'a',name:'Frame Rev 5.4'},{id:'b',name:'Candidate'}],facts:[{source:'a',target:'b',relation:'RELATED_TO',valid_at:'2026-10-01T00:00:00Z',invalid_at:'2026-11-01T00:00:00Z'}]});
 const out=normalizeNeutralGraph(a);
 assert.equal(out.edges[0].validFrom,'2026-10-01T00:00:00.000Z');
 assert.equal(out.edges[0].validTo,'2026-11-01T00:00:00.000Z');
 assert.equal(out.causalRelationshipsVerified,false);
 assert.equal(out.nodes[0].authorityClass,'model-derived');
});
test('LLM Wiki retains reviewed citations only as advisory, not approval',()=>{
 const a=base('llm-wiki',{pages:[{id:'note-1',title:'BOM source',sourceRef:'reviewed:abc',reviewed:true},{id:'note-2',title:'Research',sourceRef:'web:xyz',reviewed:false}],links:[{from:'note-1',to:'note-2',relation:'REFERENCES'}]});
 const out=normalizeNeutralGraph(a);
 assert.equal(out.nodes.length,2);
 assert.equal(out.edges.length,1);
 assert.equal(out.nodes[0].authorityClass,'advisory');
 assert.equal(out.currentBusinessTruthCertified,false);
});
test('reject unknown graph provenance, dangling edges, forged release permission and pathological size',()=>{
 assert.deepEqual(NEUTRAL_GRAPH_SOURCES,['vyndi-vedm','graphify','graphiti','llm-wiki','brain-atlas','obsidian','dify']);
 assert.throws(()=>normalizeNeutralGraph({...vedm,sourceType:'unauthorized'}),/NEUTRAL_GRAPH_SOURCE_DENIED/);
 assert.throws(()=>normalizeNeutralGraph({...vedm,payload:{...vedm.payload,actionAuthorized:true}}),/NEUTRAL_GRAPH_AUTHORITY_DENIED/);
 assert.throws(()=>normalizeNeutralGraph({...vedm,payload:{...vedm.payload,edges:[{from:'missing',to:'G10',relation:'SAYS'}]}}),/NEUTRAL_GRAPH_EDGE_INVALID/);
 assert.throws(()=>normalizeNeutralGraph({...vedm,sourceRevision:'spoofed'}),/NEUTRAL_GRAPH_PROVENANCE_INVALID/);
 assert.throws(()=>normalizeNeutralGraph(base('graphiti',{entities:Array.from({length:301},(_,i)=>({id:'n'+i,name:'a'})),facts:[]})),/NEUTRAL_GRAPH_SIZE_DENIED/);
});

test('Obsidian backlinks display metadata-only notes without importing private note bodies',()=>{
 const input=base('obsidian',{pages:[{id:'note-01',title:'Frame engineering',sourceRef:'vault:reviewed/engineering',body:'PRIVATE_BODY'},{id:'note-02',title:'Project plan',sourceRef:'vault:reviewed/project'}],links:[{from:'note-01',to:'note-02',relation:'BACKLINK'}]});
 const view=normalizeNeutralGraph(input,{integrityVerified:true});
 assert.equal(view.nodes.length,2);
 assert.equal(view.edges[0].relation,'BACKLINK');
 assert.equal(view.nodes[0].sourceRef,'vault:reviewed/engineering');
 assert.equal(view.integrityVerified,true);
 assert.equal(JSON.stringify(view).includes('PRIVATE_BODY'),false);
});
test('Dify workflow graph displays metadata-only workflow nodes without credential disclosure',()=>{
 const input=base('dify',{nodes:[{id:'flow-1',title:'Case study workflow',type:'workflow',apiKey:'DO_NOT_EXPOSE'},{id:'step-1',title:'Analysis',type:'step'}],edges:[{source:'flow-1',target:'step-1',type:'CONTAINS'}]});
 const view=normalizeNeutralGraph(input);
 assert.equal(view.nodes.length,2);
 assert.equal(view.edges[0].relation,'CONTAINS');
 assert.equal(view.nodes[0].authorityClass,'advisory');
 assert.equal(JSON.stringify(view).includes('DO_NOT_EXPOSE'),false);
 assert.equal(view.actionAuthorized,false);
});


test('P0C3 Graphiti labels snapshot-relative validity without certifying present truth',()=>{
 const facts=[
  {source:'a',target:'b',relation:'OLD',valid_at:'2026-10-01T00:00:00Z',invalid_at:time},
  {source:'a',target:'b',relation:'ACTIVE_AT_SNAPSHOT',valid_at:time,invalid_at:null},
  {source:'a',target:'b',relation:'FUTURE',valid_at:'2026-12-01T00:00:00Z'},
  {source:'a',target:'b',relation:'UNKNOWN',valid_at:null,invalid_at:null},
 ];
 const make=facts=>base('graphiti',{entities:[{id:'a',name:'A'},{id:'b',name:'B'}],facts});
 const graph=normalizeNeutralGraph(make(facts),{integrityVerified:true});
 assert.deepEqual(graph.edges.map(e=>e.temporalState),['SUPERSEDED','VALID_AT_REFERENCE','FUTURE','UNKNOWN']);
 assert.equal(graph.currentBusinessTruthCertified,false);
 assert.equal(graph.sourceDataFreshnessCertified,false);
 assert.equal(graph.actionAuthorized,false);
 for(const dates of [
  {valid_at:'2026-02-30T00:00:00Z'},
  {valid_at:'2026-10-01T00:00:00'},
  {valid_at:time,invalid_at:time},
  {valid_at:'2026-11-04T00:00:00Z',invalid_at:time},
 ]){
  assert.throws(()=>normalizeNeutralGraph(make([{source:'a',target:'b',relation:'INVALID',...dates}])),/NEUTRAL_GRAPH_EDGE_INVALID/);
 }
});


test('P0C5 wiki and vault page review claims remain explicit advisory provenance',()=>{
 for(const source of ['llm-wiki','obsidian']){
  const input=base(source,{pages:[
   {id:'a',title:'Reviewed reference',sourceRef:'repo:note-a',reviewed:true,body:'PRIVATE_BODY'},
   {id:'b',title:'Draft reference',sourceRef:'repo:note-b',reviewed:false,actionAuthorized:true},
   {id:'c',title:'Unspecified reference',sourceRef:'repo:note-c'},
  ],links:[{from:'a',to:'b',relation:'REFERENCES'}]});
  const graph=normalizeNeutralGraph(input,{integrityVerified:true});
  assert.deepEqual(graph.nodes.map(n=>n.reviewState),['SOURCE_DECLARED_REVIEWED','SOURCE_DECLARED_UNREVIEWED','UNSPECIFIED']);
  assert.ok(graph.nodes.every(n=>n.authorityClass==='advisory'&&n.contentVerified===false));
  assert.equal(graph.actionAuthorized,false);
  assert.equal(graph.currentBusinessTruthCertified,false);
  assert.doesNotMatch(JSON.stringify(graph),/PRIVATE_BODY/);
  const bad=structuredClone(input);bad.payload.pages[0].reviewed='true';
  assert.throws(()=>normalizeNeutralGraph(bad),/NEUTRAL_GRAPH_PROVENANCE_INVALID/);
  const duplicate=structuredClone(input);duplicate.payload.pages.push({id:'a',kind:'contact',title:'Hidden record',sourceRef:'private:a'});
  assert.throws(()=>normalizeNeutralGraph(duplicate),/NEUTRAL_GRAPH_NODE_INVALID/);
  const wrongKind=structuredClone(input);wrongKind.payload.pages[0].kind={value:'contact'};
  assert.throws(()=>normalizeNeutralGraph(wrongKind),/NEUTRAL_GRAPH_NODE_INVALID/);
 }
});
