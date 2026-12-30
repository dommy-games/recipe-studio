// The hosted owner-only Site supplies authentication at its dispatch boundary.
// Reject browser cross-origin mutations as defense-in-depth; authorized clients
// without an Origin (e.g. CLI/MCP) can still call the same API.
export function rejectCrossOrigin(request){
 if(["GET","HEAD","OPTIONS"].includes(request.method))return null;
 const origin=request.headers.get("origin");
 const crossSite=request.headers.get("sec-fetch-site")==="cross-site";
 if(crossSite||(origin&&origin!==new URL(request.url).origin)){
  return Response.json({error:"Cross-origin mutation is not allowed"},{status:403});
 }
 return null;
}
