import {createApi} from "../api.js";
import {rejectCrossOrigin} from "../access.js";
import {RecipeCatalogService} from "../application/recipe-catalog-service.js";
import {createGraphqlApi} from "./graphql-api.js";
import {createLegacyStore,migrateLegacyWorkspace} from "../infrastructure/legacy-workspace-migration.js";

export function createWorkspaceApi(repository,readLegacy){
  const graphql=createGraphqlApi(new RecipeCatalogService(repository));
  let initialization;
  return async request=>{
    const blocked=rejectCrossOrigin(request);
    if(blocked)return blocked;
    initialization??=migrateLegacyWorkspace(repository,readLegacy).catch(error=>{initialization=undefined;throw error;});
    await initialization;
    if(new URL(request.url).pathname==="/api/graphql")return graphql.fetch(request);
    return createApi(createLegacyStore(repository))(request);
  };
}
