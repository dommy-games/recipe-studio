import {normalize,makeItem,addIngredient} from "./domain.js";
const categories=new Set(["product","component","material"]);
function selectedIds(p,ids){if(!Array.isArray(ids)||!ids.length||ids.some(id=>typeof id!=="string"||!p.items.some(i=>i.id===id)))throw Error("対象アイテムがありません");return new Set(ids)}
export const catalogOperations = Object.freeze({
  replace(p,a){let next=p;
next=a.project;
return normalize(next);},
  setRoot(p,a){let next=p;
next={...p,root:a.id};
return normalize(next);},
  addItem(p,a){let next=p;
{if(p.items.some(i=>i.id===a.item.id))throw Error("IDが重複しています");let items=[...p.items,{...makeItem(a.item.id,a.item.name),...a.item}];if(a.parent)items=addIngredient(items,a.parent,a.item.id,a.quantity||1);next={...p,items,root:a.parent||a.preserveRoot===true?p.root:a.item.id};}
return normalize(next);},
  updateItem(p,a){let next=p;
next={...p,items:p.items.map(i=>i.id===a.id?{...i,...a.patch,id:i.id}:i)};
return normalize(next);},
  addIngredient(p,a){let next=p;
next={...p,items:addIngredient(p.items,a.parent,a.child,a.quantity??1)};
return normalize(next);},
  setQuantity(p,a){let next=p;
next={...p,items:p.items.map(i=>i.id===a.parent?{...i,ingredients:i.ingredients.map(e=>e.id===a.child?{...e,quantity:a.quantity}:e)}:i)};
return normalize(next);},
  removeIngredient(p,a){let next=p;
next={...p,items:p.items.map(i=>i.id===a.parent?{...i,ingredients:i.ingredients.filter(e=>e.id!==a.child)}:i)};
return normalize(next);},
  deleteItem(p,a){let next=p;
{const items=p.items.filter(i=>i.id!==a.id).map(i=>({...i,ingredients:i.ingredients.filter(e=>e.id!==a.id)}));next={...p,items,root:p.root===a.id?items[0]?.id:p.root};}
return normalize(next);},
  bulkSetCategory(p,a){let next=p;
{const ids=selectedIds(p,a.ids);if(!categories.has(a.category))throw Error("カテゴリが不正です");next={...p,items:p.items.map(i=>ids.has(i.id)?{...i,category:a.category}:i)};}
return normalize(next);},
  bulkDeleteItems(p,a){let next=p;
{const ids=selectedIds(p,a.ids);if(ids.size>=p.items.length)throw Error("アイテムを1件以上残してください");const items=p.items.filter(i=>!ids.has(i.id)).map(i=>({...i,ingredients:i.ingredients.filter(e=>!ids.has(e.id))}));next={...p,items,root:ids.has(p.root)?items[0].id:p.root};}
return normalize(next);},
  configureExport(p,a){let next=p;
next={...p,...Object.fromEntries(["schema","expression","mode"].filter(k=>k in a).map(k=>[k,a[k]]))};
return normalize(next);},
});
