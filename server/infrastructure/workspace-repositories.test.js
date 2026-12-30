import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {SqliteWorkspaceRepository} from "./sqlite-workspace-repository.js";
import {R2WorkspaceRepository} from "./r2-workspace-repository.js";
import {RevisionConflict} from "../application/workspace-repository.js";

async function check(a,b){
  assert.deepEqual(await a.read(),{revision:"initial",workspace:null});
  const first=await a.compareAndSwap({value:1},"initial");
  assert.deepEqual(await b.read(),first);
  await assert.rejects(b.compareAndSwap({value:2},"initial"),RevisionConflict);
  const results=await Promise.allSettled([a.compareAndSwap({value:3},first.revision),b.compareAndSwap({value:4},first.revision)]);
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1);
  assert.ok(results.find(r=>r.status==="rejected").reason instanceof RevisionConflict);
  assert.deepEqual(await a.read(),results.find(r=>r.status==="fulfilled").value);
}
test("SQLite persists and rejects competing writers across connections",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"recipe-sqlite-"));
  const file=join(dir,"workspace.db");
  const a=new SqliteWorkspaceRepository(file),b=new SqliteWorkspaceRepository(file);
  try{
    await check(a,b);
    const expected=await a.read();
    const reopened=new SqliteWorkspaceRepository(file);
    try{assert.deepEqual(await reopened.read(),expected);}finally{reopened.close();}
  }finally{a.close();b.close();await rm(dir,{recursive:true,force:true});}
});
test("R2 repository uses conditional writes (simulated bucket)",async()=>{
  let stored;
  const bucket={
    async get(){return stored?{etag:stored.etag,json:async()=>JSON.parse(stored.body)}:null;},
    async put(key,body,{onlyIf}){
      if(onlyIf.etagDoesNotMatch==="*"&&stored)return null;
      if(onlyIf.etagMatches!==undefined&&stored?.etag!==onlyIf.etagMatches)return null;
      stored={etag:crypto.randomUUID(),body};
      return {etag:stored.etag};
    }
  };
  await check(new R2WorkspaceRepository(bucket),new R2WorkspaceRepository(bucket));
});
