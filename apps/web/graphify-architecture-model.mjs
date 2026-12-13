/**
 * Curated source-backed import edges from the user's Graphify VAOS CODE INDEX.
 * Build a2a4d95f-ebdb-44f3-a20c-cc16e9f249ea, indexed 2026-12-13.
 * These are code dependencies, NOT enterprise object lineage or neural runtime links.
 * Refresh only against a new promoted Graphify index with exact commit evidence.
 */
export const GRAPHIFY_VAOS_SNAPSHOT=Object.freeze({
 repository:'vyndivybes/vaos',
 commitSha:'bf0cbdd4d2ad8f0d6de3b375e1aeba5e588ba5a1',
 buildId:'a2a4d95f-ebdb-44f3-a20c-cc16e9f249ea',
 manifestSha256:'c19b1ccc4554aedb12d40e23180f49342170de2c070fb0432b00c4cc65a5b3da',
 indexedAt:'2026-12-13T09:47:27.163442Z',
 indexedNodeCount:19989,
 indexedEdgeCount:46752,
 communityCount:982,
 subset:'CURATED_STATIC_IMPORT_EDGES',
 graphScope:'CODE_DEPENDENCIES_ONLY',
 businessTruthCertified:false,
 liveRuntimeConnectionsVerified:false,
 actionAuthorized:false,
 readOnly:true
});
const nodes=[
 ['spatial','Spatial Command','apps/web/spatial-command.mjs','analytics'],
 ['spatial-model','Signed-source projection','apps/web/spatial-command-model.mjs','business'],
 ['spatial-3d','Spatial Three.js','apps/web/spatial-three.mjs','analytics'],
 ['spatial-memory','View memory','apps/web/lib/spatial-view-memory.mjs','knowledge'],
 ['neural-ui','Neural graph explorer','apps/web/neural-knowledge-ui.mjs','knowledge'],
 ['neural-model','Graph filter and layout','apps/web/neural-knowledge-client.mjs','knowledge'],
 ['visual','Visual analytics','apps/web/visual-intelligence.mjs','analytics'],
 ['visual-renderers','Chart renderers','apps/web/advanced-visual-renderers.mjs','analytics'],
 ['scenario-model','Scenario schema','apps/web/lib/advanced-visual-model.mjs','analytics'],
 ['executive-evidence','Executive source evidence','apps/web/executive-evidence.mjs','business'],
 ['factory','Factory scenario view','apps/web/factory-twin-view.mjs','analytics'],
 ['visual-overview','Scenario overview','apps/web/visual-overview.mjs','analytics'],
 ['bi-api','Enterprise BI endpoint','apps/web/api/enterprise-bi.mjs','business'],
 ['auth','Session verification','apps/web/lib/auth.mjs','runtime'],
 ['bi-model','Business day model','apps/web/bi-model.mjs','business'],
 ['vyndi-bridge','VYNDI signed-read client','platform/execution/vyndi-read-bridge-client.mjs','business'],
 ['supabase','Durable store adapter','platform/persistence/supabase-store.mjs','runtime'],
 ['config','Durable config resolver','apps/web/lib/durable-control-provider.mjs','runtime'],
 ['worker','Cloudflare Worker','apps/web/cloudflare-worker.mjs','runtime']
];
export const GRAPHIFY_VAOS_NODES=Object.freeze(nodes.map(([id,label,path,group])=>
 Object.freeze({id,label,path,group,kind:'code',businessTruthCertified:false})
));
const imports=[
 ['spatial','spatial-model'],['spatial','spatial-memory'],['spatial','spatial-3d'],
 ['neural-ui','neural-model'],
 ['visual','visual-renderers'],['visual','scenario-model'],['visual','executive-evidence'],
 ['visual','factory'],['visual','visual-overview'],
 ['bi-api','auth'],['bi-api','bi-model'],['bi-api','vyndi-bridge'],
 ['bi-api','supabase'],['bi-api','config'],
 ['worker','bi-api']
];
export const GRAPHIFY_VAOS_EDGES=Object.freeze(imports.map(([from,to])=>
 Object.freeze({from,to,relation:'imports_from',confidence:1,source:'GRAPHIFY_INDEXED_CODE'})
));
const safeGroup=new Set(['all','knowledge','analytics','business','runtime']);
const idMap=new Map(GRAPHIFY_VAOS_NODES.map(n=>[n.id,n]));
export function graphifyNodeHref(node){
 if(!node||!idMap.has(node.id)||idMap.get(node.id).path!==node.path)return null;
 return 'https://github.com/'+GRAPHIFY_VAOS_SNAPSHOT.repository+'/blob/'+
  GRAPHIFY_VAOS_SNAPSHOT.commitSha+'/'+node.path;
}
/** Visibility filter; never elevates graph topology to source certification. */
export function projectGraphifyArchitecture({query='',group='all',focus='all'}={}){
 const search=String(query).trim().toLowerCase().slice(0,100);
 const domain=safeGroup.has(group)?group:'all';
 const focused=idMap.has(focus)?focus:null;
 let nodes=GRAPHIFY_VAOS_NODES.filter(node=>{
  if(domain!=='all'&&node.group!==domain)return false;
  if(search&&!([node.id,node.label,node.path,node.group].some(v=>v.toLowerCase().includes(search))))return false;
  if(focused&&node.id!==focused&&!GRAPHIFY_VAOS_EDGES.some(e=>
    (e.from===focused&&e.to===node.id)||(e.to===focused&&e.from===node.id)))return false;
  return true;
 });
 const ids=new Set(nodes.map(node=>node.id));
 const edges=GRAPHIFY_VAOS_EDGES.filter(edge=>ids.has(edge.from)&&ids.has(edge.to)&&
   (!focused||edge.from===focused||edge.to===focused));
 return {nodes,edges,totalIndexedNodes:GRAPHIFY_VAOS_SNAPSHOT.indexedNodeCount,
  totalIndexedEdges:GRAPHIFY_VAOS_SNAPSHOT.indexedEdgeCount,
  subsetNodes:GRAPHIFY_VAOS_NODES.length,subsetEdges:GRAPHIFY_VAOS_EDGES.length,
  snapshotSha:GRAPHIFY_VAOS_SNAPSHOT.commitSha,
  businessDataStatus:'SEPARATE_SIGNED_READ',readOnly:true,actionAuthorized:false,
  liveRuntimeConnectionsVerified:false};
}


