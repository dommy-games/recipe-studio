async function request(path,options){const res=await fetch("/api/"+path,options);const data=await res.json();if(!res.ok)throw Error(data.error||"APIエラー");return data}
export const getProject=()=>request("project");
export const command=cmd=>request("commands",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(cmd)});
export const emptyProject={version:1,root:"",items:[],schema:"{}",expression:"$",mode:"flat"};
