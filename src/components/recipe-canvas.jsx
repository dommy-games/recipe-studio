import {useEffect,useRef} from "react";
import {ReactFlow,ReactFlowProvider,Background,Controls,MiniMap,useReactFlow,useNodesInitialized,useStore} from "@xyflow/react";

/** @param {{rootId?:string,fitRequest:number}} props */
function FitOnReady({rootId,fitRequest}) {
  const flow=useReactFlow();
  const initialized=useNodesInitialized();
  const width=useStore(s=>s.width);
  const height=useStore(s=>s.height);
  const lastFit=useRef(/** @type {string|null} */ (null));

  useEffect(()=>{
    const key=JSON.stringify([rootId,fitRequest]);
    if(!flow.viewportInitialized||!initialized||width<=0||height<=0||lastFit.current===key)return;
    // Wait until the mounted editor has measured its viewport and nodes.
    const frame=requestAnimationFrame(()=>{
      lastFit.current=key;
      void flow.fitView({padding:.23,maxZoom:1.2});
    });
    return ()=>cancelAnimationFrame(frame);
  },[rootId,fitRequest,flow,initialized,width,height]);
  return null;
}

/** @param {import("@xyflow/react").ReactFlowProps<import("../graphql/graph-view.js").RecipeFlowNode,import("@xyflow/react").Edge> & {theme:"light"|"dark",rootId?:string,fitRequest:number,nodes:import("../graphql/graph-view.js").RecipeFlowNode[],edges:import("@xyflow/react").Edge[]}} props */
export function RecipeCanvas({theme,rootId,fitRequest,nodes,edges,...handlers}) {
  return <div role="region" aria-label="レシピツリー" className="relative h-full w-full min-h-0 min-w-0">
    <ReactFlowProvider>
      <ReactFlow colorMode={theme} nodes={nodes} edges={edges.map(e=>({...e,style:{...e.style,stroke:"var(--muted-foreground)"}}))} {...handlers} deleteKeyCode={null} minZoom={.2} maxZoom={2.5} proOptions={{hideAttribution:true}}>
        <FitOnReady rootId={rootId} fitRequest={fitRequest}/>
        <Background bgColor="var(--background)" color="var(--border)"/>
        <Controls showInteractive={false}/>
        <MiniMap pannable zoomable bgColor="var(--background)" nodeColor="var(--card)" nodeStrokeColor="var(--ring)" maskColor="color-mix(in oklch, var(--background) 55%, transparent)"/>
      </ReactFlow>
    </ReactFlowProvider>
    {nodes.length===0?<div role="status" className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground">表示するアイテムがありません</div>:null}
    <div className="pointer-events-none absolute right-3 top-3 text-xs text-muted-foreground">{nodes.length} ノード <span>·</span> {edges.length} 参照</div>
  </div>;
}
