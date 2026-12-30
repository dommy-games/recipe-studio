import {decodeLegacyWorkspace,encodeLegacyWorkspace} from "./workspace-codec.js";
import {createSampleWorkspace} from "./domain.js";
import {catalogOperations} from "./catalog-operations.js";

import {RevisionConflict} from "./infrastructure/memory-workspace-repository.js";
export {RevisionConflict,MemoryWorkspaceRepository} from "./infrastructure/memory-workspace-repository.js";

export class RecipeCatalogService {
  constructor(repository){this.repository=repository;}
  async read(){
    const state=await this.repository.read();
    return {...state,workspace:state.workspace??decodeLegacyWorkspace(createSampleWorkspace())};
  }
  async #change(operation,args,expectedRevision){
    const state=await this.read();
    if(state.revision!==expectedRevision)throw new RevisionConflict();
    const next=decodeLegacyWorkspace(operation(encodeLegacyWorkspace(state.workspace),args));
    return this.repository.compareAndSwap(next,expectedRevision);
  }
  replaceWorkspace(args,expectedRevision){return this.#change(catalogOperations.replace,{project:encodeLegacyWorkspace(args.workspace)},expectedRevision);}
  setRoot(args,expectedRevision){return this.#change(catalogOperations.setRoot,args,expectedRevision);}
  addItem(args,expectedRevision){return this.#change(catalogOperations.addItem,args,expectedRevision);}
  updateItem(args,expectedRevision){return this.#change(catalogOperations.updateItem,args,expectedRevision);}
  addIngredient(args,expectedRevision){return this.#change(catalogOperations.addIngredient,args,expectedRevision);}
  setQuantity(args,expectedRevision){return this.#change(catalogOperations.setQuantity,args,expectedRevision);}
  removeIngredient(args,expectedRevision){return this.#change(catalogOperations.removeIngredient,args,expectedRevision);}
  deleteItem(args,expectedRevision){return this.#change(catalogOperations.deleteItem,args,expectedRevision);}
  bulkSetCategory(args,expectedRevision){return this.#change(catalogOperations.bulkSetCategory,args,expectedRevision);}
  bulkDeleteItems(args,expectedRevision){return this.#change(catalogOperations.bulkDeleteItems,args,expectedRevision);}
  configureExport(args,expectedRevision){return this.#change(catalogOperations.configureExport,args,expectedRevision);}
}
