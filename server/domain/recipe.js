export function decodeLegacyRecipe(outputItemId,{output,time,station,ingredients}){
  return {outputItemId,outputQuantity:output,craftingDuration:time,craftingStation:station,
    ingredients:ingredients.map(({id,quantity,...legacyExtensions})=>({itemId:id,quantity,legacyExtensions}))};
}
export function encodeLegacyRecipe(recipe){
  return {output:recipe.outputQuantity,time:recipe.craftingDuration,station:recipe.craftingStation,
    ingredients:recipe.ingredients.map(({itemId,legacyExtensions,...ingredient})=>({...legacyExtensions,...ingredient,id:itemId}))};
}
