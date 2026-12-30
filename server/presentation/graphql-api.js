import {createSchema, createYoga} from "graphql-yoga";
import {GraphQLScalarType, valueFromASTUntyped, GraphQLError} from "graphql";
import {RevisionConflict} from "../application/workspace-repository.js";
import {snapshot} from "../application/workspace-view.js";
import {encodeLegacyWorkspace} from "../workspace-codec.js";

export const typeDefs = `
scalar JSON
type Query { workspace: WorkspaceState! }
type WorkspaceState { revision: String!, workspace: Workspace!, derived: WorkspaceDerived! }
type WorkspaceDerived { graph: RecipeGraph!, totals: [MaterialRequirement!]!, refs: JSON!, errors: [String!]!, output: JSON, outputError: String!, schemaErrors: [String!]! }
type MaterialRequirement { id: ID!, name: String!, quantity: Float! }
type RecipeGraph { nodes: [RecipeGraphNode!]!, edges: [RecipeGraphEdge!]! }
type GraphPosition { x: Float!, y: Float! }
type RecipeGraphNode { id: ID!, type: String!, position: GraphPosition!, data: JSON!, draggable: Boolean! }
type RecipeGraphEdge { id: ID!, source: ID!, target: ID!, type: String!, style: JSON! }
type Workspace { formatVersion: Int!, catalog: RecipeCatalog!, editorSettings: EditorSettings!, exportSettings: ExportSettings!, legacyExtensions: JSON }
type RecipeCatalog { items: [Item!]! }
type Item { id: ID!, name: String!, category: String!, icon: String, description: String, customAttributes: JSON, legacyExtensions: JSON, recipe: Recipe! }
type Recipe { outputItemId: ID!, outputQuantity: Float!, craftingDuration: Float!, craftingStation: String!, ingredients: [Ingredient!]! }
type Ingredient { itemId: ID!, quantity: Float!, legacyExtensions: JSON }
type EditorSettings { selectedRootItemId: ID! }
type ExportSettings { outputSchema: JSON, jsonataExpression: String, exportMode: String! }
input IngredientInput { itemId: ID!, quantity: Float!, legacyExtensions: JSON }
input RecipeInput { outputItemId: ID!, outputQuantity: Float!, craftingDuration: Float!, craftingStation: String!, ingredients: [IngredientInput!]! }
input RecipePatch { outputQuantity: Float, craftingDuration: Float, craftingStation: String }
input ItemInput { id: ID!, name: String!, category: String, icon: String, description: String, customAttributes: JSON, legacyExtensions: JSON, recipe: RecipeInput }
input ItemPatch { name: String, category: String, icon: String, description: String, customAttributes: JSON, legacyExtensions: JSON, recipe: RecipePatch }
input CatalogInput { items: [ItemInput!]! }
input EditorSettingsInput { selectedRootItemId: ID! }
input ExportSettingsInput { outputSchema: JSON, jsonataExpression: String, exportMode: String! }
input WorkspaceInput { formatVersion: Int!, catalog: CatalogInput!, editorSettings: EditorSettingsInput!, exportSettings: ExportSettingsInput!, legacyExtensions: JSON }
type Mutation {
  replaceWorkspace(workspace: WorkspaceInput!, expectedRevision: String!): WorkspaceState!
  createItem(item: ItemInput!, outputItemId: ID, quantity: Float! = 1, preserveRoot: Boolean! = false, expectedRevision: String!): WorkspaceState!
  updateItem(itemId: ID!, patch: ItemPatch!, expectedRevision: String!): WorkspaceState!
  updateExportSettings(outputSchema: JSON, jsonataExpression: String, exportMode: String, expectedRevision: String!): WorkspaceState!
  selectRootItem(itemId: ID!, expectedRevision: String!): WorkspaceState!
  addIngredient(outputItemId: ID!, ingredientItemId: ID!, quantity: Float! = 1, expectedRevision: String!): WorkspaceState!
  updateIngredientQuantity(outputItemId: ID!, ingredientItemId: ID!, quantity: Float!, expectedRevision: String!): WorkspaceState!
  removeIngredient(outputItemId: ID!, ingredientItemId: ID!, expectedRevision: String!): WorkspaceState!
  deleteItem(itemId: ID!, expectedRevision: String!): WorkspaceState!
  deleteItems(itemIds: [ID!]!, expectedRevision: String!): WorkspaceState!
  updateItemCategories(itemIds: [ID!]!, category: String!, expectedRevision: String!): WorkspaceState!
}
`;
const JSONScalar = new GraphQLScalarType({name:"JSON",serialize:v=>v,parseValue:v=>v,parseLiteral:(node,variables)=>valueFromASTUntyped(node,variables)});
export function createGraphqlApi(service){
  const mutate = name => async (_, {expectedRevision,...args}) => {
    try { return await service[name](args,expectedRevision); }
    catch(error){ if(error instanceof RevisionConflict) throw new GraphQLError("Workspace revision conflict",{extensions:{code:"REVISION_CONFLICT"}}); throw error; }
  };
  const operations=["replaceWorkspace","createItem","updateItem","updateExportSettings","selectRootItem","addIngredient","updateIngredientQuantity","removeIngredient","deleteItem","deleteItems","updateItemCategories"];
  return createYoga({graphqlEndpoint:"/api/graphql",schema:createSchema({typeDefs,resolvers:{JSON:JSONScalar,Item:{legacyExtensions:({id,name,category,icon,description,customAttributes,recipe,legacyExtensions,...extra})=>({...extra,...legacyExtensions})},Ingredient:{legacyExtensions:({itemId,quantity,legacyExtensions,...extra})=>({...extra,...legacyExtensions})},WorkspaceState:{derived:state=>snapshot(encodeLegacyWorkspace(state.workspace))},Query:{workspace:()=>service.read()},Mutation:Object.fromEntries(operations.map(name=>[name,mutate(name)]))}})});
}
