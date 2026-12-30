import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "vite";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";

// Exercise JSX runtime on the exact vendored components that are used by
// the app, including files which intentionally have no React value import.
test("Mira and React Flow JSX renders without a global React",async()=>{
 const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:"custom"});
 try{
  const {BaseNode,BaseNodeHeader,BaseNodeFooter}=await vite.ssrLoadModule("/src/components/flow/base-node.tsx");
  const {ResizablePanelGroup,ResizablePanel}=await vite.ssrLoadModule("/src/components/ui/resizable.jsx");
  const {Button}=await vite.ssrLoadModule("/src/components/ui/button.tsx");
  const tree=createElement(ResizablePanelGroup,{direction:"horizontal"},
    createElement(ResizablePanel,{defaultSize:100},createElement(BaseNode,null,
      createElement(BaseNodeHeader,null,"レシピ"),
      createElement(BaseNodeFooter,null,createElement(Button,null,"素材を追加")))));
  const html=renderToStaticMarkup(tree);
  assert.match(html,/レシピ/);
  assert.match(html,/素材を追加/);
  assert.match(html,/data-panel-group/);
 }finally{await vite.close()}
});

test("output tabs have separate tab panels and explicit vertical layout",async()=>{
 const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:"custom"});
 try{
  const {OutputTabs,OutputTabPanel}=await vite.ssrLoadModule("/src/components/output-tabs.jsx");
  const html=renderToStaticMarkup(createElement(OutputTabs,{value:"json",errorCount:0},
    createElement(OutputTabPanel,{value:"json"},"JSON内容"),
    createElement(OutputTabPanel,{value:"materials"},"原材料")));
  assert.match(html,/data-slot="tabs"[^>]+class="[^"]*flex-col/);
  assert.match(html,/data-slot="tabs-list"[^>]+class="[^"]*h-9[^"]*shrink-0/);
  assert.match(html,/data-orientation="horizontal"/);
  assert.match(html,/aria-selected="true"[^>]+data-state="active"/);
  assert.match(html,/JSON内容/);
  assert.match(html,/role="tabpanel"/);
 }finally{await vite.close()}
});

test("item master renders Mira table with separate edit and recipe actions",async()=>{
 const vite=await createServer({optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:"custom"});
 try{
  const {ItemMaster}=await vite.ssrLoadModule("/src/components/master/item-master.jsx");
  const {seed}=await import("../server/domain.js");
  const html=renderToStaticMarkup(createElement(ItemMaster,{items:seed().items,refs:{steel_ingot:2},onMutation:()=>{},onOpenRecipe:()=>{},ItemIcon:()=>null}));
  assert.match(html,/aria-label="アイテムマスター一覧"/);
  assert.match(html,/steel_sword/);
  assert.match(html,/鋼鉄の剣 を編集/);
  assert.match(html,/鋼鉄の剣 のレシピを開く/);
  assert.match(html,/aria-label="表示中の行をすべて選択"/);
  assert.match(html,/10 件中 1–10 件を表示/);
 }finally{await vite.close()}
});
