import test from "node:test";
import assert from "node:assert/strict";
import { Window } from "happy-dom";
import {readFileSync} from "node:fs";
import { createServer } from "vite";
import { createElement, act } from "react";
import {createGraphqlApi} from "../server/presentation/graphql-api.js";
import {RecipeCatalogService} from "../server/application/recipe-catalog-service.js";
import {MemoryWorkspaceRepository} from "../server/infrastructure/memory-workspace-repository.js";

test("actual App transitions master → recipe → master → recipe",async()=>{
  const window=new Window({url:"http://recipe-studio.test/"});
  // Happy DOM does not calculate layout. Supply deterministic geometry and
  // ResizeObserver delivery to exercise React Flow's measurement lifecycle.
  let viewportSize=0;
  const dimensions=element=>element.classList.contains("react-flow__node")?[176,90]:element.classList.contains("react-flow__handle")?[8,8]:[viewportSize,viewportSize?480:0];
  for(const [key,index] of [["offsetWidth",0],["offsetHeight",1],["clientWidth",0],["clientHeight",1]]){
    Object.defineProperty(window.HTMLElement.prototype,key,{get(){return dimensions(this)[index]},configurable:true});
  }
  class TestResizeObserver {
    targets=new Set();
    constructor(callback){this.callback=callback}
    observe(target){this.targets.add(target);queueMicrotask(()=>{if(this.targets.has(target))this.callback([{target}])})}
    unobserve(target){this.targets.delete(target)}
    disconnect(){this.targets.clear()}
  }
  const style=window.document.createElement("style");
  style.textContent=readFileSync(new URL("../node_modules/@xyflow/react/dist/style.css",import.meta.url),"utf8");
  window.document.head.appendChild(style);
  const globals={window,document:window.document,navigator:window.navigator,localStorage:window.localStorage,HTMLElement:window.HTMLElement,Element:window.Element,Node:window.Node,SVGElement:window.SVGElement,MouseEvent:window.MouseEvent,Event:window.Event,ResizeObserver:TestResizeObserver,MutationObserver:window.MutationObserver,DOMMatrixReadOnly:window.DOMMatrixReadOnly,getComputedStyle:window.getComputedStyle.bind(window),requestAnimationFrame:window.requestAnimationFrame.bind(window),cancelAnimationFrame:window.cancelAnimationFrame.bind(window),IS_REACT_ACT_ENVIRONMENT:true};
  const previous=new Map(Object.keys(globals).map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  for(const [k,v] of Object.entries(globals))Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
  const service=new RecipeCatalogService(new MemoryWorkspaceRepository());
  const api=createGraphqlApi(service);
  const oldFetch=globalThis.fetch;
  globalThis.fetch=(path,options)=>api.fetch(new Request(new URL(path,window.location.href),options));
  const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,ws:false,hmr:false,watch:null},appType:"custom"});
  let root;
  try {
    const { App, StartupBoundary }=await vite.ssrLoadModule("/src/app.jsx");
    const { createRoot }=await import("react-dom/client");
    const mount=window.document.createElement("div");window.document.body.appendChild(mount);
    root=createRoot(mount);
    await act(async()=>{root.render(createElement(StartupBoundary,null,createElement(App)))});
    await act(async()=>{await new Promise(r=>setTimeout(r,120))});
    const nav=(label)=>[...mount.querySelectorAll("nav button")].find(b=>b.textContent.trim()===label);
    assert.ok(mount.querySelector('[aria-label="アイテムマスター一覧"]'),mount.textContent);
    for(let i=0;i<2;i++){
      viewportSize=900;
      await act(async()=>{nav("レシピエディタ").click()});
      await act(async()=>{await new Promise(r=>setTimeout(r,120))});
      assert.ok(mount.querySelector('[aria-label="レシピツリー"] .react-flow'),mount.textContent);
      assert.equal(mount.querySelectorAll(".react-flow__node").length,7,mount.textContent);
      assert.ok([...mount.querySelectorAll(".react-flow__node")].every(n=>n.style.visibility!=="hidden"),"React Flow nodes have been measured and are visible");
      assert.notEqual(mount.querySelector(".react-flow__viewport").style.transform,"translate(0px, 0px) scale(1)","initial fit should set a viewport transform");
      assert.ok(mount.querySelector('[role="tabpanel"][data-state="active"] pre'),mount.textContent);
      await act(async()=>{nav("アイテムマスター").click()});
      assert.ok(mount.querySelector('[aria-label="アイテムマスター一覧"]'),mount.textContent);
    }
    const openOre=mount.querySelector('[aria-label="鉄鉱石 のレシピを開く"]');
    assert.ok(openOre,mount.textContent);
    await act(async()=>openOre.click());
    await act(async()=>{await new Promise(r=>setTimeout(r,120))});
    assert.equal(mount.querySelectorAll(".react-flow__node").length,1,mount.textContent);
    assert.match(mount.querySelector("main h1").textContent,/鉄鉱石/);
    const button=label=>mount.querySelector('[aria-label="'+label+'"]');
    const settle=()=>act(async()=>{await new Promise(r=>setTimeout(r,120))});
    await act(async()=>button("元に戻す").click());
    await settle();
    assert.equal(mount.querySelectorAll(".react-flow__node").length,7);
    await act(async()=>button("やり直し").click());
    await settle();
    assert.equal(mount.querySelectorAll(".react-flow__node").length,1);
    const station=mount.querySelector('input[placeholder="例: 鍛冶台"]');
    assert.ok(station);
    const setValue=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value").set;
    const editStation=value=>{
      setValue.call(station,value);
      station.dispatchEvent(new window.Event("input",{bubbles:true}));
    };
    await act(async()=>{editStation("first");editStation("second")});
    await settle();
    const saved=await service.read();
    assert.equal(saved.workspace.catalog.items.find(i=>i.id===saved.workspace.editorSettings.selectedRootItemId).recipe.craftingStation,"second");
    const before=await service.read();
    const external=await service.selectRootItem({itemId:before.workspace.catalog.items.find(i=>i.id!==before.workspace.editorSettings.selectedRootItemId).id},before.revision);
    await act(async()=>button("元に戻す").click());
    await settle();
    assert.match(mount.textContent,/API保存エラー/);
    assert.equal((await service.read()).revision,external.revision);
    await act(async()=>nav("アイテムマスター").click());
    assert.ok(mount.querySelector('[aria-label="アイテムマスター一覧"]'));
  }finally{
    if(root)await act(async()=>root.unmount());
    globalThis.fetch=oldFetch;
    await vite.close();await window.happyDOM.close();
    for(const [k,d] of previous){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k]}
  }
});
