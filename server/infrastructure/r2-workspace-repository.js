import {RevisionConflict} from "../application/workspace-repository.js";

export class R2WorkspaceRepository {
  constructor(bucket,key="workspace.json"){this.bucket=bucket;this.key=key;}
  async read(){
    const object=await this.bucket.get(this.key);
    return object?{revision:object.etag,workspace:await object.json()}:{revision:"initial",workspace:null};
  }
  async compareAndSwap(workspace,expectedRevision){
    const onlyIf=expectedRevision==="initial"?{etagDoesNotMatch:"*"}:{etagMatches:expectedRevision};
    const body=JSON.stringify(workspace);
    const object=await this.bucket.put(this.key,body,{onlyIf,httpMetadata:{contentType:"application/json"}});
    if(!object)throw new RevisionConflict();
    return {revision:object.etag,workspace:JSON.parse(body)};
  }
}
