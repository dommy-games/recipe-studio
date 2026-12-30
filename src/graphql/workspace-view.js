import {encodeLegacyWorkspace,decodeLegacyWorkspace} from "../../server/workspace-codec.js";

// Keep the existing editor model while migrating its transport to GraphQL.
export function toEditorSnapshot({workspace,derived,revision}){
  return {...derived,revision,project:encodeLegacyWorkspace(workspace)};
}
export function toWorkspaceInput(project){
  return decodeLegacyWorkspace(project);
}
