import test from "node:test";
import assert from "node:assert/strict";
import {createSampleWorkspace} from "../domain.js";
import {decodeLegacyWorkspace} from "../workspace-codec.js";
import {validateStructuredCatalog,addCatalogIngredient} from "./catalog-validation.js";
test("valid sample and immutable ingredient update",()=>{
  const {catalog}=decodeLegacyWorkspace(createSampleWorkspace());
  assert.deepEqual(validateStructuredCatalog(catalog),[]);
  const next=addCatalogIngredient(catalog,"steel_sword","steel_ingot",2);
  assert.equal(next.items[0].recipe.ingredients[0].quantity,5);
  assert.equal(catalog.items[0].recipe.ingredients[0].quantity,3);
  assert.deepEqual(validateStructuredCatalog(next),[]);
});
test("reject invalid ingredient changes",()=>{
  const {catalog}=decodeLegacyWorkspace(createSampleWorkspace());
  assert.throws(()=>addCatalogIngredient(catalog,"iron_ore","steel_sword"));
  assert.throws(()=>addCatalogIngredient(catalog,"steel_sword","missing"));
  assert.throws(()=>addCatalogIngredient(catalog,"steel_sword","coal",0));
});
