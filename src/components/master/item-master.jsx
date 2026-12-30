import * as operations from "../../client.js";
import { useMemo, useState } from "react";
import { flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, getPaginationRowModel, useReactTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown, ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2, Workflow } from "lucide-react";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog,DialogContent,DialogTitle,DialogDescription,DialogFooter } from "@/components/ui/dialog";
import { categories, matchesItem } from "./item-fields";
import { ItemDialog } from "./item-dialog";

const selectClass="h-8 rounded-md border border-input bg-input/20 px-2 text-sm focus-visible:outline-ring dark:bg-input/30";
const collator=new Intl.Collator("ja",{numeric:true,sensitivity:"base"});
/** @typedef {import("../../../server/workspace-codec.js").LegacyItem} LegacyItem */
/** @typedef {import("./item-dialog.jsx").MasterMutation} MasterMutation */
/** @param {import("@tanstack/react-table").Row<LegacyItem>} a @param {import("@tanstack/react-table").Row<LegacyItem>} b @param {string} id */
const sortText=(a,b,id)=>collator.compare(String(a.getValue(id)??""),String(b.getValue(id)??""));

/** @param {{column:import("@tanstack/react-table").Column<LegacyItem,unknown>,label:string}} props */
function SortHeader({column,label}) {
  const order=column.getIsSorted(), Icon=order==="asc"?ArrowUp:order==="desc"?ArrowDown:ChevronsUpDown;
  return <Button variant="ghost" className="px-0 text-sm" onClick={()=>column.toggleSorting(order==="asc")} aria-label={label+"で並べ替え"}>{label}<Icon className="text-muted-foreground"/></Button>;
}
/** @param {{mode:string,selected:LegacyItem[],items:LegacyItem[],onClose:(success:boolean)=>void,onMutation:(mutation:MasterMutation)=>Promise<unknown>}} props */
function BulkDialog({mode,selected,items,onClose,onMutation}) {
  const [category,setCategory]=useState("material"),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const removing=mode==="delete";
  const selectedSet=new Set(selected.map(i=>i.id));
  const removedReferences=items.filter(i=>!selectedSet.has(i.id)).reduce((n,i)=>n+i.ingredients.filter(e=>selectedSet.has(e.id)).length,0);
  /** @param {import("react").FormEvent<HTMLFormElement>} e */
  async function submit(e) {
    e.preventDefault();setBusy(true);setError("");
    try { await onMutation({kind:removing?"delete":"category",run:removing?operations.deleteItems({itemIds:selected.map(i=>i.id)}):operations.updateItemCategories({itemIds:selected.map(i=>i.id),category})}); onClose(true); }
    catch(err){setError(err instanceof Error?err.message:String(err));setBusy(false)}
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!busy)onClose(false)}}>
    <DialogContent showCloseButton={!busy} className="sm:max-w-md">
      <DialogTitle className="text-base">{removing?"アイテムを削除":"カテゴリを一括変更"}</DialogTitle>
      <DialogDescription>{selected.length} 件のアイテムが対象です。</DialogDescription>
      <form className="flex flex-col gap-4 text-sm" onSubmit={submit}>
        <ul className="max-h-32 overflow-auto rounded-md border p-2">{selected.map(i=><li key={i.id} className="py-1">{i.name} <span className="ml-2 font-mono text-xs text-muted-foreground">{i.id}</span></li>)}</ul>
        {removing?<p>{removedReferences>0?`他のレシピにある ${removedReferences} 件の素材参照も削除されます。`:"選択したアイテムを削除します。"}</p>:<label className="flex flex-col gap-1 font-medium">変更先のカテゴリ<select className={selectClass} value={category} disabled={busy} onChange={e=>setCategory(e.target.value)}>{Object.entries(categories).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>}
        {error&&<p role="alert" className="text-destructive">{error}</p>}
        <DialogFooter><Button type="button" variant="outline" size="lg" disabled={busy} onClick={()=>onClose(false)}>キャンセル</Button><Button type="submit" size="lg" variant={removing?"destructive":"default"} disabled={busy}>{busy?"処理中…":removing?"削除":"変更"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}

/** @param {{items:LegacyItem[],refs?:Record<string,number>,onMutation:(mutation:MasterMutation)=>Promise<unknown>,onOpenRecipe:(id:string)=>void,disabled?:boolean,ItemIcon:import("react").ComponentType<{item:LegacyItem,size:number}>,initialEditId?:string|null}} props */
export function ItemMaster({items,refs={},onMutation,onOpenRecipe,disabled=false,ItemIcon,initialEditId=null}) {
  const [search,setSearch]=useState(""),[category,setCategory]=useState("all"),[sorting,setSorting]=useState(/** @type {import("@tanstack/react-table").SortingState} */ ([]));
  const [rowSelection,setRowSelection]=useState({}),[pagination,setPagination]=useState({pageIndex:0,pageSize:25});
  const [editor,setEditor]=useState(/** @returns {{item:LegacyItem|null|undefined}|null} */ ()=>initialEditId&&items.some(i=>i.id===initialEditId)?{item:items.find(i=>i.id===initialEditId)}:null),[bulk,setBulk]=useState(/** @type {{mode:string,selected:LegacyItem[]}|null} */ (null));
  const columns=useMemo(/** @returns {import("@tanstack/react-table").ColumnDef<LegacyItem,unknown>[]} */ ()=>[
    {id:"select",enableSorting:false,enableGlobalFilter:false,header:({table})=><Checkbox aria-label="表示中の行をすべて選択" checked={table.getIsAllPageRowsSelected()?true:table.getIsSomePageRowsSelected()?"indeterminate":false} onCheckedChange={v=>table.toggleAllPageRowsSelected(v===true)}/>,cell:({row})=><Checkbox aria-label={row.original.name+" を選択"} checked={row.getIsSelected()} onCheckedChange={v=>row.toggleSelected(v===true)}/>},
    {accessorKey:"id",header:({column})=><SortHeader column={column} label="アイテムID"/>,sortingFn:sortText,cell:({getValue})=><code className="font-mono text-xs text-muted-foreground">{String(getValue()??"")}</code>},
    {accessorKey:"name",header:({column})=><SortHeader column={column} label="表示名"/>,sortingFn:sortText,cell:({row})=><div className="flex items-center gap-2"><ItemIcon item={row.original} size={16}/><button className="font-medium text-left hover:underline focus-visible:outline-ring" onClick={()=>setEditor({item:row.original})} disabled={disabled}>{row.original.name}</button></div>},
    {accessorKey:"category",header:({column})=><SortHeader column={column} label="カテゴリ"/>,cell:({getValue})=>categories[String(getValue())]??String(getValue()),filterFn:"equals",sortingFn:(a,b)=>collator.compare(categories[a.original.category]??"",categories[b.original.category]??"")},
    {accessorKey:"description",header:"説明",enableSorting:false,cell:({getValue})=><span className="block max-w-72 truncate text-muted-foreground" title={String(getValue()??"")}>{String(getValue()??"")||"—"}</span>},
    {id:"ingredients",accessorFn:i=>i.ingredients.length,header:({column})=><SortHeader column={column} label="必要素材"/>,cell:({getValue})=><span className="tabular-nums">{String(getValue()??"")}</span>},
    {id:"refs",accessorFn:i=>refs[i.id]??0,header:({column})=><SortHeader column={column} label="参照元"/>,cell:({getValue})=><span className="tabular-nums">{String(getValue()??"")}</span>},
    {id:"actions",enableSorting:false,enableGlobalFilter:false,header:"操作",cell:({row})=><div className="flex items-center gap-1"><Button variant="outline" size="sm" disabled={disabled} aria-label={row.original.name+" を編集"} onClick={()=>setEditor({item:row.original})}><Pencil/>編集</Button><Button variant="ghost" size="sm" disabled={disabled} aria-label={row.original.name+" のレシピを開く"} onClick={()=>onOpenRecipe(row.original.id)}><Workflow/>レシピ</Button><Button variant="ghost" size="icon-sm" disabled={disabled||items.length===1} aria-label={row.original.name+" を削除"} onClick={()=>setBulk({mode:"delete",selected:[row.original]})}><Trash2/></Button></div>}
  ],[refs,disabled,items.length,onOpenRecipe,ItemIcon]);
  const table=useReactTable({
    data:items,columns,getRowId:i=>i.id,
    state:{sorting,globalFilter:search,columnFilters:category==="all"?[]:[{id:"category",value:category}],rowSelection,pagination},
    onSortingChange:setSorting,onRowSelectionChange:setRowSelection,onPaginationChange:setPagination,
    getColumnCanGlobalFilter:column=>column.id==="id",
    globalFilterFn:(row,_id,value)=>matchesItem(row.original,value),
    getCoreRowModel:getCoreRowModel(),getFilteredRowModel:getFilteredRowModel(),getSortedRowModel:getSortedRowModel(),getPaginationRowModel:getPaginationRowModel()
  });
  const selected=table.getSelectedRowModel().rows.map(r=>r.original);
  const count=table.getFilteredRowModel().rows.length;
  const first=count?pagination.pageIndex*pagination.pageSize+1:0,last=Math.min(count,(pagination.pageIndex+1)*pagination.pageSize);
  /** @param {(value:string)=>void} setter @param {string} value */
  const changeFilter=(setter,value)=>{setter(value);setRowSelection({});setPagination(p=>({...p,pageIndex:0}))};
  return <main className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-auto p-4 md:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-lg font-semibold">アイテムマスター</h1><Button size="lg" disabled={disabled} onClick={()=>setEditor({item:null})}><Plus/>新規アイテム</Button></div>
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-2 top-2 size-4 text-muted-foreground"/><Input className="h-8 pl-8" aria-label="アイテムマスター検索" placeholder="ID・表示名・説明で検索" value={search} onChange={e=>changeFilter(setSearch,e.target.value)}/></div>
      <select aria-label="カテゴリで絞り込み" className={selectClass} value={category} onChange={e=>changeFilter(setCategory,e.target.value)}><option value="all">すべてのカテゴリ</option>{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
      {(search||category!=="all")&&<Button variant="ghost" onClick={()=>{changeFilter(setSearch,"");changeFilter(setCategory,"all")}}>絞り込みを解除</Button>}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground" aria-live="polite">{selected.length} 件選択</span>
        <Button variant="outline" size="lg" disabled={!selected.length||disabled} onClick={()=>setBulk({mode:"category",selected})}>カテゴリ変更</Button>
        <Button variant="destructive" size="lg" disabled={!selected.length||selected.length>=items.length||disabled} onClick={()=>setBulk({mode:"delete",selected})}><Trash2/>削除</Button>
      </div>
    </div>
    <div className="min-w-0 rounded-md border">
      <Table aria-label="アイテムマスター一覧" className="text-sm">
        <TableHeader className="bg-muted/50">{table.getHeaderGroups().map(group=><TableRow key={group.id}>{group.headers.map(header=><TableHead key={header.id} scope="col" aria-sort={header.column.getCanSort()?(header.column.getIsSorted()==="asc"?"ascending":header.column.getIsSorted()==="desc"?"descending":"none"):undefined}>{header.isPlaceholder?null:flexRender(header.column.columnDef.header,header.getContext())}</TableHead>)}</TableRow>)}</TableHeader>
        <TableBody>{table.getRowModel().rows.length?table.getRowModel().rows.map(row=><TableRow key={row.id} data-state={row.getIsSelected()?"selected":undefined}>{row.getVisibleCells().map(cell=><TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell,cell.getContext())}</TableCell>)}</TableRow>):<TableRow><TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">該当するアイテムがありません</TableCell></TableRow>}</TableBody>
      </Table>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{count} 件中 {first}–{last} 件を表示（全 {items.length} 件）</span>
      <div className="flex items-center gap-2"><label className="flex items-center gap-2">表示件数<select className={selectClass} value={pagination.pageSize} onChange={e=>table.setPageSize(Number(e.target.value))}>{[10,25,50,100].map(n=><option key={n} value={n}>{n}</option>)}</select></label><Button variant="outline" size="icon" aria-label="前のページ" disabled={!table.getCanPreviousPage()} onClick={()=>table.previousPage()}><ChevronLeft/></Button><span>{pagination.pageIndex+1} / {Math.max(1,table.getPageCount())}</span><Button variant="outline" size="icon" aria-label="次のページ" disabled={!table.getCanNextPage()} onClick={()=>table.nextPage()}><ChevronRight/></Button></div>
    </div>
    {editor&&<ItemDialog key={editor.item?.id??"new"} item={editor.item} items={items} onClose={()=>setEditor(null)} onMutation={onMutation}/>}
    {bulk&&<BulkDialog mode={bulk.mode} selected={bulk.selected} items={items} onMutation={onMutation} onClose={success=>{setBulk(null);if(success)setRowSelection({})}}/>}
  </main>
}
