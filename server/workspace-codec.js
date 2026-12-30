import {decodeLegacyRecipe,encodeLegacyRecipe,extensions} from "./domain/recipe.js";
// Translate the legacy on-disk and export shape at the workspace boundary.
// Keep unknown fields and item order so existing imports can round-trip.
/** @typedef {import("./domain/recipe.js").LegacyRecipe & {id:string,name:string,category:string,icon?:string|null,description?:string|null,attributes?:unknown,[key:string]:unknown}} LegacyItem */
/** @typedef {{version:number,root:string,items:LegacyItem[],schema?:unknown,expression?:string|null,mode:string,[key:string]:unknown}} LegacyWorkspace */
/** @typedef {{id:string,name:string,category:string,icon?:string|null,description?:string|null,customAttributes?:unknown,legacyExtensions?:unknown,recipe:import("./domain/recipe.js").Recipe}} WorkspaceItem */
/** @typedef {{formatVersion:number,catalog:{items:WorkspaceItem[]},editorSettings:{selectedRootItemId:string},exportSettings:{outputSchema?:unknown,jsonataExpression?:string|null,exportMode:string},legacyExtensions?:unknown}} Workspace */
/** @param {LegacyWorkspace} raw */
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

/** @param {LegacyItem} raw */
function decodeLegacyItem(raw){
  const {id,name,category,icon,description,output,time,station,ingredients,attributes,...legacyExtensions}=raw;
  return {
    id,name,category,icon,description,legacyExtensions,
    customAttributes:attributes,
    recipe:decodeLegacyRecipe(id,{output,time,station,ingredients})
  };
}

/** @param {Workspace} workspace */
export function encodeLegacyWorkspace(workspace){
  const {formatVersion,catalog,editorSettings,exportSettings,legacyExtensions}=workspace;
  return {
    ...extensions(legacyExtensions),
    version:formatVersion,
    root:editorSettings.selectedRootItemId,
    items:catalog.items.map(encodeLegacyItem),
    schema:exportSettings.outputSchema,
    expression:exportSettings.jsonataExpression,
    mode:exportSettings.exportMode
  };
}

/** @param {WorkspaceItem} item */
function encodeLegacyItem({recipe,customAttributes,legacyExtensions,...item}){
  if(recipe.outputItemId!==item.id)throw new Error("Recipe output item must match its owning item");
  return {
    ...extensions(legacyExtensions),
    ...item,
    attributes:customAttributes,
    ...encodeLegacyRecipe(recipe)
  };
}