/** Advisory reverse dependency traversal over the curated, commit-pinned subset.
 * An absent edge is not proof of safety. No live impact or deployment authority.
 */
export function analyzeGraphifyImpact({nodeId,depth=3}={}){
 if(!Number.isInteger(depth)||depth<1||depth>5)throw Error('GRAPHIFY_IMPACT_DEPTH_INVALID');
 const boundary={
  snapshotSha:GRAPHIFY_VAOS_SNAPSHOT.commitSha,indexedAt:GRAPHIFY_VAOS_SNAPSHOT.indexedAt,
  coverageComplete:false,currentRepositoryVerified:false,actionAuthorized:false,readOnly:true,
  graphScope:'CURATED_STATIC_IMPORT_EDGES',depth
 };
 if(!idMap.has(nodeId))return Object.freeze({...boundary,status:'NOT_IN_PINNED_SUBSET',
  impacted:Object.freeze([]),directDependents:0,depthTruncated:false});
 const reverse=new Map(GRAPHIFY_VAOS_NODES.map(n=>[n.id,[]]));
 for(const edge of GRAPHIFY_VAOS_EDGES)reverse.get(edge.to).push(edge.from);
 for(const refs of reverse.values())refs.sort();
 const seen=new Set([nodeId]),impacted=[];
 let frontier=[nodeId];
 for(let distance=1;distance<=depth&&frontier.length;distance++){
  const next=[];
  for(const target of frontier)for(const importer of reverse.get(target)){
   if(seen.has(importer))continue;
   seen.add(importer);next.push(importer);
   const n=idMap.get(importer);
   impacted.push(Object.freeze({id:n.id,label:n.label,path:n.path,distance,
    sourceHref:graphifyNodeHref(n)}));
  }
  frontier=next;
 }
 return Object.freeze({...boundary,status:'OBSERVED_PINNED_SUBSET',
  impacted:Object.freeze(impacted),directDependents:impacted.filter(n=>n.distance===1).length,
  depthTruncated:frontier.some(id=>reverse.get(id).some(other=>!seen.has(other)))});
}
