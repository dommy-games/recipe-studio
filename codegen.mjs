import {typeDefs} from "./server/presentation/graphql-api.js";
export default {
  schema:typeDefs,
  documents:["src/graphql/*.graphql"],
  generates:{"src/graphql/generated/":{preset:"client",config:{scalars:{JSON:{input:"unknown",output:"unknown"}},strictScalars:true}}}
};
