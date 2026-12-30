import {Validator} from "@cfworker/json-schema";
import jsonata from "jsonata";
import {expandRecipeTree,calculateMaterialRequirements,validateRecipeCatalog} from "../domain.js";
const serial=i=>({id:i.id,name:i.name,category:i.category,output:i.output,time:i.time,station:i.station,attributes:i.attributes,ingredients:i.ingredients});
export function baseOutput(project,mode=project.mode){if(mode==="flat")return project.items.map(serial);if(mode==="total")return {id:project.root,requiredMaterials:calculateMaterialRequirements(project.items,project.root)};const convert=n=>({...serial(n.item),quantity:n.quantity,ingredients:n.children.map(convert)});return convert(expandRecipeTree(project.items,project.root));}
export async function generateExportData(project){const errors=validateRecipeCatalog(project.items);if(errors.length)throw Error(errors[0]);const base=baseOutput(project,project.mode==="custom"?"flat":project.mode);if(project.mode!=="custom")return base;const result=await jsonata(project.expression||"$").evaluate(base,{root:project.root});if(result===undefined)throw Error("変換結果がありません");return result;}
export function validateExportData(schema,data){try{const result=new Validator(JSON.parse(schema),"2020-12",false).validate(data);return result.valid?[]:result.errors.map(e=>(e.instanceLocation||"/")+" "+e.error);}catch(e){return [e.message];}}

export {generateExportData as transform,validateExportData as validateSchema};
