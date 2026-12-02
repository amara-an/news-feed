import fs from "node:fs/promises";
export const LIMIT=980000, HARD=1000000;
export const encode=d=>JSON.stringify(d,null,2)+"\n";
export async function readKorean(dir="docs/data"){
 const names=(await fs.readdir(dir)).filter(n=>/^ko(?:-[2-9]|-[1-9]\d+)?\.json$/.test(n)).sort((a,b)=>number(a)-number(b));
 if(!names.includes("ko.json"))throw new Error("Missing ko.json");
 return Promise.all(names.map(async name=>{const data=JSON.parse(await fs.readFile(dir+"/"+name,"utf8"));if(!Array.isArray(data.articles))throw new Error("Invalid "+name);return {name,data};}));
}
const number=n=>n==="ko.json"?1:Number(n.slice(3,-5));
export function appendKorean(parts, article, now=new Date().toISOString()){
 if(parts.some(p=>p.data.articles.some(a=>a.key===article.key)))return;
 let i=parts.findLastIndex(p=>p.data.articles.length>0);if(i<0)i=0;
 let p=parts[i];const candidate=p=>({...p.data,updated_at:now,articles:[article,...p.data.articles]});
 if(Buffer.byteLength(encode(p.data))>=LIMIT||Buffer.byteLength(encode(candidate(p)))>HARD){
  if(!parts[i+1])parts.push({name:"ko-"+(number(p.name)+1)+".json",data:{version:2,updated_at:null,articles:[]}});
  p=parts[i+1];
 }
 const next=candidate(p);if(Buffer.byteLength(encode(next))>HARD)throw new Error("Article exceeds file capacity");p.data=next;
}
export async function writeManifest(parts,dir="docs/data"){
 await fs.writeFile(dir+"/ko-index.json",encode({files:parts.map(p=>p.name)}));
}
