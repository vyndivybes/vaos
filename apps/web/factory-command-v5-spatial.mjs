import {COMMAND_OPERATIONAL_PLAN as plan} from './factory-command-v5-facilities.mjs';

export function renderCommandOperationalMap(svg,element){
 const rect=({minX,minZ,maxX,maxZ},kind,attributes={})=>element('rect',{
  x:minX,y:minZ,width:maxX-minX,height:maxZ-minZ,class:`op-${kind}`,...attributes
 });
 const annotate=(node,label)=>{
  const title=element('title',{});title.textContent=label;node.append(title);return node;
 };
 const aisles=plan.aisles.map(({x,z,w,d})=>rect({minX:x-w/2,minZ:z-d/2,maxX:x+w/2,maxZ:z+d/2},'aisle'));
 const rooms=plan.departments.map(({bounds,id,color})=>rect(bounds,'department',{'data-department':id,stroke:`#${color.toString(16)}`}));
 const envelopes=plan.envelopes.map(({bounds,id,label})=>annotate(rect(bounds,'envelope',{'data-envelope':id}),`Planning only: ${label}`));
 const labels=plan.departments.map(({x,z,label})=>{
  const text=element('text',{x,y:z+.19,'text-anchor':'middle',class:'op-label'});text.textContent=label;return text;
 });
 const markers=plan.accessPoints.map(({kind,x,z,label,id})=>annotate(kind==='dock'
  ?element('rect',{x:x-.24,y:z-.24,width:.48,height:.48,transform:`rotate(45 ${x} ${z})`,class:'op-access','data-access':id})
  :element('circle',{cx:x,cy:z,r:.16,class:'op-access','data-access':id}),label));
 svg.replaceChildren(...aisles,...rooms,...envelopes,...labels,...markers);
}
