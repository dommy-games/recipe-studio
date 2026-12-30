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
