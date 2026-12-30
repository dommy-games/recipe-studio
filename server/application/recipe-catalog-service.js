import {decodeLegacyWorkspace} from "../workspace-codec.js";
import {createSampleWorkspace} from "../domain.js";
import {workspaceOperations} from "../domain/workspace-operations.js";

import {RevisionConflict} from "./workspace-repository.js";
export {RevisionConflict} from "./workspace-repository.js";

export class RecipeCatalogService {
  constructor(repository){this.repository=repository;}
  async read(){
    const state=await this.repository.read();
    return {...state,workspace:state.workspace??decodeLegacyWorkspace(createSampleWorkspace())};
  }
  async #change(operation,args,expectedRevision){
    const state=await this.read();
    if(state.revision!==expectedRevision)throw new RevisionConflict();
    const next=operation(state.workspace,args);
    return this.repository.compareAndSwap(next,expectedRevision);
  }
  replaceWorkspace(args,expectedRevision){return this.#change(workspaceOperations.replaceWorkspace,args,expectedRevision);}
  selectRootItem(args,expectedRevision){return this.#change(workspaceOperations.selectRootItem,args,expectedRevision);}
  createItem(args,expectedRevision){return this.#change(workspaceOperations.createItem,args,expectedRevision);}
  updateItem(args,expectedRevision){return this.#change(workspaceOperations.updateItem,args,expectedRevision);}
  addIngredient(args,expectedRevision){return this.#change(workspaceOperations.addIngredient,args,expectedRevision);}
  updateIngredientQuantity(args,expectedRevision){return this.#change(workspaceOperations.updateIngredientQuantity,args,expectedRevision);}
  removeIngredient(args,expectedRevision){return this.#change(workspaceOperations.removeIngredient,args,expectedRevision);}
  deleteItem(args,expectedRevision){return this.#change(workspaceOperations.deleteItem,args,expectedRevision);}
  updateItemCategories(args,expectedRevision){return this.#change(workspaceOperations.updateItemCategories,args,expectedRevision);}
  deleteItems(args,expectedRevision){return this.#change(workspaceOperations.deleteItems,args,expectedRevision);}
  updateExportSettings(args,expectedRevision){return this.#change(workspaceOperations.updateExportSettings,args,expectedRevision);}
}
