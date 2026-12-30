/** @typedef {{id:string,name:string,category:string,icon?:string|null,description?:string|null,attributes?:unknown}} MasterItem */
/** @typedef {{id:string,name:string,category:string,icon:string,description:string,attributes:string}} ItemDraft */
/** @type {Record<string,string>} */
export const categories = {product: "完成品", component: "中間素材", material: "原材料"};
export const iconLabels = {box:"箱", sword:"剣", layers:"素材", hammer:"ハンマー", gem:"鉱石", flame:"炎", tree:"木", scroll:"巻物", leaf:"葉"};
/** @type {Record<string,string>} */
export const defaultIcon = {product:"sword", component:"layers", material:"box"};

/** @param {MasterItem|null|undefined} item @returns {ItemDraft} */
export function itemDraft(item) {
  return {
    id:item?.id ?? "", name:item?.name ?? "", category:item?.category ?? "material",
    icon:item?.icon ?? "box", description:item?.description ?? "",
    attributes:JSON.stringify(item?.attributes ?? {},null,2)
  };
}

// Input shape only: recipe invariants remain the API's responsibility.
/** @param {ItemDraft} draft @param {MasterItem|null|undefined} item @param {MasterItem[]} items */
export function itemInput(draft, item, items) {
  const id=draft.id.trim(), name=draft.name.trim();
  if(!name) throw Error("表示名を入力してください");
  if(!item && (!/^[A-Za-z0-9_-]+$/.test(id)||items.some(i=>i.id===id))) {
    throw Error("一意のアイテムID（英数字・ハイフン・アンダースコア）を入力してください");
  }
  /** @type {unknown} */
  let attributes;
  try { attributes=JSON.parse(draft.attributes); } catch { throw Error("カスタム属性のJSON形式が不正です"); }
  if(!attributes||typeof attributes!=="object"||Array.isArray(attributes)) throw Error("カスタム属性はJSONオブジェクトで指定してください");
  if(!Object.hasOwn(categories,draft.category)||!Object.hasOwn(iconLabels,draft.icon)) throw Error("カテゴリまたはアイコンが不正です");
  const patch={name,category:draft.category,icon:draft.icon,description:draft.description,customAttributes:attributes};
  return item ? patch : {id,...patch};
}

/** @param {MasterItem} item @param {unknown} query */
export function matchesItem(item, query) {
  const terms=String(query ?? "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const text=[item.id,item.name,item.description,categories[item.category]??item.category].join(" ").toLocaleLowerCase();
  return terms.every(term=>text.includes(term));
}
