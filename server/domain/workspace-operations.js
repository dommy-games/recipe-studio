import {addCatalogIngredient,validateStructuredCatalog} from "./catalog-validation.js";

const exportModes=new Set(["flat","tree","total","custom"]);
const categories=new Set(["product","component","material"]);
function requireItem(catalog,id){
  const item=catalog.items.find(i=>i.id===id);
  if(!item)throw Error("対象アイテムがありません");
  return item;
}
function update(catalog,id,fn){
  requireItem(catalog,id);
  return {...catalog,items:catalog.items.map(i=>i.id===id?fn(i):i)};
}
function checked(workspace){
  if(!exportModes.has(workspace.exportSettings.exportMode))throw Error("Invalid export mode");
  const errors=validateStructuredCatalog(workspace.catalog);
  if(errors.length)throw Error(errors[0]);
  requireItem(workspace.catalog,workspace.editorSettings.selectedRootItemId);
  return workspace;
}
function withCatalog(w,catalog){return checked({...w,catalog});}
function select(w,id){requireItem(w.catalog,id);return {...w,editorSettings:{...w.editorSettings,selectedRootItemId:id}};}
function remove(w,ids){
  ids.forEach(id=>requireItem(w.catalog,id));
  const set=new Set(ids);
  const items=w.catalog.items.filter(i=>!set.has(i.id)).map(i=>({...i,recipe:{...i.recipe,ingredients:i.recipe.ingredients.filter(e=>!set.has(e.itemId))}}));
  if(!items.length)throw Error("アイテムを1件以上残してください");
  const root=w.editorSettings.selectedRootItemId;
  return checked({...w,catalog:{...w.catalog,items},editorSettings:{...w.editorSettings,selectedRootItemId:set.has(root)?items[0].id:root}});
}
export const workspaceOperations=Object.freeze({
  replaceWorkspace(w,{workspace}){return checked(structuredClone(workspace));},
  selectRootItem(w,{itemId}){return select(w,itemId);},
  createItem(w,{item,outputItemId,quantity=1,preserveRoot=false}){
    if(w.catalog.items.some(i=>i.id===item.id))throw Error("IDが重複しています");
    const created={category:"material",icon:"box",description:"",customAttributes:{},...item,recipe:{outputQuantity:1,craftingDuration:0,craftingStation:"",ingredients:[],...item.recipe,outputItemId:item.id}};
    let catalog={...w.catalog,items:[...w.catalog.items,created]};
    if(outputItemId)catalog=addCatalogIngredient(catalog,outputItemId,item.id,quantity);
    return checked(outputItemId||preserveRoot?{...w,catalog}:select({...w,catalog},item.id));
  },
  updateItem(w,{itemId,patch}){
    const {id,recipe,...fields}=patch;
    return withCatalog(w,update(w.catalog,itemId,i=>({...i,...fields,recipe:{...i.recipe,...recipe,outputItemId:i.id,ingredients:i.recipe.ingredients}})));
  },
  addIngredient(w,{outputItemId,ingredientItemId,quantity=1}){return withCatalog(w,addCatalogIngredient(w.catalog,outputItemId,ingredientItemId,quantity));},
  updateIngredientQuantity(w,{outputItemId,ingredientItemId,quantity}){
    return withCatalog(w,update(w.catalog,outputItemId,i=>{
      if(!i.recipe.ingredients.some(e=>e.itemId===ingredientItemId))throw Error("材料がありません");
      return {...i,recipe:{...i.recipe,ingredients:i.recipe.ingredients.map(e=>e.itemId===ingredientItemId?{...e,quantity}:e)}};
    }));
  },
  removeIngredient(w,{outputItemId,ingredientItemId}){
    return withCatalog(w,update(w.catalog,outputItemId,i=>({...i,recipe:{...i.recipe,ingredients:i.recipe.ingredients.filter(e=>e.itemId!==ingredientItemId)}})));
  },
  deleteItem(w,{itemId}){return remove(w,[itemId]);},
  deleteItems(w,{itemIds}){if(!itemIds.length)throw Error("対象アイテムがありません");return remove(w,itemIds);},
  updateItemCategories(w,{itemIds,category}){
    if(!itemIds.length||!categories.has(category))throw Error("カテゴリまたは対象が不正です");
    let catalog=w.catalog;
    for(const id of new Set(itemIds))catalog=update(catalog,id,i=>({...i,category}));
    return withCatalog(w,catalog);
  },
  updateExportSettings(w,{outputSchema,jsonataExpression,exportMode}){
    const patch=Object.fromEntries(Object.entries({outputSchema,jsonataExpression,exportMode}).filter(([,v])=>v!==undefined));
    return checked({...w,exportSettings:{...w.exportSettings,...patch}});
  }
});
