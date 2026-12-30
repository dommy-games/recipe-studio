import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { cn } from "@/lib/utils";
export { Panel as ResizablePanel };
/** @param {import("react").ComponentProps<typeof PanelGroup>} props */
export function ResizablePanelGroup({className,...props}) {
  return <PanelGroup className={cn("min-w-0 min-h-0",className)} {...props}/>;
}
/** @param {import("react").ComponentProps<typeof PanelResizeHandle>} props */
export function ResizableHandle({className,...props}) {
  return <PanelResizeHandle className={cn("relative flex w-1 shrink-0 items-center justify-center bg-border hover:bg-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring data-[panel-group-direction=vertical]:h-1 data-[panel-group-direction=vertical]:w-full",className)} {...props}/>;
}
