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
