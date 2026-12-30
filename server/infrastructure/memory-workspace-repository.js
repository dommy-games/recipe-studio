import {RevisionConflict} from "../application/workspace-repository.js";
export class MemoryWorkspaceRepository {
  constructor(workspace=null){this.state={workspace:structuredClone(workspace),revision:"initial"};}
  async read(){return structuredClone(this.state);}
  async compareAndSwap(workspace,expectedRevision){
    if(this.state.revision!==expectedRevision)throw new RevisionConflict();
    this.state={workspace:structuredClone(workspace),revision:crypto.randomUUID()};
    return structuredClone(this.state);
  }
}

