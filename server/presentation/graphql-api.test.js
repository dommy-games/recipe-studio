import test from "node:test";
import assert from "node:assert/strict";
import {createGraphqlApi} from "./graphql-api.js";
import {RecipeCatalogService} from "../application/recipe-catalog-service.js";
import {MemoryWorkspaceRepository} from "../infrastructure/memory-workspace-repository.js";

function setup(){
  const service=new RecipeCatalogService(new MemoryWorkspaceRepository());
  const api=createGraphqlApi(service);
  const request=async(query,variables={})=>{
    const response=await api.fetch("http://local/api/graphql",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({query,variables})});
    return response.json();
  };
  return {request,service};
}
test("GraphQL reads typed workspace and updates with revision protection",async()=>{
  const {request}=setup();
  const initial=await request("{ workspace { revision workspace { formatVersion catalog { items { id recipe { outputQuantity ingredients { itemId quantity } } } } } } }");
  assert.equal(initial.errors,undefined,JSON.stringify(initial));
  const revision=initial.data.workspace.revision;
  assert.ok(initial.data.workspace.workspace.catalog.items.length);
  const mutation="mutation($rev:String!){ updateIngredientQuantity(outputItemId:\"steel_sword\",ingredientItemId:\"steel_ingot\",quantity:4,expectedRevision:$rev){ revision workspace { catalog { items { id recipe { ingredients { itemId quantity } } } } } } }";
  const changed=await request(mutation,{rev:revision});
  assert.equal(changed.errors,undefined,JSON.stringify(changed));
  assert.notEqual(changed.data.updateIngredientQuantity.revision,revision);
  assert.equal(changed.data.updateIngredientQuantity.workspace.catalog.items.find(i=>i.id==="steel_sword").recipe.ingredients.find(i=>i.itemId==="steel_ingot").quantity,4);
  const stale=await request(mutation,{rev:revision});
  assert.equal(stale.errors[0].extensions.code,"REVISION_CONFLICT");
});
test("GraphQL rejects missing revision without modifying state",async()=>{
  const {request,service}=setup();
  const before=await service.read();
  const result=await request('mutation { deleteItem(itemId:"steel_sword"){ revision } }');
  assert.ok(result.errors?.length);
  assert.deepEqual(await service.read(),before);
});

test("GraphQL round trips workspace and item extensions through replacement",async()=>{
  const {request,service}=setup();
  const initial=await service.read();
  const workspace=structuredClone(initial.workspace);
  workspace.legacyExtensions={source:"legacy",nested:{enabled:true}};
  workspace.catalog.items[0].legacyExtensions={externalId:"external-1",metadata:[1,2]};
  const ingredient=workspace.catalog.items.flatMap(i=>i.recipe.ingredients)[0];
  ingredient.legacyExtensions={note:"legacy ingredient"};
  const fields="revision workspace { formatVersion legacyExtensions catalog { items { id name category icon description customAttributes legacyExtensions recipe { outputItemId outputQuantity craftingDuration craftingStation ingredients { itemId quantity legacyExtensions } } } } editorSettings { selectedRootItemId } exportSettings { outputSchema jsonataExpression exportMode } }";
  const mutation="mutation($workspace:WorkspaceInput!,$rev:String!){ replaceWorkspace(workspace:$workspace,expectedRevision:$rev){ "+fields+" } }";
  const first=await request(mutation,{workspace,rev:initial.revision});
  assert.equal(first.errors,undefined,JSON.stringify(first));
  const read=await request("{ workspace { "+fields+" } }");
  assert.equal(read.errors,undefined,JSON.stringify(read));
  const state=read.data.workspace;
  assert.deepEqual(state.workspace.legacyExtensions,workspace.legacyExtensions);
  assert.deepEqual(state.workspace.catalog.items[0].legacyExtensions,workspace.catalog.items[0].legacyExtensions);
  assert.deepEqual(state.workspace.catalog.items.flatMap(i=>i.recipe.ingredients)[0].legacyExtensions,ingredient.legacyExtensions);
  const second=await request(mutation,{workspace:state.workspace,rev:state.revision});
  assert.equal(second.errors,undefined,JSON.stringify(second));
  assert.deepEqual(second.data.replaceWorkspace.workspace,state.workspace);
});

test("GraphQL preserves extensions from previously stored structured items",async()=>{
  const {request,service}=setup();
  const initial=await service.read();
  const workspace=structuredClone(initial.workspace);
  workspace.catalog.items[0].oldMetadata={value:42};
  workspace.catalog.items.flatMap(i=>i.recipe.ingredients)[0].oldNote="keep";
  await service.replaceWorkspace({workspace},initial.revision);
  const result=await request("{ workspace { workspace { catalog { items { legacyExtensions recipe { ingredients { legacyExtensions } } } } } } }");
  assert.equal(result.errors,undefined,JSON.stringify(result));
  const items=result.data.workspace.workspace.catalog.items;
  assert.deepEqual(items[0].legacyExtensions.oldMetadata,{value:42});
  assert.equal(items.flatMap(i=>i.recipe.ingredients)[0].legacyExtensions.oldNote,"keep");
});
