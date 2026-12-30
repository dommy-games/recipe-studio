// A recipe belongs to exactly one output item in the current workspace model.
export function decodeLegacyRecipe(outputItemId,{output,time,station,ingredients}){
  return {outputItemId,outputQuantity:output,craftingDuration:time,craftingStation:station,
    ingredients:ingredients.map(({id,...ingredient})=>({...ingredient,itemId:id}))};
}
export function encodeLegacyRecipe(recipe){
  return {output:recipe.outputQuantity,time:recipe.craftingDuration,station:recipe.craftingStation,
    ingredients:recipe.ingredients.map(({itemId,...ingredient})=>({...ingredient,id:itemId}))};
}
