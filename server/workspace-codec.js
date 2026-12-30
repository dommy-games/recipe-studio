import {decodeLegacyRecipe,encodeLegacyRecipe} from "./domain/recipe.js";
// Translate the legacy on-disk and export shape at the workspace boundary.
// Keep unknown fields and item order so existing imports can round-trip.
export function decodeLegacyWorkspace(raw){
  const {version,root,items,schema,expression,mode,...extra}=raw;
  return {
    formatVersion:version,
    catalog:{items:items.map(decodeLegacyItem)},
    editorSettings:{selectedRootItemId:root},
    exportSettings:{outputSchema:schema,jsonataExpression:expression,exportMode:mode},
    legacyExtensions:extra
  };
}

function decodeLegacyItem(raw){
  const {id,name,category,icon,description,output,time,station,ingredients,attributes,...legacyExtensions}=raw;
  return {
    id,name,category,icon,description,legacyExtensions,
    customAttributes:attributes,
    recipe:decodeLegacyRecipe(id,{output,time,station,ingredients})
  };
}

export function encodeLegacyWorkspace(workspace){
  const {formatVersion,catalog,editorSettings,exportSettings,legacyExtensions}=workspace;
  return {
    ...legacyExtensions,
    version:formatVersion,
    root:editorSettings.selectedRootItemId,
    items:catalog.items.map(encodeLegacyItem),
    schema:exportSettings.outputSchema,
    expression:exportSettings.jsonataExpression,
    mode:exportSettings.exportMode
  };
}

function encodeLegacyItem({recipe,customAttributes,legacyExtensions,...item}){
  if(recipe.outputItemId!==item.id)throw new Error("Recipe output item must match its owning item");
  return {
    ...legacyExtensions,
    ...item,
    attributes:customAttributes,
    ...encodeLegacyRecipe(recipe)
  };
}
