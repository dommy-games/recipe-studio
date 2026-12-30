import test from "node:test";
import assert from "node:assert/strict";
import {ProjectService,MemoryProjectRepository} from "./project-service.js";
import {aggregate} from "./domain.js";

test("service updates quantity and rejects stale revisions",async()=>{
  const service=new ProjectService(new MemoryProjectRepository());
  const initial=await service.read();
  const updated=await service.setQuantity({parent:"steel_sword",child:"steel_ingot",quantity:4},initial.revision);
  assert.notEqual(updated.revision,initial.revision);
  assert.equal(aggregate(updated.project.items,updated.project.root).find(x=>x.id==="iron_ore").quantity,8);
  await assert.rejects(service.setRoot({id:"wood"},initial.revision),{code:"REVISION_CONFLICT"});
  assert.equal((await service.read()).project.root,"steel_sword");
});

test("concurrent writers cannot both commit",async()=>{
  const service=new ProjectService(new MemoryProjectRepository());
  const {revision}=await service.read();
  const results=await Promise.allSettled([service.setRoot({id:"wood"},revision),service.setRoot({id:"coal"},revision)]);
  assert.equal(results.filter(x=>x.status==="fulfilled").length,1);
  assert.equal(results.find(x=>x.status==="rejected").reason.code,"REVISION_CONFLICT");
});

test("invalid domain operation leaves revision unchanged",async()=>{
  const service=new ProjectService(new MemoryProjectRepository());
  const {revision}=await service.read();
  await assert.rejects(service.addIngredient({parent:"iron_ore",child:"steel_sword",quantity:1},revision));
  assert.equal((await service.read()).revision,revision);
});
