import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {
 GRAPHIFY_VAOS_SNAPSHOT,GRAPHIFY_VAOS_NODES,GRAPHIFY_VAOS_EDGES,
 projectGraphifyArchitecture,graphifyNodeHref,analyzeGraphifyImpact
} from './graphify-architecture-model.mjs';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');

test('Graphify VAOS snapshot is pinned to the actual indexed code graph, not live business data',()=>{
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.commitSha,'bf0cbdd4d2ad8f0d6de3b375e1aeba5e588ba5a1');
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.repository,'vyndivybes/vaos');
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.indexedNodeCount,19989);
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.indexedEdgeCount,46752);
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.communityCount,982);
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.businessTruthCertified,false);
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.liveRuntimeConnectionsVerified,false);
 assert.equal(GRAPHIFY_VAOS_SNAPSHOT.actionAuthorized,false);
});

test('All rendered Graphify nodes and directed import edges belong to the curated indexed subset',()=>{
 assert.ok(GRAPHIFY_VAOS_NODES.length>=15);
 assert.ok(GRAPHIFY_VAOS_EDGES.length>=12);
 const ids=new Set(GRAPHIFY_VAOS_NODES.map(n=>n.id));
 assert.equal(ids.size,GRAPHIFY_VAOS_NODES.length);
 for(const node of GRAPHIFY_VAOS_NODES){
  assert.match(node.path,/^(apps\/web|platform\/)[a-zA-Z0-9/_-]+\.mjs$/);
  assert.ok(['knowledge','analytics','business','runtime'].includes(node.group));
  assert.ok(graphifyNodeHref(node).includes('/blob/bf0cbdd4d2ad8f0d6de3b375e1aeba5e588ba5a1/'));
 }
 for(const edge of GRAPHIFY_VAOS_EDGES){
  assert.ok(ids.has(edge.from)&&ids.has(edge.to),'edge endpoints must be indexed code files');
  assert.equal(edge.relation,'imports_from');
  assert.equal(edge.confidence,1);
 }
 assert.ok(GRAPHIFY_VAOS_EDGES.some(e=>e.from==='neural-ui'&&e.to==='neural-model'));
 assert.ok(GRAPHIFY_VAOS_EDGES.some(e=>e.from==='bi-api'&&e.to==='vyndi-bridge'));
 assert.ok(GRAPHIFY_VAOS_EDGES.some(e=>e.from==='visual'&&e.to==='visual-renderers'));
});

test('Focus and query are bounded and never imply operational authority',()=>{
 const full=projectGraphifyArchitecture();
 assert.equal(full.nodes.length,GRAPHIFY_VAOS_NODES.length);
 assert.equal(full.edges.length,GRAPHIFY_VAOS_EDGES.length);
 assert.equal(full.readOnly,true);
 assert.equal(full.actionAuthorized,false);
 assert.equal(full.businessDataStatus,'SEPARATE_SIGNED_READ');
 const filtered=projectGraphifyArchitecture({group:'business'});
 assert.ok(filtered.nodes.length>0);
 assert.ok(filtered.nodes.every(n=>n.group==='business'));
 assert.ok(filtered.edges.every(e=>filtered.nodes.some(n=>n.id===e.from)&&filtered.nodes.some(n=>n.id===e.to)));
 const focused=projectGraphifyArchitecture({focus:'bi-api'});
 assert.ok(focused.nodes.some(n=>n.id==='bi-api'));
 assert.ok(focused.nodes.some(n=>n.id==='vyndi-bridge'));
 assert.ok(focused.edges.every(e=>e.from==='bi-api'||e.to==='bi-api'));
 assert.equal(projectGraphifyArchitecture({query:'unmatchable repository route'}).nodes.length,0);
 assert.equal(projectGraphifyArchitecture({focus:'unknown'}).nodes.length,full.nodes.length);
});

