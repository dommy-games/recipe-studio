import {graphData,graphRefs,graphStyle} from "./graph-view.js";
import {encodeLegacyWorkspace,decodeLegacyWorkspace} from "../../server/workspace-codec.js";

// Keep the existing editor model while migrating its transport to GraphQL.
/** @param {import("./generated/graphql").WorkspaceSnapshotFragment} snapshot */
export function toEditorSnapshot({workspace,derived,revision}){
  return {...derived,refs:graphRefs(derived.refs),graph:{nodes:derived.graph.nodes.map(/** @returns {import("./graph-view.js").RecipeFlowNode} */ n=>({...n,type:"recipe",data:graphData(n.data)})),edges:derived.graph.edges.map(e=>({...e,style:graphStyle(e.style)}))},revision,project:encodeLegacyWorkspace(workspace)};
}
/** @param {import("../../server/workspace-codec.js").LegacyWorkspace} project @returns {import("./generated/graphql").WorkspaceInput} */
export function toWorkspaceInput(project){
  return decodeLegacyWorkspace(project);
}
