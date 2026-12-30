import test from "node:test";
import assert from "node:assert/strict";
import {rejectCrossOrigin} from "./access.js";
const request=(headers={},method="POST")=>new Request("https://studio.example/api/commands",{method,headers});
test("reject cross-origin write requests",()=>{
 assert.equal(rejectCrossOrigin(request({origin:"https://other.example"})).status,403);
 assert.equal(rejectCrossOrigin(request({"sec-fetch-site":"cross-site"})).status,403);
});
test("allow same-origin and service clients; retain read access semantics",()=>{
 assert.equal(rejectCrossOrigin(request({origin:"https://studio.example"})),null);
 assert.equal(rejectCrossOrigin(request()),null);
 assert.equal(rejectCrossOrigin(request({origin:"https://other.example"},"GET")),null);
});
