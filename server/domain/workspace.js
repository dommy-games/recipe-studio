import {createItem} from './item.js';
import {validateRecipeCatalog} from './recipe-catalog.js';
export const defaultSchema={type:"array",items:{type:"object",required:["id","name","ingredients"],properties:{id:{type:"string"},name:{type:"string"},ingredients:{type:"array"}}}};
const item=(id,name,category,icon,attrs={})=>({...createItem(id,name,category,icon),...attrs});
export const createSampleWorkspace=()=>({version:1,root:"steel_sword",items:[
 item("steel_sword","鋼鉄の剣","product","sword",{time:12,station:"鍛冶台",description:"鋼鉄の刃を備えた片手剣。",attributes:{rarity:"uncommon",attack:24},ingredients:[{id:"steel_ingot",quantity:3},{id:"sword_handle",quantity:1}]}),
 item("steel_ingot","鋼鉄インゴット","component","layers",{time:5,station:"精錬炉",ingredients:[{id:"iron_ore",quantity:2},{id:"coal",quantity:1}]}),
 item("sword_handle","剣の柄","component","hammer",{time:3,station:"作業台",ingredients:[{id:"wood",quantity:2},{id:"leather",quantity:1}]}),
 item("iron_ore","鉄鉱石","material","gem"),item("coal","石炭","material","flame"),item("wood","木材","material","tree"),item("leather","革","material","scroll"),
 item("iron_dagger","鉄の短剣","product","sword",{ingredients:[{id:"steel_ingot",quantity:1},{id:"sword_handle",quantity:1}]}),
 item("copper_ore","銅鉱石","material","gem"),item("fiber","繊維","material","leaf")
],schema:JSON.stringify(defaultSchema,null,2),expression:"$",mode:"flat"});
export function hasDependencyPath(items,start,target){const m=indexItemsById(items),seen=new Set();function walk(id){if(id===target)return true;if(seen.has(id))return false;seen.add(id);return (m.get(id)?.ingredients||[]).some(e=>walk(e.id));}return walk(start);}
export function normalizeWorkspace(raw){if(!raw||!Array.isArray(raw.items)||!raw.items.length)throw Error("Recipe Studio プロジェクト形式が必要です");const items=raw.items.map(i=>{if(typeof i.id!=="string"||typeof i.name!=="string"||!Array.isArray(i.ingredients))throw Error("アイテム形式が不正です");return {...createItem(i.id,i.name),...i}});const errors=validateRecipeCatalog(items);if(errors.length)throw Error(errors[0]);return {...createSampleWorkspace(),...raw,items,root:items.some(i=>i.id===raw.root)?raw.root:items[0].id};}
