import test from "node:test";
import assert from "node:assert/strict";
import {itemDraft,itemCommand,matchesItem} from "./item-fields.js";

const sample={id:"steel_sword",name:"鋼鉄の剣",category:"product",icon:"sword",description:"片手剣",attributes:{power:3},ingredients:[{id:"steel",quantity:4}]};
test("master editor builds a targeted API command, never overwriting recipe fields",()=>{
 const draft={...itemDraft(sample),id:"tampered",name:" 新しい剣 "};
 const cmd=itemCommand(draft,sample,[sample]);
 assert.equal(cmd.id,sample.id);
 assert.equal(cmd.patch.name,"新しい剣");
 assert.deepEqual(cmd.patch.attributes,{power:3});
 assert.equal("ingredients" in cmd.patch,false);
 assert.equal("id" in cmd.patch,false);
 assert.throws(()=>itemCommand({...draft,attributes:"[]"},sample,[sample]),/JSONオブジェクト/);
 assert.throws(()=>itemCommand({...draft,attributes:"{invalid"},sample,[sample]),/JSON形式/);
});
test("create validates unique ID and requests preserving the existing root",()=>{
 const draft={...itemDraft(null),id:"new_ore",name:"鉱石"};
 assert.equal(itemCommand(draft,null,[sample]).preserveRoot,true);
 assert.throws(()=>itemCommand({...draft,id:sample.id},null,[sample]),/一意/);
 assert.throws(()=>itemCommand({...draft,id:"空 白"},null,[sample]),/一意/);
});
test("master search supports ID, name, description and category with multiple terms",()=>{
 assert.equal(matchesItem(sample,"STEEL 剣"),true);
 assert.equal(matchesItem(sample,"完成品 片手"),true);
 assert.equal(matchesItem(sample,"鋼鉄 木材"),false);
 assert.equal(matchesItem(sample,"  "),true);
});
