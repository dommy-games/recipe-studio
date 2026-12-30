import {catalogOperations} from "./catalog-operations.js";
import {createSampleWorkspace,validateRecipeCatalog,calculateMaterialRequirements,expandRecipeTree} from "./domain.js";
import {transform,validateSchema} from "./exporter.js";
import {layout} from "./graph.js";
const json=(data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store"}});
export async function snapshot(project){let output=null,outputError="",graph={nodes:[],edges:[]},totals=[];const errors=validateRecipeCatalog(project.items),refs={};
for(const i of project.items)for(const e of i.ingredients)refs[e.id]=(refs[e.id]||0)+1;
try{graph=layout(project.items,project.root,new Set());totals=calculateMaterialRequirements(project.items,project.root)}catch(e){errors.push(e.message)}
try{output=await transform(project)}catch(e){outputError=e.message}
return {project,graph,totals,refs,errors,output,outputError,schemaErrors:output===null?[]:validateSchema(project.schema,output)};
}
export function applyCommand(p,cmd){const {action,...args}=cmd;if(!Object.hasOwn(catalogOperations,action))throw Error("Unknown action: "+action);return catalogOperations[action](p,args);}
export function createApi(store){let queue=Promise.resolve();return async function api(req){const path=new URL(req.url).pathname;try{
if(path==="/api/health")return json({ok:true,version:1});
if(path==="/api/openapi.json")return json(openapi);
if(req.method==="GET"){const p=await store.get()||createSampleWorkspace();if(path==="/api/project")return json(await snapshot(p));if(path==="/api/items")return json(p.items);if(path.startsWith("/api/items/")){const id=decodeURIComponent(path.slice(11));const i=p.items.find(x=>x.id===id);return i?json(i):json({error:"Not found"},404)}if(path==="/api/tree")return json(expandRecipeTree(p.items,new URL(req.url).searchParams.get("root")||p.root));if(path==="/api/materials")return json(calculateMaterialRequirements(p.items,new URL(req.url).searchParams.get("root")||p.root));if(path==="/api/export")return json(await transform({...p,mode:new URL(req.url).searchParams.get("mode")||p.mode}));}
if(path==="/api/commands"&&req.method==="POST"){const cmd=await req.json();const task=queue.then(async()=>{const old=await store.get()||createSampleWorkspace();const next=applyCommand(old,cmd);await store.put(next);return snapshot(next)});queue=task.catch(()=>{});return json(await task);}
return json({error:"Not found"},404);
}catch(e){return json({error:e.message||String(e)},400)}};
}
const openapi={openapi:"3.1.0",info:{title:"Recipe Studio API",version:"1.0.0"},paths:{"/api/project":{get:{summary:"Get project and derived view",responses:{"200":{description:"Project snapshot"}}}},"/api/items":{get:{summary:"List item master",responses:{"200":{description:"Items"}}}},"/api/tree":{get:{summary:"Expand recipe recursively",parameters:[{name:"root",in:"query",schema:{type:"string"}}],responses:{"200":{description:"Tree"}}}},"/api/materials":{get:{summary:"Aggregate raw materials",parameters:[{name:"root",in:"query",schema:{type:"string"}}],responses:{"200":{description:"Materials"}}}},"/api/export":{get:{summary:"Export data",parameters:[{name:"mode",in:"query",schema:{enum:["flat","tree","total","custom"]}}],responses:{"200":{description:"Export"}}}},"/api/commands":{post:{summary:"Modify project using domain commands",requestBody:{required:true,content:{"application/json":{schema:{type:"object",required:["action"],properties:{action:{enum:["replace","setRoot","addItem","updateItem","addIngredient","setQuantity","removeIngredient","deleteItem","bulkSetCategory","bulkDeleteItems","configureExport"]},ids:{type:"array",minItems:1,items:{type:"string"}},category:{enum:["product","component","material"]},preserveRoot:{type:"boolean",description:"Keep the current recipe root when adding a master item"}}}}}},responses:{"200":{description:"Updated snapshot"},"400":{description:"Invalid command"}}}}}};
