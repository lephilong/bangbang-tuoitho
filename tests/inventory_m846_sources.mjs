import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../www/html5');
const output=process.argv[2]||path.resolve(root,'../../.work/m846/inventory.json');fs.mkdirSync(path.dirname(output),{recursive:true});
globalThis.fetch=async url=>{const file=path.join(root,String(url).split('?')[0].split('/').at(-1));return new Response(fs.existsSync(file)?fs.readFileSync(file):zlib.gunzipSync(fs.readFileSync(file+'.gz')));};
const {M6Assets}=await import(pathToFileURL(path.join(root,'m6_assets.js')));const c=await new M6Assets().loadCatalog();
const resources=new Map();
for(const[id,a]of Object.entries(c.appearances))for(const kind of ['body','cannon']){const p=a[kind],d=p?.derived,s=p?.source;if(!d||!s?.sha256||!s.url?.endsWith('.swf'))continue;const key=s.sha256+':'+kind;
 if(!resources.has(key))resources.set(key,{kind,logical:s.logical,url:s.url,sha256:s.sha256,mode:d.mode,rootFrames:d.rootFrameCount,layerFrames:d.layers?.map(l=>({name:l.name,count:l.frames?.length})),sourceFormat:d.sourceFormat||null,appearances:[]});resources.get(key).appearances.push(Number(id));}
const tanks=Object.entries(c.tanks).map(([id,t])=>({id:Number(id),name:t.name,appearances:[...new Set([...Object.keys(c.dependencyManifests.tanks[id]?.baseByExternal||{}),...Object.keys(c.dependencyManifests.tanks[id]?.skins||{})].map(Number))]}));
fs.writeFileSync(output,JSON.stringify({tanks,resources:[...resources.values()]},null,2));
console.log(JSON.stringify({parts:resources.size,body:[...resources.values()].filter(r=>r.kind==='body').length,cannon:[...resources.values()].filter(r=>r.kind==='cannon').length,selected:tanks.filter(t=>/đêm|bí ngô|Barbat|Kakashi|Iron Man|Groot/i.test(t.name))}));
