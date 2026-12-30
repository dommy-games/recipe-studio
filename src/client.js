import {graphqlClient} from "./graphql/client.js";
import * as docs from "./graphql/generated/graphql";
import {toEditorSnapshot,toWorkspaceInput} from "./graphql/workspace-view.js";

export const emptyProject={version:1,root:"",items:[],schema:"{}",expression:"$",mode:"flat"};
function result(response,key){
  if(response.error)throw response.error;
  return toEditorSnapshot(response.data[key]);
}
export async function getProject(){
  return result(await graphqlClient.query(docs.GetWorkspaceDocument,{}).toPromise(),"workspace");
}
export async function command(cmd,expectedRevision){
  const {action,id,parent,child,quantity,ids,category,patch,item,project,preserveRoot}=cmd;
  let key,document,variables;
  switch(action){
    case "replace": key="replaceWorkspace"; document=docs.ReplaceWorkspaceDocument; variables={workspace:toWorkspaceInput(project)}; break;
    case "setRoot": key="selectRootItem"; document=docs.SelectRootItemDocument; variables={itemId:id}; break;
    case "addItem": {
      const {attributes,output,time,station,ingredients,...fields}=item;
      const input={...fields,customAttributes:attributes};
      if(output!==undefined||time!==undefined||station!==undefined||ingredients!==undefined)input.recipe={outputItemId:item.id,outputQuantity:output??1,craftingDuration:time??0,craftingStation:station??"",ingredients:(ingredients??[]).map(({id,quantity,...legacyExtensions})=>({itemId:id,quantity,legacyExtensions}))};
      key="createItem"; document=docs.CreateItemDocument; variables={item:input,outputItemId:parent,quantity,preserveRoot}; break;
    }
    case "updateItem": {
      const {output,time,station,attributes,...fields}=patch;
      const recipe={outputQuantity:output,craftingDuration:time,craftingStation:station};
      key="updateItem"; document=docs.UpdateItemDocument; variables={itemId:id,patch:{...fields,customAttributes:attributes,recipe}}; break;
    }
    case "addIngredient": key="addIngredient"; document=docs.AddIngredientDocument; variables={outputItemId:parent,ingredientItemId:child,quantity}; break;
    case "setQuantity": key="updateIngredientQuantity"; document=docs.UpdateIngredientQuantityDocument; variables={outputItemId:parent,ingredientItemId:child,quantity}; break;
    case "removeIngredient": key="removeIngredient"; document=docs.RemoveIngredientDocument; variables={outputItemId:parent,ingredientItemId:child}; break;
    case "deleteItem": key="deleteItem"; document=docs.DeleteItemDocument; variables={itemId:id}; break;
    case "bulkDeleteItems": key="deleteItems"; document=docs.DeleteItemsDocument; variables={itemIds:ids}; break;
    case "bulkSetCategory": key="updateItemCategories"; document=docs.UpdateItemCategoriesDocument; variables={itemIds:ids,category}; break;
    case "configureExport": key="updateExportSettings"; document=docs.UpdateExportSettingsDocument; variables={outputSchema:cmd.schema,jsonataExpression:cmd.expression,exportMode:cmd.mode}; break;
    default: throw Error("Unknown editor operation: "+action);
  }
  return result(await graphqlClient.mutation(document,{...variables,expectedRevision}).toPromise(),key);
}
