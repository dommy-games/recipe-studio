import {indexItemsById} from "./recipe-catalog.js";

export function hasCatalogDependencyPath(catalog,startItemId,targetItemId){
  const items=indexItemsById(catalog.items),seen=new Set();
  function visit(id){
    if(id===targetItemId)return true;
    if(seen.has(id))return false;
    seen.add(id);
    return (items.get(id)?.recipe.ingredients??[]).some(e=>visit(e.itemId));
  }
  return visit(startItemId);
}

export function validateStructuredCatalog(catalog){
  const errors=[],items=indexItemsById(catalog.items);
  if(!catalog.items.length)errors.push("アイテムを1件以上残してください");
  if(items.size!==catalog.items.length)errors.push("ID が重複しています");
  for(const item of catalog.items){
    if(!item.id||!item.name)errors.push("ID と名前は必須です");
    const recipe=item.recipe;
    if(!recipe||recipe.outputItemId!==item.id){errors.push(item.name+": レシピの生産先が不正です");continue;}
    if(!Number.isFinite(recipe.outputQuantity)||recipe.outputQuantity<=0)errors.push(item.name+": 生産数は正数");
    for(const edge of recipe.ingredients){
      if(!items.has(edge.itemId))errors.push(item.name+": 参照先 "+edge.itemId+" がありません");
      if(!Number.isFinite(edge.quantity)||edge.quantity<=0)errors.push(item.name+": 数量は正数");
      if(hasCatalogDependencyPath(catalog,edge.itemId,item.id))errors.push(item.name+" → "+edge.itemId+": 循環参照");
    }
  }
  return [...new Set(errors)];
}

export function addCatalogIngredient(catalog,outputItemId,ingredientItemId,quantity=1){
  const items=indexItemsById(catalog.items);
  if(!items.has(outputItemId)||!items.has(ingredientItemId))throw Error("アイテムがありません");
  if(hasCatalogDependencyPath(catalog,ingredientItemId,outputItemId))throw Error("循環参照になるため接続できません");
  if(!Number.isFinite(quantity)||quantity<=0)throw Error("数量は正数");
  return {...catalog,items:catalog.items.map(item=>{
    if(item.id!==outputItemId)return item;
    const edges=item.recipe.ingredients;
    const ingredients=edges.some(e=>e.itemId===ingredientItemId)
      ?edges.map(e=>e.itemId===ingredientItemId?{...e,quantity:e.quantity+quantity}:e)
      :[...edges,{itemId:ingredientItemId,quantity}];
    return {...item,recipe:{...item.recipe,ingredients}};
  })};
}
