import {decodeLegacyWorkspace,encodeLegacyWorkspace} from "../workspace-codec.js";
import {RevisionConflict} from "../application/workspace-repository.js";

// Initialize once, without overwriting a concurrent migration or existing data.
export async function migrateLegacyWorkspace(repository,readLegacy){
  const current=await repository.read();
  if(current.revision!=="initial")return current;
  const legacy=await readLegacy();
  if(legacy==null)return current;
  try{return await repository.compareAndSwap(decodeLegacyWorkspace(legacy),current.revision);}
  catch(error){
    if(!(error instanceof RevisionConflict))throw error;
    return repository.read();
  }
}

// Each REST request gets its own adapter so the revision belongs to its read.
export function createLegacyStore(repository){
  let revision;
  return {
    async get(){
      const state=await repository.read();
      revision=state.revision;
      return state.workspace==null?null:encodeLegacyWorkspace(state.workspace);
    },
    async put(project){
      if(revision===undefined)throw new Error("Read before writing");
      const state=await repository.compareAndSwap(decodeLegacyWorkspace(project),revision);
      revision=state.revision;
    }
  };
}
