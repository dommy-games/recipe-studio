import {useEffect,useState} from "react";
/** @returns {["light"|"dark",()=>void]} */
export function useTheme(){
 const [theme,setTheme]=useState(/** @returns {"light"|"dark"} */ ()=>{try{return localStorage.getItem("recipe-studio-theme")==="light"?"light":"dark"}catch{return "dark"}});
 useEffect(()=>{document.documentElement.classList.toggle("dark",theme==="dark");try{localStorage.setItem("recipe-studio-theme",theme)}catch{}},[theme]);
 return [theme,()=>setTheme(t=>t==="dark"?"light":"dark")];
}
export function useCompactLayout(){
 const [compact,setCompact]=useState(()=>window.matchMedia("(max-width: 767px)").matches);
 useEffect(()=>{const query=window.matchMedia("(max-width: 767px)");const update=()=>setCompact(query.matches);query.addEventListener("change",update);return ()=>query.removeEventListener("change",update)},[]);
 return compact;
}
