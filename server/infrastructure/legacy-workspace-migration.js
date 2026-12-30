import {decodeLegacyWorkspace} from "../workspace-codec.js";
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
