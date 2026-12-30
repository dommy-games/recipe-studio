import { Braces, Layers, Settings2, Code2, CheckCircle2 } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

/** @type {[string,string,import("lucide-react").LucideIcon][]} */
const entries = [
  ["json", "JSONプレビュー", Braces],
  ["materials", "原材料集計", Layers],
  ["schema", "スキーマ", Settings2],
  ["transform", "出力変換", Code2],
  ["validate", "検証", CheckCircle2],
];

// Explicit layout is critical inside a resizable panel: the tab strip must
// never consume the content's width or height, including narrow panel sizes.
/** @param {{value:string,onValueChange:(value:string)=>void,errorCount:number,children:import("react").ReactNode}} props */
export function OutputTabs({value, onValueChange, errorCount, children}) {
  return (
    <Tabs value={value} onValueChange={onValueChange} className="h-full min-h-0 min-w-0 flex-1 flex-col gap-0">
      <TabsList variant="line" aria-label="出力と検証" className="h-9 w-full shrink-0 justify-start overflow-x-auto overflow-y-hidden rounded-none border-b px-2 py-0">
        {entries.map(([id,label,Icon]) => (
          <TabsTrigger key={id} value={id} className="h-full flex-none px-2 group-data-[orientation=horizontal]/tabs:after:bottom-0">
            <Icon/> {label}
            {id==="validate" && errorCount>0 && <span className="text-destructive">!</span>}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}

/** @param {{value:string,children:import("react").ReactNode}} props */
export function OutputTabPanel({value,children}) {
  return <TabsContent value={value} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-auto">{children}</TabsContent>;
}
