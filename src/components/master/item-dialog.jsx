import * as operations from "../../client.js";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog,DialogContent,DialogTitle,DialogDescription,DialogFooter } from "@/components/ui/dialog";
import { categories, iconLabels, defaultIcon, itemDraft, itemInput } from "./item-fields";

const selectClass="h-8 w-full rounded-md border border-input bg-input/20 px-2 text-sm focus-visible:outline-ring dark:bg-input/30";

/** @typedef {import("./item-fields.js").MasterItem} MasterItem */
/** @typedef {{run:ReturnType<typeof operations.createItem>,kind?:string}} MasterMutation */
/** @param {{item?:MasterItem|null,items:MasterItem[],onClose:()=>void,onMutation:(mutation:MasterMutation)=>Promise<unknown>}} props */
export function ItemDialog({item,items,onClose,onMutation}) {
  const [draft,setDraft]=useState(()=>itemDraft(item));
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  /** @param {keyof import("./item-fields.js").ItemDraft} field @param {string} value */
  const set=(field,value)=>setDraft(d=>({...d,[field]:value}));
  /** @param {import("react").FormEvent<HTMLFormElement>} event */
  async function save(event) {
    event.preventDefault(); if(saving)return; setError("");
    let cmd;
    try { cmd=itemInput(draft,item,items); } catch(e) { setError(e instanceof Error?e.message:String(e));return; }
    setSaving(true);
    try { await onMutation({run:item?operations.updateItem({itemId:item.id,patch:cmd}):operations.createItem({item:{...cmd,id:draft.id.trim()},preserveRoot:true})}); onClose(); } catch(e) { setError(e instanceof Error?e.message:String(e));setSaving(false); }
  }
  return <Dialog open onOpenChange={open=>{if(!open&&!saving)onClose()}}>
    <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg" showCloseButton={!saving}>
      <DialogTitle className="text-base">{item?"アイテムを編集":"新規アイテム"}</DialogTitle>
      <DialogDescription>{item?"レシピの参照と設定はそのまま維持します。":"マスターに新しいアイテムを追加します。"}</DialogDescription>
      <form className="flex flex-col gap-4 text-sm" onSubmit={save}>
        <fieldset disabled={saving} className="flex min-w-0 flex-col gap-3">
          <label className="flex flex-col gap-1.5 font-medium">アイテムID<Input required readOnly={!!item} autoFocus={!item} value={draft.id} onChange={e=>set("id",e.target.value)} placeholder="magic_stone"/>{item&&<span className="text-xs font-normal text-muted-foreground">IDは作成後に変更できません。</span>}</label>
          <label className="flex flex-col gap-1.5 font-medium">表示名<Input required autoFocus={!!item} value={draft.name} onChange={e=>set("name",e.target.value)} placeholder="魔法の石"/></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 font-medium">カテゴリ<select className={selectClass} value={draft.category} onChange={e=>setDraft(d=>({...d,category:e.target.value,icon:item?d.icon:defaultIcon[e.target.value]}))}>{Object.entries(categories).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label className="flex flex-col gap-1.5 font-medium">アイコン<select className={selectClass} value={draft.icon} onChange={e=>set("icon",e.target.value)}>{Object.entries(iconLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          </div>
          <label className="flex flex-col gap-1.5 font-medium">説明<Textarea rows={3} value={draft.description} onChange={e=>set("description",e.target.value)}/></label>
          <label className="flex flex-col gap-1.5 font-medium">カスタム属性（JSON）<Textarea className="min-h-24 font-mono" spellCheck={false} rows={4} value={draft.attributes} onChange={e=>set("attributes",e.target.value)}/></label>
          {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
        </fieldset>
        <DialogFooter><Button type="button" variant="outline" size="lg" onClick={onClose} disabled={saving}>キャンセル</Button><Button type="submit" size="lg" disabled={saving}>{saving?"保存中…":item?"保存":"作成"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
}
