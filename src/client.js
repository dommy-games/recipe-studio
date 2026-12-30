import {graphqlClient} from "./graphql/client.js";
import * as docs from "./graphql/generated/graphql";
import {toEditorSnapshot} from "./graphql/workspace-view.js";

/** @type {import("../server/workspace-codec.js").LegacyWorkspace} */
export const emptyProject={version:1,root:"",items:[],schema:"{}",expression:"$",mode:"flat"};

export async function getProject(){
  const response=await graphqlClient.query(docs.GetWorkspaceDocument,{}).toPromise();
  if(response.error)throw response.error;
  if(!response.data)throw Error("Missing workspace response");
  return toEditorSnapshot(response.data.workspace);
}
/**
 * @template {Record<string,import("./graphql/generated/graphql").WorkspaceSnapshotFragment>} T
 * @template {{expectedRevision:string}} V
 * @param {import("@graphql-typed-document-node/core").TypedDocumentNode<T,V>} document
 * @param {V} variables
 */
export async function mutate(document,variables){
  const response=await graphqlClient.mutation(document,variables).toPromise();
  if(response.error)throw response.error;
  if(!response.data)throw Error("Missing mutation response");
  return toEditorSnapshot(Object.values(response.data)[0]);
}

// Bind generated variable types before operations enter the editor queue.
/** @param {Omit<import("./graphql/generated/graphql").ReplaceWorkspaceMutationVariables,"expectedRevision">} variables */
export function replaceWorkspace(variables){return (/** @type {string} */ revision)=>mutate(docs.ReplaceWorkspaceDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").CreateItemMutationVariables,"expectedRevision">} variables */
export function createItem(variables){return (/** @type {string} */ revision)=>mutate(docs.CreateItemDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").UpdateItemMutationVariables,"expectedRevision">} variables */
export function updateItem(variables){return (/** @type {string} */ revision)=>mutate(docs.UpdateItemDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").UpdateExportSettingsMutationVariables,"expectedRevision">} variables */
export function updateExportSettings(variables){return (/** @type {string} */ revision)=>mutate(docs.UpdateExportSettingsDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").SelectRootItemMutationVariables,"expectedRevision">} variables */
export function selectRootItem(variables){return (/** @type {string} */ revision)=>mutate(docs.SelectRootItemDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").AddIngredientMutationVariables,"expectedRevision">} variables */
export function addIngredient(variables){return (/** @type {string} */ revision)=>mutate(docs.AddIngredientDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").UpdateIngredientQuantityMutationVariables,"expectedRevision">} variables */
export function updateIngredientQuantity(variables){return (/** @type {string} */ revision)=>mutate(docs.UpdateIngredientQuantityDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").RemoveIngredientMutationVariables,"expectedRevision">} variables */
export function removeIngredient(variables){return (/** @type {string} */ revision)=>mutate(docs.RemoveIngredientDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").DeleteItemMutationVariables,"expectedRevision">} variables */
export function deleteItem(variables){return (/** @type {string} */ revision)=>mutate(docs.DeleteItemDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").DeleteItemsMutationVariables,"expectedRevision">} variables */
export function deleteItems(variables){return (/** @type {string} */ revision)=>mutate(docs.DeleteItemsDocument,{...variables,expectedRevision:revision});}
/** @param {Omit<import("./graphql/generated/graphql").UpdateItemCategoriesMutationVariables,"expectedRevision">} variables */
export function updateItemCategories(variables){return (/** @type {string} */ revision)=>mutate(docs.UpdateItemCategoriesDocument,{...variables,expectedRevision:revision});}
