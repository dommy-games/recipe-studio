import test from "node:test";
import assert from "node:assert/strict";
import {createSampleWorkspace,calculateMaterialRequirements,addIngredient,validateRecipeCatalog,expandRecipeTree,normalizeWorkspace} from "./domain.js";
test("recursive quantities and shared references",()=>{const p=createSampleWorkspace();assert.equal(calculateMaterialRequirements(p.items,p.root).find(i=>i.id==="iron_ore").quantity,6);const a=addIngredient(p.items,"sword_handle","steel_ingot",1);assert.equal(calculateMaterialRequirements(a,p.root).find(i=>i.id==="iron_ore").quantity,8);assert.equal(calculateMaterialRequirements(a,"iron_dagger").find(i=>i.id==="iron_ore").quantity,4);});
test("prevent cycle",()=>{const p=createSampleWorkspace();assert.throws(()=>addIngredient(p.items,"iron_ore",p.root));assert.deepEqual(validateRecipeCatalog(p.items),[]);assert.equal(expandRecipeTree(p.items,p.root).children.length,2);assert.equal(normalizeWorkspace(p).root,p.root);});
