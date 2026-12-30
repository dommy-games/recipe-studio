import test from "node:test";
import assert from "node:assert/strict";
import {seed,aggregate,addIngredient,validate,tree,normalize} from "./domain.js";
test("recursive quantities and shared references",()=>{const p=seed();assert.equal(aggregate(p.items,p.root).find(i=>i.id==="iron_ore").quantity,6);const a=addIngredient(p.items,"sword_handle","steel_ingot",1);assert.equal(aggregate(a,p.root).find(i=>i.id==="iron_ore").quantity,8);assert.equal(aggregate(a,"iron_dagger").find(i=>i.id==="iron_ore").quantity,4);});
test("prevent cycle",()=>{const p=seed();assert.throws(()=>addIngredient(p.items,"iron_ore",p.root));assert.deepEqual(validate(p.items),[]);assert.equal(tree(p.items,p.root).children.length,2);assert.equal(normalize(p).root,p.root);});
