// Only these three source-audited trees may use the depth/clock compositor.
import {replaceNativeBodySource,sourceBodyClock} from './m845_nested_body.js';
export const M847_CATALOG_FILE='m851_native_body_catalog.json';
export const M847_CATALOG_SHA='a70d15396af449001b455b9422e40ed237416e136cfbd2e759b964efef44f4ed';
const sources=new Map([
 ['2f672e0bed4067a1899d2d459e40172dfdc0d15d54dae713139ca9ac752d6a3e',['leishen_pf03_body.swf',15,
  [[0,17,'body','normal'],[1,16,'stage','normal'],[3,1,'static','normal'],[4,15,'stage','normal'],[6,15,'stage','normal'],[8,50,'stage','overlay'],[12,50,'stage','overlay']]]],
 ['1131cff6f4485b854f09ba15c8f104914e8d1e4e0739f40c7feb271ef91b4499',['sishen_pf01_body.swf',17,
  [[0,17,'body','normal'],[1,18,'stage','normal'],[3,1,'static','normal'],[5,17,'body','normal']]]],
 ['bdeae9d215eaa4e7b82550483bc16e1c8323ab09497b48ab52a0540efd2990e7',['shouwang_pf01_body.swf',1,
  [[0,1,'static','normal'],[1,8,'stage','normal'],[3,8,'stage','normal'],[5,1,'static','normal'],[7,50,'stage','normal'],[11,40,'stage','normal'],[15,16,'stage','normal'],[17,24,'stage','normal'],[19,16,'stage','normal'],[21,24,'stage','normal']]]],
]);
const finiteMatrix=m=>['a','b','c','d','x','y'].every(k=>Number.isFinite(m?.[k]));
export function isM847Body(d){
 const spec=sources.get(d?.sourceSha256);
 if(!spec||d.nativeCompositeSchema!=='m847-source-depths/v1'||d.mode!=='body-layers'
   ||d.rootFrameCount!==1||d.animation?.nativeEndExclusive!==spec[1]||d.layers?.length!==spec[2].length)return false;
 return spec[2].every(([depth,count,clock,blend],i)=>{
  const l=d.layers[i],root=l.rootPlacement;
  return l.sourceDepth===depth&&l.frames?.length===count&&l.nativeClock===clock&&l.nativeBlend===blend
   &&finiteMatrix(root)&&root.a===1&&root.b===0&&root.c===0&&root.d===1
   &&l.placements?.length===(depth===0?1:spec[1])&&l.placements.every(finiteMatrix);
 });
}
export function hasM847BodySource(catalog){
 return [...sources].some(([sha,[name]])=>catalog.assets?.['zh_CN/tank/body/'+name]?.sha256===sha);
}
let loading;
export async function loadM847BodyTimelines(url='./'+M847_CATALOG_FILE+'?v='+M847_CATALOG_SHA){
 if(!loading)loading=(async()=>{
  const response=await fetch(url,{cache:'default'});
  if(!response.ok)throw Error('Không tải được timeline thân tank.');
  const bytes=await response.arrayBuffer();
  const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
  if(sha!==M847_CATALOG_SHA)throw Error('Timeline thân tank chưa khớp source đã duyệt.');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 })().catch(e=>{loading=null;throw e;});
 return loading;
}
export function mergeM847BodyTimelines(catalog,extra){
 if(extra?.schemaVersion!==1||extra.stageFps!==24||extra.bindings?.length!==3
   ||new Set(extra.bindings.map(b=>b.sha256)).size!==3||extra.bindings.some(b=>
    !isM847Body(b.derived)||b.sha256!==b.derived.sourceSha256
    ||b.logical!=='zh_CN/tank/body/'+sources.get(b.sha256)?.[0]))
  throw Error('Cấu trúc timeline thân tank chưa khớp source gốc.');
 if(catalog.m847BodyTimelines===M847_CATALOG_SHA)return catalog;
 for(const b of extra.bindings)replaceNativeBodySource(catalog,b.sha256,b.derived);
 catalog.m847BodyTimelines=M847_CATALOG_SHA;return catalog;
}
export function m847BodyClock(view,d,bodyState,now){
 return isM847Body(d)?{...sourceBodyClock(view,bodyState,now),sourceDepths:true}:null;
}
export function m847LayerPlacement(layer,bodyFrame,rotation,frame){
 let m=layer.placements[Math.max(0,Math.min(layer.placements.length-1,bodyFrame))];
 const q=frame?.nativeAffineMatrix,root=layer.rootPlacement;
 if(q){
  if(!finiteMatrix(q)||![0x41,0x43].includes(frame.sourceFillType))return null;
  m={a:m.a*q.a+m.c*q.b,b:m.b*q.a+m.d*q.b,c:m.a*q.c+m.c*q.d,d:m.b*q.c+m.d*q.d,
   x:m.a*q.x+m.c*q.y+m.x,y:m.b*q.x+m.d*q.y+m.y};
 }
 const cos=Math.cos(rotation),sin=Math.sin(rotation);
 return {...m,preserveMatrix:true,x:root.x+cos*m.x-sin*m.y,y:root.y+sin*m.x+cos*m.y};
}
