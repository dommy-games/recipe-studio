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
  const {output,time,station,ingredients,attributes,...item}=raw;
  return {
    ...item,
    customAttributes:attributes,
    recipe:{
      outputItemId:item.id,
      outputQuantity:output,
      craftingDuration:time,
      craftingStation:station,
      ingredients:ingredients.map(({id,...ingredient})=>({...ingredient,itemId:id}))
    }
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

function encodeLegacyItem({recipe,customAttributes,...item}){
  if(recipe.outputItemId!==item.id)throw new Error("Recipe output item must match its owning item");
  return {
    ...item,
    attributes:customAttributes,
    output:recipe.outputQuantity,
    time:recipe.craftingDuration,
    station:recipe.craftingStation,
    ingredients:recipe.ingredients.map(({itemId,...ingredient})=>({...ingredient,id:itemId}))
  };
}
