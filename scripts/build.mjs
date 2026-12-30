import {readdirSync,readFileSync,writeFileSync,mkdirSync,copyFileSync,rmSync,existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
import path from "node:path";
rmSync("dist",{recursive:true,force:true});
execFileSync("node",["node_modules/vite/bin/vite.js","build","--outDir","dist/client"],{stdio:"inherit"});
const assets={};
function walk(dir){for(const f of readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,f.name);if(f.isDirectory())walk(p);else{const ext=path.extname(f.name);assets["/"+path.relative("dist/client",p)]={body:readFileSync(p,"utf8"),type:ext===".js"?"text/javascript; charset=utf-8":ext===".css"?"text/css; charset=utf-8":"text/html; charset=utf-8"}}}}
walk("dist/client");
writeFileSync("server/assets.generated.js","export default "+JSON.stringify(assets));
mkdirSync("dist/server",{recursive:true});
execFileSync("node_modules/esbuild/bin/esbuild",["server/worker.js","--bundle","--platform=browser","--format=esm","--outfile=dist/server/index.js"],{stdio:"inherit"});
mkdirSync("dist/.openai",{recursive:true});if(existsSync(".openai/hosting.json"))copyFileSync(".openai/hosting.json","dist/.openai/hosting.json");
