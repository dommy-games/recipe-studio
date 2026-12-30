import {createClient,cacheExchange,fetchExchange} from "urql";

// Workspace revisions are authoritative on the server; avoid stale cached reads.
export const graphqlClient=createClient({
  url:"/api/graphql",
  exchanges:[cacheExchange,fetchExchange],
  requestPolicy:"network-only"
});
