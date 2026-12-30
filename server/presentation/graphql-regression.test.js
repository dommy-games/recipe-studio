import test from "node:test";
import assert from "node:assert/strict";
import {createGraphqlApi} from "./graphql-api.js";
import {RecipeCatalogService} from "../application/recipe-catalog-service.js";
import {MemoryWorkspaceRepository} from "../infrastructure/memory-workspace-repository.js";
import {encodeLegacyWorkspace} from "../workspace-codec.js";
import {snapshot} from "../application/workspace-view.js";
function createHarness(store){
 const service=new RecipeCatalogService(new MemoryWorkspaceRepository());
 const api=createGraphqlApi(service);
 return {
  async read(){return snapshot(encodeLegacyWorkspace((await service.read()).workspace));},
  async mutate(name,args,defs,variables){
   const {revision}=await service.read();
   const response=await api.fetch(new Request("http://local/api/graphql",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query:"mutation("+defs+",$r:String!){"+name+"("+args+",expectedRevision:$r){revision}}",variables:{...variables,r:revision}})}));
   const result=await response.json();
   if(result.errors)return Response.json(result,{status:400});
   const project=encodeLegacyWorkspace((await service.read()).workspace);
   await store.put(project);
   return Response.json(await snapshot(project));
  }
 };
}
test("GraphQL mutations persist changes and returns derived outputs",async()=>{let state;const api=createHarness({get:async()=>state,put:async p=>{state=p}});const get=()=>api.read();const post=api.mutate;const initial=await get("project");assert.equal(initial.graph.nodes.length,7);assert.equal(initial.errors.length,0);assert.equal(initial.schemaErrors.length,0);assert.equal((await post("addIngredient","outputItemId:$p,ingredientItemId:$c","$p:ID!,$c:ID!",{p:"iron_ore",c:"steel_sword"})).status,400);const r=await post("updateIngredientQuantity","outputItemId:$p,ingredientItemId:$c,quantity:$q","$p:ID!,$c:ID!,$q:Float!",{p:"steel_sword",c:"steel_ingot",q:4});assert.equal(r.status,200);const x=await r.json();assert.equal(x.totals.find(i=>i.id==="iron_ore").quantity,8);assert.equal(state.items[0].ingredients[0].quantity,4);const c=await post("updateExportSettings","exportMode:$m,jsonataExpression:$e","$m:String,$e:String",{m:"custom",e:"$map($, function($i) { {\"itemId\": $i.id} })"});assert.equal((await c.json()).output[0].itemId,"steel_sword");});

test("master mutations preserve the recipe root, update shared items, and treat bulk changes atomically",async()=>{
 let state, writes=0;
 const api=createHarness({get:async()=>state,put:async p=>{state=p;writes++}});
 const post=api.mutate;
 const created=await post("createItem","item:$i,preserveRoot:$p","$i:ItemInput!,$p:Boolean!",{p:true,i:{id:"test_ore",name:"テスト鉱石",category:"material"}});
 assert.equal(created.status,200); assert.equal(state.root,"steel_sword");
 assert.ok(state.items.some(i=>i.id==="test_ore"));
 const edited=await post("updateItem","itemId:$i,patch:$p","$i:ID!,$p:ItemPatch!",{i:"steel_ingot",p:{name:"合金",description:"変更",customAttributes:{tier:2}}});
 assert.equal(edited.status,200);
 assert.equal(state.items.find(i=>i.id==="steel_ingot").ingredients.length,2);
 assert.equal((await edited.json()).graph.nodes.find(n=>n.data.id==="steel_ingot").data.item.name,"合金");
 const invalid=await post("updateItemCategories","itemIds:$i,category:$c","$i:[ID!]!,$c:String!",{i:["test_ore","missing"],c:"component"});
 assert.equal(invalid.status,400); assert.equal(writes,2);
 assert.equal(state.items.find(i=>i.id==="test_ore").category,"material");
 const updated=await post("updateItemCategories","itemIds:$i,category:$c","$i:[ID!]!,$c:String!",{i:["test_ore","copper_ore"],c:"component"});
 assert.equal(updated.status,200);assert.equal(writes,3);
 assert.equal(state.items.find(i=>i.id==="test_ore").category,"component");
 assert.equal(state.items.find(i=>i.id==="copper_ore").category,"component");
 const invalidDelete=await post("deleteItems","itemIds:$i","$i:[ID!]!",{i:state.items.map(i=>i.id)});
 assert.equal(invalidDelete.status,400);assert.equal(writes,3);
 const deleted=await post("deleteItems","itemIds:$i","$i:[ID!]!",{i:["steel_ingot","test_ore"]});
 assert.equal(deleted.status,200);assert.equal(writes,4);
 assert.equal(state.root,"steel_sword");
 assert.equal(state.items.some(i=>["steel_ingot","test_ore"].includes(i.id)),false);
 assert.equal(state.items.some(i=>i.ingredients.some(e=>e.id==="steel_ingot")),false);
 assert.equal((await deleted.json()).errors.length,0);
 const rootDeleted=await post("deleteItems","itemIds:$i","$i:[ID!]!",{i:[state.root]});
 assert.equal(rootDeleted.status,200);assert.ok(state.items.some(i=>i.id===state.root));
});

test("invalid export mode is rejected before persistence through service and GraphQL",async()=>{
 const repository=new MemoryWorkspaceRepository();
 const service=new RecipeCatalogService(repository);
 const api=createGraphqlApi(service);
 const initial=await service.read();
 const saved=await service.updateExportSettings({exportMode:"tree"},initial.revision);
 for(const exportMode of [null,"invalid"]){
  await assert.rejects(service.updateExportSettings({exportMode},saved.revision),/Invalid export mode/);
  const response=await api.fetch(new Request("http://local/api/graphql",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query:"mutation($r:String!,$m:String){updateExportSettings(expectedRevision:$r,exportMode:$m){revision workspace{exportSettings{exportMode}}}}",variables:{r:saved.revision,m:exportMode}})}));
  assert.ok((await response.json()).errors?.length);
  assert.deepEqual(await service.read(),saved);
  assert.deepEqual(await repository.read(),saved);
 }
 await assert.rejects(service.replaceWorkspace({workspace:{...saved.workspace,exportSettings:{...saved.workspace.exportSettings,exportMode:null}}},saved.revision),/Invalid export mode/);
 assert.deepEqual(await repository.read(),saved);
 const next=await service.updateExportSettings({jsonataExpression:null},saved.revision);
 assert.equal(next.workspace.exportSettings.exportMode,"tree");
 assert.equal(next.workspace.exportSettings.jsonataExpression,null);
});
