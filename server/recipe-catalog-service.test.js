import {encodeLegacyWorkspace} from "./workspace-codec.js";
import test from "node:test";
import assert from "node:assert/strict";
import {RecipeCatalogService} from "./recipe-catalog-service.js";
import {MemoryWorkspaceRepository} from "./infrastructure/memory-workspace-repository.js";
import {calculateMaterialRequirements} from "./domain.js";

test("service updates quantity and rejects stale revisions",async()=>{
  const service=new RecipeCatalogService(new MemoryWorkspaceRepository());
  const initial=await service.read();
  const updated=await service.updateIngredientQuantity({outputItemId:"steel_sword",ingredientItemId:"steel_ingot",quantity:4},initial.revision);
  assert.notEqual(updated.revision,initial.revision);
  const legacy=encodeLegacyWorkspace(updated.workspace);
  assert.equal(calculateMaterialRequirements(legacy.items,legacy.root).find(x=>x.id==="iron_ore").quantity,8);
  await assert.rejects(service.selectRootItem({itemId:"wood"},initial.revision),{code:"REVISION_CONFLICT"});
  assert.equal((await service.read()).workspace.editorSettings.selectedRootItemId,"steel_sword");
});

test("concurrent writers cannot both commit",async()=>{
  const service=new RecipeCatalogService(new MemoryWorkspaceRepository());
  const {revision}=await service.read();
  const results=await Promise.allSettled([service.selectRootItem({itemId:"wood"},revision),service.selectRootItem({itemId:"coal"},revision)]);
  assert.equal(results.filter(x=>x.status==="fulfilled").length,1);
  assert.equal(results.find(x=>x.status==="rejected").reason.code,"REVISION_CONFLICT");
});

test("invalid domain operation leaves revision unchanged",async()=>{
  const service=new RecipeCatalogService(new MemoryWorkspaceRepository());
  const {revision}=await service.read();
  await assert.rejects(service.addIngredient({outputItemId:"iron_ore",ingredientItemId:"steel_sword",quantity:1},revision));
  assert.equal((await service.read()).revision,revision);
});
