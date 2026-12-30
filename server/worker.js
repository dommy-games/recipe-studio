import {createApi} from "./api.js";
import assets from "./assets.generated.js";
const stores=new WeakMap();
let memory=null;
export default {async fetch(req,env){const path=new URL(req.url).pathname;if(path.startsWith("/api/")){let api=stores.get(env);if(!api){const bucket=env.BUCKET;api=createApi(bucket?{async get(){const f=await bucket.get("recipe-project.json");return f?f.json():null},async put(p){await bucket.put("recipe-project.json",JSON.stringify(p),{httpMetadata:{contentType:"application/json"}})}}:{async get(){return memory},async put(p){memory=p}});stores.set(env,api)}return api(req)}const asset=assets[path]||assets["/index.html"];return new Response(asset.body,{headers:{"content-type":asset.type,"cache-control":path.startsWith("/assets/")?"public,max-age=31536000,immutable":"no-cache"}})}};
