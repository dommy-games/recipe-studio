import {expandRecipeTree} from "../domain.js";
export function buildRecipeGraphLayout(items,root,collapsed){const t=expandRecipeTree(items,root,1,collapsed),nodes=[],edges=[];let cursor=0;const walk=(n,depth)=>{const kids=n.children.map(c=>walk(c,depth+1));const x=kids.length?(kids[0]+kids.at(-1))/2:cursor++*210;nodes.push({id:n.path,type:"recipe",position:{x,y:depth*164},data:n,draggable:true});for(const c of n.children)edges.push({id:c.path,source:n.path,target:c.path,type:"smoothstep",style:{stroke:"#52617a",strokeWidth:1.6}});return x;};walk(t,0);return {nodes,edges};}

export {buildRecipeGraphLayout as layout};
