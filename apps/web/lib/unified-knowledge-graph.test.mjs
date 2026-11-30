import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeKnowledgeSources,selectKnowledgeView,layoutKnowledgeView,
 googleSearchGraph,githubEvidenceGraph,githubRepositoryInventoryGraph,chatHistoryGraph} from './unified-knowledge-graph.mjs';

const observed=(source,nodes,edges=[])=>({
 source,status:'OBSERVED',readOnly:true,actionAuthorized:false,
 sourceRevision:'a'.repeat(40),observedAt:'2026-11-06T09:00:00Z',
 integrityVerified:true,nodes,edges,
});
const n=(id,label,sourceRef=id)=>({id,label,sourceRef,kind:'record'});

test('combines approved graphs without conflating duplicate local identifiers',()=>{
 const g=mergeKnowledgeSources([
  observed('graphify',[n('one','Source A','repo:path')]),
  observed('graphiti',[n('one','Source B','repo:path')]),
 ]);
 assert.equal(g.nodes.length,2);
 assert.deepEqual(g.nodes.map(x=>x.id),['graphify::one','graphiti::one']);
 assert.equal(g.edges.length,0,'matching labels/references are not automatic causal relationships');
 assert.equal(g.nodes[0].integrityVerified,true);
 assert.equal(g.nodes[0].sourceRevision,'a'.repeat(40));
});
test('requires observed read-only data and rejects unknown or untrusted sources',()=>{
 assert.throws(()=>mergeKnowledgeSources([observed('untrusted',[n('x','No')])]),/SOURCE_DENIED/);
 assert.throws(()=>mergeKnowledgeSources([{...observed('graphify',[n('x','No')]),actionAuthorized:true}]),/NOT_GOVERNED/);
 assert.throws(()=>mergeKnowledgeSources([{...observed('graphify',[n('x','No')]),status:'CONFIGURED_UNVERIFIED'}]),/NOT_GOVERNED/);
});
test('preserves exact edge direction, relation and time validity',()=>{
 const g=mergeKnowledgeSources([observed('graphiti',[n('a','A'),n('b','B'),n('c','C')],[
  {from:'a',to:'b',relation:'INFORMS',validFrom:'2026-01-01T00:00:00Z',validTo:'2026-04-01T00:00:00Z'},
  {from:'b',to:'c',relation:'REQUIRES',validFrom:'2026-05-01T00:00:00Z'}
 ])]);
 assert.equal(selectKnowledgeView(g,{focus:'graphiti::b',direction:'ancestors',depth:1}).nodes.length,2);
 assert.equal(selectKnowledgeView(g,{focus:'graphiti::b',direction:'descendants',depth:1}).nodes.length,2);
 assert.deepEqual(selectKnowledgeView(g,{focus:'graphiti::b',direction:'ancestors',depth:1,asOf:'2026-06-01'}).nodes.map(x=>x.nativeId),['b']);
 assert.deepEqual(selectKnowledgeView(g,{focus:'graphiti::b',direction:'descendants',depth:1,asOf:'2026-06-01'}).nodes.map(x=>x.nativeId),['b','c']);
});
test('depth and source selections limit the visible, authorized neighborhood',()=>{
 const g=mergeKnowledgeSources([observed('graphify',[n('a','A'),n('b','B'),n('c','C')],[
  {from:'a',to:'b',relation:'CALLS'},{from:'b',to:'c',relation:'CALLS'}
 ]),observed('obsidian',[n('q','note')])]);
 assert.deepEqual(selectKnowledgeView(g,{focus:'graphify::a',depth:1}).nodes.map(x=>x.nativeId),['a','b']);
 assert.deepEqual(selectKnowledgeView(g,{focus:'graphify::a',depth:2}).nodes.map(x=>x.nativeId),['a','b','c']);
 assert.deepEqual(selectKnowledgeView(g,{sources:['obsidian']}).nodes.map(x=>x.source),['obsidian']);
 assert.equal(selectKnowledgeView(g,{search:'No matches'}).nodes.length,0);
});
test('view is deterministically bounded and does not invent empty data',()=>{
 const g=mergeKnowledgeSources([observed('graphify',Array.from({length:190},(_,i)=>n('id'+i,'Node '+i)))]);
 const view=selectKnowledgeView(g,{limit:40});
 assert.equal(view.nodes.length,40);
 assert.equal(view.totalMatchedNodes,190);
 assert.equal(view.truncated,true);
 for(const mode of ['constellation','lanes','lineage','timeline']){
  const positions=layoutKnowledgeView(view,{mode});
  assert.deepEqual(positions,layoutKnowledgeView(view,{mode}));
  assert.equal(positions.length,40);
  assert.ok(positions.every(x=>Number.isFinite(x.x)&&Number.isFinite(x.y)));
 }
 assert.deepEqual(layoutKnowledgeView({nodes:[],edges:[]}),[]);
});
test('private Google search builds ephemeral metadata only without snippets or sender identities',()=>{
 const doc=googleSearchGraph('gmail',[{id:'m1',subject:'Design decision',from:'person@example.com',snippet:'confidential',date:'2026-11-06'}]);
 assert.equal(doc.nodes.length,1);
 assert.equal(doc.nodes[0].label,'Design decision');
 assert.doesNotMatch(JSON.stringify(doc),/confidential|person@example.com/);
 assert.equal(doc.source,'gmail');
 assert.equal(doc.integrityVerified,false);
 assert.equal(mergeKnowledgeSources([doc]).nodes.length,1);
 assert.equal(googleSearchGraph('drive',[{name:'no stable ID'}]).nodes.length,0);
 assert.throws(()=>googleSearchGraph('other',[]),/SOURCE_DENIED/);
});
test('federated repository evidence creates only observed repo-to-file edges',()=>{
 const doc=githubEvidenceGraph([{repository:'vyndivybes/vaos',path:'docs/example.md',sha:'b'.repeat(40)}]);
 assert.equal(doc.nodes.length,2);
 assert.equal(doc.edges.length,1);
 assert.equal(doc.edges[0].relation,'CONTAINS');
 assert.equal(mergeKnowledgeSources([doc]).nodes.length,2);
 assert.equal(githubEvidenceGraph([{repository:'bad',path:'x',sha:'wrong'}]).nodes.length,0);
});
test('ChatGPT export is local metadata only with conversation and reply provenance',()=>{
 const input=[{id:'chat-1',title:'Factory project',create_time:1790000000,mapping:{
  'msg-1':{id:'msg-1',parent:null,message:{author:{role:'user'},content:{parts:['private words']}}},
  'msg-2':{id:'msg-2',parent:'msg-1',message:{author:{role:'assistant'},content:{parts:['secret conclusion']}}},
 }}];
 const doc=chatHistoryGraph(input);
 assert.equal(doc.nodes.length,3);
 assert.equal(doc.edges.length,3);
 assert.equal(doc.source,'chatgpt');
 assert.doesNotMatch(JSON.stringify(doc),/private words|secret conclusion/);
 assert.equal(mergeKnowledgeSources([doc]).edges.length,3);
 assert.throws(()=>chatHistoryGraph({notConversations:true}),/EXPORT_INVALID/);
});
test('invalid date and dangling links cannot fabricate lineage',()=>{
 const g=mergeKnowledgeSources([observed('obsidian',[n('a','A')],[{from:'a',to:'missing',relation:'LINKS'}])]);
 assert.equal(g.edges.length,0);
 assert.throws(()=>selectKnowledgeView(g,{asOf:'2026-99-99'}),/DATE_INVALID/);
});

