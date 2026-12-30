import {indexItemsById} from "./recipe-catalog.js";

export function expandCatalogRecipeTree(catalog,rootItemId,quantity=1,collapsed=new Set()){
  const items=indexItemsById(catalog.items);
  let count=0;
  function visit(itemId,edgeQuantity,path,ancestors,total,parentItemId){
    if(++count>5000)throw Error("展開上限を超えました");
    const item=items.get(itemId);
    if(!item)throw Error("不明な参照: "+itemId);
    if(ancestors.has(itemId))throw Error("循環参照: "+itemId);
    const next=new Set(ancestors).add(itemId);
    return {item,itemId,path,parentItemId,quantity:edgeQuantity,total,
      children:collapsed.has(path)?[]:item.recipe.ingredients.map(e=>visit(e.itemId,e.quantity,path+"/"+encodeURIComponent(e.itemId),next,total/item.recipe.outputQuantity*e.quantity,itemId))};
  }
  return visit(rootItemId,quantity,encodeURIComponent(rootItemId),new Set(),quantity,null);
}

export function calculateCatalogMaterialRequirements(catalog,rootItemId,quantity=1){
  const result=new Map();
  function walk(node){
    if(!node.children.length){
      const previous=result.get(node.itemId);
      result.set(node.itemId,{itemId:node.itemId,name:node.item.name,quantity:(previous?.quantity??0)+node.total});
    }else node.children.forEach(walk);
  }
  walk(expandCatalogRecipeTree(catalog,rootItemId,quantity));
  return [...result.values()];
}