test('Graphify architecture view survives spatial retirement in live knowledge and analytics dashboards',async()=>{
 const [spatial,neural,analytics,spatialJs,neuralJs,analyticsJs,ui,css,three,worker]=await Promise.all([
  read('../../archive/legacy-web/spatial-command.html'),read('./neural-knowledge.html'),read('./visual-intelligence.html'),
  read('./spatial-command.mjs'),read('./neural-knowledge-ui.mjs'),read('./visual-intelligence.mjs'),
  read('./graphify-architecture-ui.mjs'),read('./graphify-architecture.css'),
  read('./graphify-architecture-three.mjs'),read('./cloudflare-worker.mjs')
 ]);
 assert.match(worker,/\['\/spatial-command\.html', '\/v8#factory\/6'\]/);
 for(const html of [spatial,neural,analytics]){
  assert.match(html,/id="graphify-code-lens/);
  assert.match(html,/graphify-architecture\.css/);
  assert.match(html,/not business(?:-data)? lineage|not live business|not operational/i);
 }
 for(const js of [spatialJs,neuralJs,analyticsJs])assert.match(js,/mountGraphifyArchitecture/);
 assert.match(ui,/businessLink\.href='\/visual-intelligence\.html'/);
 assert.match(ui,/createElementNS/);
 assert.match(ui,/textContent/);
 assert.doesNotMatch(ui,/innerHTML\s*=/);
 assert.match(ui,/await import\('\.\/graphify-architecture-three\.mjs'\)/);
 assert.match(three,/await import\('\.\/vendor\/three\.module\.min\.js'\)/);
 assert.match(three,/prefers-reduced-motion: reduce/);
 assert.match(three,/\.dispose\(\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.match(css,/max-width:720px/);
 for(const s of [ui,three])assert.doesNotMatch(s,/fetch\(|\/api\/|method:\s*['"]POST|XMLHttpRequest/);
});

test('business analytics exposes the same pinned Graphify code lens without rewriting signed enterprise data',async()=>{
 const [html,controller]=await Promise.all([
  read('./visual-intelligence.html'),read('./visual-intelligence.mjs')
 ]);
 assert.match(html,/id="graphify-code-lens-analytics"/);
 assert.match(html,/graphify-architecture\.css/);
 assert.match(html,/not live business lineage|not business lineage/i);
 assert.match(controller,/mountGraphifyArchitecture/);
 assert.match(controller,/businessStatus:'NOT_CHECKED'/);
 assert.match(controller,/\/api\/enterprise-bi\?/);
});


test('P0C4 reverse dependencies expose direct and transitive change impact in the pinned subset',()=>{
 const result=analyzeGraphifyImpact({nodeId:'auth'});
 assert.equal(result.status,'OBSERVED_PINNED_SUBSET');
 assert.deepEqual(result.impacted.map(n=>[n.id,n.distance]),[['bi-api',1],['worker',2]]);
 assert.equal(result.directDependents,1);
 assert.equal(result.snapshotSha,GRAPHIFY_VAOS_SNAPSHOT.commitSha);
 assert.equal(result.coverageComplete,false);
 assert.equal(result.currentRepositoryVerified,false);
 assert.equal(result.actionAuthorized,false);
 assert.equal(result.readOnly,true);
 assert.equal(result.impacted[1].sourceHref,graphifyNodeHref(GRAPHIFY_VAOS_NODES.find(n=>n.id==='worker')));
 const shallow=analyzeGraphifyImpact({nodeId:'auth',depth:1});
 assert.deepEqual(shallow.impacted.map(n=>n.id),['bi-api']);
 assert.equal(shallow.depthTruncated,true);
});

test('P0C4 unknown modules and empty reverse dependencies never imply safe change',()=>{
 const unknown=analyzeGraphifyImpact({nodeId:'not-indexed'});
 assert.equal(unknown.status,'NOT_IN_PINNED_SUBSET');
 assert.deepEqual(unknown.impacted,[]);
 assert.equal(unknown.coverageComplete,false);
 assert.equal(unknown.actionAuthorized,false);
 const empty=analyzeGraphifyImpact({nodeId:'worker'});
 assert.equal(empty.status,'OBSERVED_PINNED_SUBSET');
 assert.deepEqual(empty.impacted,[]);
 assert.equal(empty.coverageComplete,false);
 for(const depth of [0,6,'2',null,1.5]){
  assert.throws(()=>analyzeGraphifyImpact({nodeId:'auth',depth}),/GRAPHIFY_IMPACT_DEPTH_INVALID/);
 }
});
