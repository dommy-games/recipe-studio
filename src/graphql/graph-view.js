/** @typedef {{id:string,name:string,category:string,icon?:string|null,output:number,ingredients:{id:string,quantity:number}[]}} GraphItem */
/** @typedef {{id:string,path:string,parent:string|null,quantity:number,item:GraphItem}} GraphData */
/** @typedef {import("@xyflow/react").Node<GraphData,"recipe">} RecipeFlowNode */
/** @param {unknown} v @returns {v is Record<string,unknown>} */
function record(v){return typeof v==="object"&&v!==null&&!Array.isArray(v)}
/** @param {unknown} v @returns {v is GraphItem} */
function item(v){return record(v)&&typeof v.id==="string"&&typeof v.name==="string"&&typeof v.category==="string"&&(v.icon==null||typeof v.icon==="string")&&typeof v.output==="number"&&Array.isArray(v.ingredients)&&v.ingredients.every(e=>record(e)&&typeof e.id==="string"&&typeof e.quantity==="number")}
/** @param {unknown} v @returns {GraphData} */
export function graphData(v){if(!record(v)||typeof v.id!=="string"||typeof v.path!=="string"||(v.parent!==null&&typeof v.parent!=="string")||typeof v.quantity!=="number"||!item(v.item))throw Error("Invalid recipe graph data");return {...v,id:v.id,path:v.path,parent:v.parent,quantity:v.quantity,item:v.item}}
/** @param {unknown} v @returns {Record<string,number>} */
export function graphRefs(v){if(!record(v))throw Error("Invalid recipe refs");/** @type {Record<string,number>} */ const result={};for(const [k,n] of Object.entries(v)){if(typeof n!=="number")throw Error("Invalid recipe ref count");Object.defineProperty(result,k,{value:n,enumerable:true,writable:true,configurable:true})}return result}
/** @param {unknown} v @returns {import("react").CSSProperties} */
export function graphStyle(v){if(!record(v))return {};return {stroke:typeof v.stroke==="string"?v.stroke:undefined,strokeWidth:typeof v.strokeWidth==="number"?v.strokeWidth:undefined}}