test('GitHub inventory includes only authenticated repository-owner relationships',()=>{
 const g=githubRepositoryInventoryGraph([{fullName:'vyndivybes/vaos',isPrivate:true},
  {fullName:'vyndivybes/vyndios',isPrivate:true}]);
 assert.equal(g.nodes.length,3);
 assert.equal(g.edges.length,2);
 assert.equal(mergeKnowledgeSources([g]).edges.length,2);
});

test('bounded graph retains selected focus and its nearest neighbors before farther nodes',()=>{
 const g=mergeKnowledgeSources([observed('graphify',[n('far','Far'),n('near','Near'),n('focus','Focus')],[
  {from:'near',to:'far',relation:'CALLS'},{from:'focus',to:'near',relation:'CALLS'}
 ])]);
 const view=selectKnowledgeView(g,{focus:'graphify::focus',depth:2,limit:2});
 assert.equal(view.focus,'graphify::focus');
 assert.deepEqual(view.nodes.map(x=>x.nativeId),['focus','near']);
 assert.equal(view.totalMatchedNodes,3);
 assert.equal(view.truncated,true);
 assert.equal(view.edges.length,1);
});
test('lineage layout uses shortest hop distance independent of asserted edge ordering',()=>{
 const nodes=['a','b','c','d'].map(id=>({id,source:'graphify'}));
 const edges=[{from:'a',to:'b'},{from:'b',to:'c'},{from:'c',to:'d'},{from:'a',to:'d'}];
 const positions=es=>new Map(layoutKnowledgeView({nodes,edges:es,focus:'a'},{mode:'lineage'}).map(p=>[p.id,p.x]));
 const forward=positions(edges),reverse=positions([...edges].reverse());
 assert.deepEqual(forward,reverse);
 assert.equal(forward.get('b'),forward.get('d'));
 assert.ok(forward.get('c')>forward.get('b'));
});

