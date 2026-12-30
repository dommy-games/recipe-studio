/** @typedef {{id:string,quantity:number,[key:string]:unknown}} LegacyIngredient */
/** @typedef {{output:number,time:number,station:string,ingredients:LegacyIngredient[]}} LegacyRecipe */
/** @typedef {{outputItemId:string,outputQuantity:number,craftingDuration:number,craftingStation:string,ingredients:{itemId:string,quantity:number,legacyExtensions?:unknown}[]}} Recipe */
/** @param {unknown} value @returns {Record<string,unknown>} */
export function extensions(value){return value!==null&&typeof value==="object"&&!Array.isArray(value)?Object.fromEntries(Object.entries(value)):{};}
/** @param {string} outputItemId @param {LegacyRecipe} fields */
export function decodeLegacyRecipe(outputItemId,{output,time,station,ingredients}){
  return {outputItemId,outputQuantity:output,craftingDuration:time,craftingStation:station,
    ingredients:ingredients.map(({id,quantity,...legacyExtensions})=>({itemId:id,quantity,legacyExtensions}))};
}
/** @param {Recipe} recipe */
export function encodeLegacyRecipe(recipe){
  return {output:recipe.outputQuantity,time:recipe.craftingDuration,station:recipe.craftingStation,
    ingredients:recipe.ingredients.map(({itemId,legacyExtensions,...ingredient})=>({...extensions(legacyExtensions),...ingredient,id:itemId}))};
}
