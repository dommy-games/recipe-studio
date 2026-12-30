import {expandRecipeTree} from './recipe-tree.js';
export function calculateMaterialRequirements(items,root,q=1){const result=new Map(),t=expandRecipeTree(items,root,q);function walk(n){if(!n.children.length)result.set(n.id,(result.get(n.id)||0)+n.total);else n.children.forEach(walk);}walk(t);return [...result].map(([id,quantity])=>({id,name:items.find(i=>i.id===id).name,quantity}));}
