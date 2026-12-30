import test from "node:test";
import assert from "node:assert/strict";
import {createSampleWorkspace,calculateMaterialRequirements} from "../domain.js";
import {decodeLegacyWorkspace} from "../workspace-codec.js";
import {expandCatalogRecipeTree,calculateCatalogMaterialRequirements} from "./catalog-traversal.js";

test("structured catalog preserves material quantities for every sample root",()=>{
  const legacy=createSampleWorkspace();
  const {catalog}=decodeLegacyWorkspace(legacy);
  for(const item of catalog.items){
    for(const quantity of [1,3]){
      const actual=calculateCatalogMaterialRequirements(catalog,item.id,quantity).map(({itemId,...rest})=>({id:itemId,...rest}));
      assert.deepEqual(actual,calculateMaterialRequirements(legacy.items,item.id,quantity));
    }
  }
});

test("structured tree rejects cycles and missing items",()=>{
  const {catalog}=decodeLegacyWorkspace(createSampleWorkspace());
  assert.throws(()=>expandCatalogRecipeTree(catalog,"missing"));
  catalog.items.find(i=>i.id==="iron_ore").recipe.ingredients.push({itemId:"steel_sword",quantity:1});
  assert.throws(()=>expandCatalogRecipeTree(catalog,"steel_sword"),/循環参照/);
});
