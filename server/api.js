import {seed,normalize,makeItem,validate,addIngredient,aggregate,tree} from "./domain.js";
import {transform,validateSchema} from "./exporter.js";
import {layout} from "./graph.js";
const categories=new Set(["product","component","material"]);
function selectedIds(p,ids){if(!Array.isArray(ids)||!ids.length||ids.some(id=>typeof id!=="string"||!p.items.some(i=>i.id===id)))throw Error("対象アイテムがありません");return new Set(ids)}
const json=(data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store"}});
export async function snapshot(project){let output=null,outputError="",graph={nodes:[],edges:[]},totals=[];const errors=validate(project.items),refs={};
for(const i of project.items)for(const e of i.ingredients)refs[e.id]=(refs[e.id]||0)+1;
try{graph=layout(project.items,project.root,new Set());totals=aggregate(project.items,project.root)}catch(e){errors.push(e.message)}
try{output=await transform(project)}catch(e){outputError=e.message}
return {project,graph,totals,refs,errors,output,outputError,schemaErrors:output===null?[]:validateSchema(project.schema,output)};
}
export function applyCommand(p,cmd){const {action,...a}=cmd;let next=p;
switch(action){
case "replace":next=a.project;break;
case "setRoot":next={...p,root:a.id};break;
case "addItem":{if(p.items.some(i=>i.id===a.item.id))throw Error("IDが重複しています");let items=[...p.items,{...makeItem(a.item.id,a.item.name),...a.item}];if(a.parent)items=addIngredient(items,a.parent,a.item.id,a.quantity||1);next={...p,items,root:a.parent||a.preserveRoot===true?p.root:a.item.id};break;}
case "updateItem":next={...p,items:p.items.map(i=>i.id===a.id?{...i,...a.patch,id:i.id}:i)};break;
case "addIngredient":next={...p,items:addIngredient(p.items,a.parent,a.child,a.quantity??1)};break;
case "setQuantity":next={...p,items:p.items.map(i=>i.id===a.parent?{...i,ingredients:i.ingredients.map(e=>e.id===a.child?{...e,quantity:a.quantity}:e)}:i)};break;
case "removeIngredient":next={...p,items:p.items.map(i=>i.id===a.parent?{...i,ingredients:i.ingredients.filter(e=>e.id!==a.child)}:i)};break;
case "deleteItem":{const items=p.items.filter(i=>i.id!==a.id).map(i=>({...i,ingredients:i.ingredients.filter(e=>e.id!==a.id)}));next={...p,items,root:p.root===a.id?items[0]?.id:p.root};break;}
case "bulkSetCategory":{const ids=selectedIds(p,a.ids);if(!categories.has(a.category))throw Error("カテゴリが不正です");next={...p,items:p.items.map(i=>ids.has(i.id)?{...i,category:a.category}:i)};break;}
case "bulkDeleteItems":{const ids=selectedIds(p,a.ids);if(ids.size>=p.items.length)throw Error("アイテムを1件以上残してください");const items=p.items.filter(i=>!ids.has(i.id)).map(i=>({...i,ingredients:i.ingredients.filter(e=>!ids.has(e.id))}));next={...p,items,root:ids.has(p.root)?items[0].id:p.root};break;}
case "configureExport":next={...p,...Object.fromEntries(["schema","expression","mode"].filter(k=>k in a).map(k=>[k,a[k]]))};break;
default:throw Error("Unknown action: "+action);
}return normalize(next);}
export function createApi(store){let queue=Promise.resolve();return async function api(req){const path=new URL(req.url).pathname;try{
if(path==="/api/health")return json({ok:true,version:1});
if(path==="/api/openapi.json")return json(openapi);
if(req.method==="GET"){const p=await store.get()||seed();if(path==="/api/project")return json(await snapshot(p));if(path==="/api/items")return json(p.items);if(path.startsWith("/api/items/")){const id=decodeURIComponent(path.slice(11));const i=p.items.find(x=>x.id===id);return i?json(i):json({error:"Not found"},404)}if(path==="/api/tree")return json(tree(p.items,new URL(req.url).searchParams.get("root")||p.root));if(path==="/api/materials")return json(aggregate(p.items,new URL(req.url).searchParams.get("root")||p.root));if(path==="/api/export")return json(await transform({...p,mode:new URL(req.url).searchParams.get("mode")||p.mode}));}
if(path==="/api/commands"&&req.method==="POST"){const cmd=await req.json();const task=queue.then(async()=>{const old=await store.get()||seed();const next=applyCommand(old,cmd);await store.put(next);return snapshot(next)});queue=task.catch(()=>{});return json(await task);}
return json({error:"Not found"},404);
}catch(e){return json({error:e.message||String(e)},400)}};
}
const openapi={openapi:"3.1.0",info:{title:"Recipe Studio API",version:"1.0.0"},paths:{"/api/project":{get:{summary:"Get project and derived view",responses:{"200":{description:"Project snapshot"}}}},"/api/items":{get:{summary:"List item master",responses:{"200":{description:"Items"}}}},"/api/tree":{get:{summary:"Expand recipe recursively",parameters:[{name:"root",in:"query",schema:{type:"string"}}],responses:{"200":{description:"Tree"}}}},"/api/materials":{get:{summary:"Aggregate raw materials",parameters:[{name:"root",in:"query",schema:{type:"string"}}],responses:{"200":{description:"Materials"}}}},"/api/export":{get:{summary:"Export data",parameters:[{name:"mode",in:"query",schema:{enum:["flat","tree","total","custom"]}}],responses:{"200":{description:"Export"}}}},"/api/commands":{post:{summary:"Modify project using domain commands",requestBody:{required:true,content:{"application/json":{schema:{type:"object",required:["action"],properties:{action:{enum:["replace","setRoot","addItem","updateItem","addIngredient","setQuantity","removeIngredient","deleteItem","bulkSetCategory","bulkDeleteItems","configureExport"]},ids:{type:"array",minItems:1,items:{type:"string"}},category:{enum:["product","component","material"]},preserveRoot:{type:"boolean",description:"Keep the current recipe root when adding a master item"}}}}}},responses:{"200":{description:"Updated snapshot"},"400":{description:"Invalid command"}}}}}};
