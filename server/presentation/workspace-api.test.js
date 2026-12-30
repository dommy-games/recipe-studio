import test from "node:test";
import assert from "node:assert/strict";
import {SqliteWorkspaceRepository} from "../infrastructure/sqlite-workspace-repository.js";
import {createWorkspaceApi} from "./workspace-api.js";
import {createSampleWorkspace} from "../domain.js";

test("legacy migration and GraphQL persist SQLite state",async()=>{
  const repository=new SqliteWorkspaceRepository(":memory:");
  const legacy=createSampleWorkspace();
  let reads=0;
  const api=createWorkspaceApi(repository,async()=>{reads++;return legacy;});
  const request=(path,body)=>api(new Request("http://local"+path,body===undefined?{}:{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}));
  try{
    assert.equal((await request("/api/project")).status,404);
    assert.equal((await request("/api/health")).status,200);
    const state=await (await request("/api/graphql",{query:"{ workspace { revision } }"})).json();
    assert.equal(state.errors,undefined);
    const target=legacy.items.find(i=>i.id!==legacy.root).id;
    const updated=await (await request("/api/graphql",{query:"mutation($id:ID!,$rev:String!){selectRootItem(itemId:$id,expectedRevision:$rev){revision}}",variables:{id:target,rev:state.data.workspace.revision}})).json();
    assert.equal(updated.errors,undefined,JSON.stringify(updated));
    assert.equal((await repository.read()).workspace.editorSettings.selectedRootItemId,target);
    const restored=await request("/api/commands",{action:"setRoot",id:legacy.root});
    assert.equal(restored.status,404);
    const final=await (await request("/api/graphql",{query:"{workspace{workspace{editorSettings{selectedRootItemId}}}}"})).json();
    assert.equal(final.data.workspace.workspace.editorSettings.selectedRootItemId,target);
    assert.equal(reads,1);
  }finally{repository.close();}
});
