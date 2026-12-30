import {rejectCrossOrigin} from "../access.js";
import {RecipeCatalogService} from "../application/recipe-catalog-service.js";
import {createGraphqlApi} from "./graphql-api.js";
import {migrateLegacyWorkspace} from "../infrastructure/legacy-workspace-migration.js";

export function createWorkspaceApi(repository,readLegacy){
  const graphql=createGraphqlApi(new RecipeCatalogService(repository));
  let initialization;
  return async request=>{
    const blocked=rejectCrossOrigin(request);
    if(blocked)return blocked;
    const path=new URL(request.url).pathname;
    if(path==="/api/health")return Response.json({ok:true,version:1},{headers:{"cache-control":"no-store"}});
    if(path!=="/api/graphql")return Response.json({error:"Not found"},{status:404});
    initialization??=migrateLegacyWorkspace(repository,readLegacy).catch(error=>{initialization=undefined;throw error;});
    await initialization;
    return graphql.fetch(request);
  };
}
