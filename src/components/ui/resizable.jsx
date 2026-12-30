import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
export { Panel as ResizablePanel };
export function ResizablePanelGroup({className,...props}) {
  return <PanelGroup className={cn("min-w-0 min-h-0",className)} {...props}/>;
}
export function ResizableHandle({className,...props}) {
  return <PanelResizeHandle className={cn("resize-handle",className)} {...props}><GripVertical aria-hidden="true" size={11}/></PanelResizeHandle>;
}
