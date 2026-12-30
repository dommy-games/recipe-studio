import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {createWorkspaceApi} from "./presentation/workspace-api.js";
import {SqliteWorkspaceRepository} from "./infrastructure/sqlite-workspace-repository.js";
import {rejectCrossOrigin} from "./access.js";
import path from "node:path";
const dataFile=process.env.DATA_FILE||"data/project.json";
await mkdir(path.dirname(dataFile),{recursive:true});
const databaseFile=process.env.DATABASE_FILE||path.join(path.dirname(dataFile),"workspace.sqlite");
await mkdir(path.dirname(databaseFile),{recursive:true});
const api=createWorkspaceApi(new SqliteWorkspaceRepository(databaseFile),async()=>{try{return JSON.parse(await readFile(dataFile,"utf8"))}catch(e){if(e.code==="ENOENT")return null;throw e}});
createServer(async(req,res)=>{try{const url=new URL(req.url,"http://"+(req.headers.host||"localhost"));if(url.pathname.startsWith("/api/")){const body=req.method==="GET"?undefined:await new Promise((resolve,reject)=>{const chunks=[];req.on("data",c=>chunks.push(c));req.on("end",()=>resolve(Buffer.concat(chunks)));req.on("error",reject)});const request=new Request(url,{method:req.method,headers:req.headers,body});const r=rejectCrossOrigin(request)||await api(request);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));return}
const file=url.pathname==="/"?"/index.html":url.pathname;const root=path.resolve("dist/client");const target=path.resolve(root,"."+file);if(!target.startsWith(root+path.sep)){res.writeHead(403);res.end();return}const content=await readFile(target),ext=path.extname(target);res.writeHead(200,{"content-type":ext===".js"?"text/javascript":ext===".css"?"text/css":"text/html"});res.end(content)}catch(e){res.writeHead(404);res.end(String(e))}}).listen(process.env.PORT||3000,process.env.HOST||"127.0.0.1",()=>console.log("Recipe Studio API: http://localhost:"+(process.env.PORT||3000)));