test('spatial universe projects only visible source nodes and asserted relationships',async()=>{
 const {spatialKnowledgeGeometry}=await import('../unified-knowledge-three.mjs');
 const view={nodes:[{id:'a',source:'graphify'},{id:'b',source:'graphiti'},{id:'c',source:'graphify'}],edges:[{from:'a',to:'b',source:'graphify'},{from:'b',to:'outside',source:'graphiti'}],focus:'a'};
 const geometry=spatialKnowledgeGeometry(view);
 assert.equal(geometry.nodes.length,3);
 assert.equal(geometry.edges.length,1);
 assert.deepEqual(geometry.nodes.find(n=>n.id==='a').position,[0,0,0]);
 assert.ok(geometry.nodes.every(n=>n.position.every(Number.isFinite)));
 assert.deepEqual(geometry.edges.map(e=>[e.from,e.to]),[['a','b']]);
 assert.deepEqual(spatialKnowledgeGeometry(view),geometry);
 assert.deepEqual(spatialKnowledgeGeometry({nodes:[],edges:[]}),{nodes:[],edges:[]});
});


test('P0C3 as-of view excludes expired, future and unknown Graphiti facts and rejects malformed intervals',()=>{
 const day='2026-11-06', boundary=day+'T23:59:59.999Z';
 const edge=(relation,validFrom,validTo)=>({from:'a',to:'b',relation,validFrom,validTo});
 const graph=mergeKnowledgeSources([observed('graphiti',[n('a','A'),n('b','B')],[
  edge('OLD','2026-10-01T00:00:00Z',boundary),
  edge('ACTIVE','2026-10-01T00:00:00Z',null),
  edge('FUTURE','2026-12-01T00:00:00Z',null),
  edge('UNKNOWN',null,null),
  edge('MALFORMED','not-a-date',null),
  edge('EMPTY',boundary,boundary),
 ])]);
 assert.deepEqual(graph.edges.map(e=>e.relation),['OLD','ACTIVE','FUTURE','UNKNOWN']);
 assert.deepEqual(selectKnowledgeView(graph,{asOf:day}).edges.map(e=>e.relation),['ACTIVE']);
 const unfiltered=selectKnowledgeView(graph);
 assert.deepEqual(unfiltered.edges.map(e=>e.temporalState),['VALID_AT_REFERENCE','VALID_AT_REFERENCE','FUTURE','UNKNOWN']);
 assert.equal(graph.actionAuthorized,false);
});


test('P0C5 merged note sources retain review provenance without elevating content authority',()=>{
 const wiki=observed('llm-wiki',[
  {...n('a','A','repo:a'),reviewState:'SOURCE_DECLARED_REVIEWED',contentVerified:true},
  {...n('b','B','repo:b'),reviewState:'forged',contentVerified:true},
  {...n('c','C','repo:c'),reviewState:'SOURCE_DECLARED_UNREVIEWED'},
 ]);
 const vault=observed('obsidian',[{...n('a','Vault A','vault:a')}]);
 const graph=mergeKnowledgeSources([wiki,vault]);
 assert.deepEqual(graph.nodes.map(n=>n.reviewState),['SOURCE_DECLARED_REVIEWED','UNSPECIFIED','SOURCE_DECLARED_UNREVIEWED','UNSPECIFIED']);
 assert.ok(graph.nodes.every(n=>n.contentVerified===false&&n.authorityClass==='advisory'));
 assert.equal(graph.actionAuthorized,false);
 assert.equal(graph.nodes[0].sourceRef,'repo:a');
 assert.equal(graph.nodes[3].sourceRef,'vault:a');
});
