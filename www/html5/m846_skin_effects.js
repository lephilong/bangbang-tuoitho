// Exact original static/controlled bodies whose named effect child runs on
// its own stage timeline. No unverified source opts into this compositor.
import {replaceNativeBodySource,sourceBodyClock} from './m845_nested_body.js';
export const M846_CATALOG_SHA='32beda7235587bca7ed304a973e6b497b32121236e9cbaea39b841d492153895';
const sources=new Map([
  ['d62ba2b06ef4bc5847ee00653864ca51b5478be481f92f2b2095b6aa8915fd12',['gangtiexia_pf06_body.swf',1,12]],
  ['795724937a27220bd7b5c1a3f48e20339c6c269aecfe38bef68c15ed7f4e3759',['nangua_pf02_body.swf',1,24]],
  ['07706d1e5bf45a9de12d4879e4471fb1a49c2ea3c7262ffd42e989c9d83bc210',['heibao_pf01_body.swf',16,8]],
  ['05362fd1cd8c7886b20292c784eaedcfc405721eed45ef1c68d706303b357cd7',['niumo_body_pf02.swf',16,20]],
]);
let loading;
export function isM846Body(d){
  const spec=sources.get(d?.sourceSha256);
  if(!spec||d.nativeCompositeSchema!=='m846-independent-effects/v2'||d.mode!=='body-layers'
      ||d.rootFrameCount!==1||d.animation?.nativeEndExclusive!==spec[1]||d.layers?.length!==3)return false;
  return [['shadow',1,'static'],['base',spec[1],'body'],['effect',spec[2],'stage']].every(([name,count,clock],i)=>{
    const l=d.layers[i];return l.name===name&&l.frames?.length===count&&l.nativeClock===clock&&l.nativeBlend==='normal';
  });
}
export function hasM846BodySource(catalog){
  return [...sources].some(([sha,[name]])=>catalog.assets?.['zh_CN/tank/body/'+name]?.sha256===sha);
}
export async function loadM846SkinEffects(url=`./m846_skin_effects_catalog.json?v=${M846_CATALOG_SHA}`){
  if(!loading)loading=(async()=>{
    const response=await fetch(url,{cache:'default'});
    if(!response.ok)throw Error('Không tải được hiệu ứng skin gốc.');
    const bytes=await response.arrayBuffer(),sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
    if(sha!==M846_CATALOG_SHA)throw Error('Danh mục hiệu ứng skin chưa khớp source đã duyệt.');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  })().catch(error=>{loading=null;throw error;});
  return loading;
}
export function mergeM846SkinEffects(catalog,extra){
  if(extra?.schemaVersion!==1||extra.stageFps!==24||extra.bindings?.length!==4
      ||new Set(extra.bindings.map(b=>b.sha256)).size!==4||extra.bindings.some(b=>
        !isM846Body(b.derived)||b.sha256!==b.derived.sourceSha256
        ||b.logical!=='zh_CN/tank/body/'+sources.get(b.sha256)?.[0]))
    throw Error('Cấu trúc clip con của skin chưa khớp source gốc.');
  if(catalog.m846SkinEffects===M846_CATALOG_SHA)return catalog;
  for(const b of extra.bindings)replaceNativeBodySource(catalog,b.sha256,b.derived);
  catalog.m846SkinEffects=M846_CATALOG_SHA;
  return catalog;
}
export function m846BodyClock(view,d,bodyState,now){
  return isM846Body(d)?{...sourceBodyClock(view,bodyState,now),nativeAffine:true}:null;
}

/** Preserve the original bitmap-to-body matrix until the final draw. Baking
 * this placement before rotation resamples pixels twice and loses 0x43 fills. */
export function m846FramePlacement(d,layer,frame,rotation){
  const m=frame?.nativeAffineMatrix,p=layer?.placement;
  if(!isM846Body(d)||![0x41,0x43].includes(frame?.sourceFillType)
      ||!['a','b','c','d','x','y'].every(k=>Number.isFinite(m?.[k]))
      ||p?.a!==1||p?.b!==0||p?.c!==0||p?.d!==1||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
  const cos=Math.cos(rotation),sin=Math.sin(rotation);
  return {...m,preserveMatrix:true,x:p.x+cos*m.x-sin*m.y,y:p.y+sin*m.x+cos*m.y};
}
