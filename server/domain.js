// Compatibility facade while existing clients migrate to domain modules.
export {createItem,createItem as makeItem} from "./domain/item.js";
export {indexItemsById,indexItemsById as mapItems,hasDependencyPath,hasDependencyPath as reaches,validateRecipeCatalog,validateRecipeCatalog as validate,addIngredient} from "./domain/recipe-catalog.js";
export {expandRecipeTree,expandRecipeTree as tree} from "./domain/recipe-tree.js";
export {calculateMaterialRequirements,calculateMaterialRequirements as aggregate} from "./domain/material-requirements.js";
export {defaultSchema,createSampleWorkspace,createSampleWorkspace as seed,normalizeWorkspace,normalizeWorkspace as normalize} from "./domain/workspace.js";
