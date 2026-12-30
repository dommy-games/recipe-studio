import {seed} from "./domain.js";
import {projectOperations} from "./project-operations.js";

export class RevisionConflict extends Error {
  constructor(){super("Project revision conflict");this.code="REVISION_CONFLICT";}
}

// Repository contract: read() returns {project, revision}; compareAndSwap()
// atomically saves only when the expected revision still matches.
export class MemoryProjectRepository {
  constructor(project=null){this.state={project:structuredClone(project),revision:"initial"};}
  async read(){return structuredClone(this.state);}
  async compareAndSwap(project,expectedRevision){
    if(this.state.revision!==expectedRevision)throw new RevisionConflict();
    this.state={project:structuredClone(project),revision:crypto.randomUUID()};
    return structuredClone(this.state);
  }
}

export class ProjectService {
  constructor(repository){this.repository=repository;}
  async read(){
    const state=await this.repository.read();
    return {...state,project:state.project??seed()};
  }
  async #change(operation,args,expectedRevision){
    const state=await this.read();
    if(state.revision!==expectedRevision)throw new RevisionConflict();
    const next=operation(state.project,args);
    return this.repository.compareAndSwap(next,expectedRevision);
  }
  replace(args,expectedRevision){return this.#change(projectOperations.replace,args,expectedRevision);}
  setRoot(args,expectedRevision){return this.#change(projectOperations.setRoot,args,expectedRevision);}
  addItem(args,expectedRevision){return this.#change(projectOperations.addItem,args,expectedRevision);}
  updateItem(args,expectedRevision){return this.#change(projectOperations.updateItem,args,expectedRevision);}
  addIngredient(args,expectedRevision){return this.#change(projectOperations.addIngredient,args,expectedRevision);}
  setQuantity(args,expectedRevision){return this.#change(projectOperations.setQuantity,args,expectedRevision);}
  removeIngredient(args,expectedRevision){return this.#change(projectOperations.removeIngredient,args,expectedRevision);}
  deleteItem(args,expectedRevision){return this.#change(projectOperations.deleteItem,args,expectedRevision);}
  bulkSetCategory(args,expectedRevision){return this.#change(projectOperations.bulkSetCategory,args,expectedRevision);}
  bulkDeleteItems(args,expectedRevision){return this.#change(projectOperations.bulkDeleteItems,args,expectedRevision);}
  configureExport(args,expectedRevision){return this.#change(projectOperations.configureExport,args,expectedRevision);}
}
