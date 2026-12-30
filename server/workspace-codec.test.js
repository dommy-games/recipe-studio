import test from "node:test";
import assert from "node:assert/strict";
import {createSampleWorkspace} from "./domain.js";
import {decodeLegacyWorkspace,encodeLegacyWorkspace} from "./workspace-codec.js";

test("legacy workspace round trips without changing values",()=>{
  const legacy=createSampleWorkspace();
  legacy.extension={enabled:true};
  legacy.items[0].extra="preserved";
  const workspace=decodeLegacyWorkspace(legacy);
  assert.equal(workspace.editorSettings.selectedRootItemId,legacy.root);
  assert.equal(workspace.catalog.items[0].recipe.outputQuantity,legacy.items[0].output);
  assert.deepEqual(encodeLegacyWorkspace(workspace),legacy);
});

test("explicit recipe edits translate to legacy fields",()=>{
  const workspace=decodeLegacyWorkspace(createSampleWorkspace());
  workspace.catalog.items[0].recipe.ingredients[0].quantity=7;
  assert.equal(encodeLegacyWorkspace(workspace).items[0].ingredients[0].quantity,7);
});
