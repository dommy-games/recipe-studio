import test from "node:test";
import assert from "node:assert/strict";
import {graphData,graphRefs,graphStyle} from "./graph-view.js";
test("graph boundary validates node data",()=>{
 const data={id:"a",path:"a",parent:null,quantity:1,item:{id:"a",name:"A",category:"material",output:1,ingredients:[]}};
 assert.deepEqual(graphData(data),data);
 assert.throws(()=>graphData({...data,quantity:"1"}));
 assert.throws(()=>graphData({...data,item:{...data.item,ingredients:[{id:"b",quantity:"2"}]}}));
});
test("graph boundary validates refs and style",()=>{
 assert.deepEqual(graphRefs({a:2}),{a:2});
 assert.throws(()=>graphRefs({a:"2"}));
 assert.deepEqual(graphStyle({stroke:"#fff",strokeWidth:2}),{stroke:"#fff",strokeWidth:2});
});
