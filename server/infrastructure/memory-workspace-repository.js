export class RevisionConflict extends Error {
  constructor(){super("Workspace revision conflict");this.code="REVISION_CONFLICT";}
}

// Repository contract: read() returns {workspace, revision}; compareAndSwap()
// atomically saves only when the expected revision still matches.
export class MemoryWorkspaceRepository {
  constructor(workspace=null){this.state={workspace:structuredClone(workspace),revision:"initial"};}
  async read(){return structuredClone(this.state);}
  async compareAndSwap(workspace,expectedRevision){
    if(this.state.revision!==expectedRevision)throw new RevisionConflict();
    this.state={workspace:structuredClone(workspace),revision:crypto.randomUUID()};
    return structuredClone(this.state);
  }
}

