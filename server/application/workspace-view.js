import {validateRecipeCatalog,calculateMaterialRequirements} from "../domain.js";
import {transform,validateSchema} from "./export-service.js";
import {layout} from "../presentation/recipe-graph-layout.js";

export async function snapshot(project){
  let output=null,outputError="",graph={nodes:[],edges:[]},totals=[];
  const errors=validateRecipeCatalog(project.items),refs={};
  for(const item of project.items)for(const ingredient of item.ingredients)refs[ingredient.id]=(refs[ingredient.id]||0)+1;
  try{graph=layout(project.items,project.root,new Set());totals=calculateMaterialRequirements(project.items,project.root)}catch(error){errors.push(error.message)}
  try{output=await transform(project)}catch(error){outputError=error.message}
  return {project,graph,totals,refs,errors,output,outputError,schemaErrors:output===null?[]:validateSchema(project.schema,output)};
}
