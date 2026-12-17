// One source-audited composite. Descendant clips stay independent of the
// SwfBodyStateProxy-controlled parent; masks/filters are baked per depth group.
export const M845_BODY_SOURCE_SHA='568dae39787bf5fb72d14febe7c82c4dcf14890d88eb8cb428b0b7b4affac1a4';
export const M845_CATALOG_FILE='m846_groot_rotation_catalog.json';
export const M845_CATALOG_SHA='17086689e8add64516fd73d0160730629ca05b80f3661e028045147727ffdaca';
const LOGICAL='zh_CN/tank/body/shuren_pf01_body.swf';
const GROUPS=[['shadow',1,'static','normal'],['base',1,'static','normal'],['leaves',40,'stage','normal'],
  ['masked-add',100,'body','add'],['glow',25,'stage','normal'],['masked-top',100,'body','normal']];
let loading;
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
  .map(value=>value.toString(16).padStart(2,'0')).join('');
const images=d=>[d?.asset,...(d?.assets||[]),...(d?.layers||[]).flatMap(l=>[l.asset,...(l.assets||[])])].filter(Boolean);

export function isM845Body(d){
  return d?.sourceSha256===M845_BODY_SOURCE_SHA && d.nativeCompositeSchema==='m845-groot-body/v1'
    && d.mode==='body-layers' && d.rootFrameCount===1 && d.animation?.nativeEndExclusive===100
    && d.layers?.length===GROUPS.length
    && GROUPS.every(([name,count,clock,blend],i)=>{
      const l=d.layers[i];return l.name===name && l.frames?.length===count
        && l.nativeClock===clock && l.nativeBlend===blend;
    });
}

export async function loadM845NestedBody(url=`./${M845_CATALOG_FILE}?v=${M845_CATALOG_SHA}`){
  if(!loading)loading=(async()=>{
    const response=await fetch(url,{cache:'default'});
    if(!response.ok)throw Error('Không tải được clip con của thân tank.');
    const bytes=await response.arrayBuffer();
    if(await digest(bytes)!==M845_CATALOG_SHA)throw Error('Danh mục clip con chưa khớp nguồn đã kiểm tra.');
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  })().catch(error=>{loading=null;throw error;});
  return loading;
}

/** Only the exact source artwork changes. Canonical IDs, templates and skill
 * fields stay intact. Preload manifests must describe the new actual pages. */
export function mergeM845NestedBody(catalog,extra){
  if(extra?.schemaVersion!==1 || extra.logical!==LOGICAL || extra.stageFps!==24
      || extra.sourceSha256!==M845_BODY_SOURCE_SHA || !isM845Body(extra.derived))
    throw Error('Cấu trúc clip con của thân tank chưa khớp nguồn.');
  if(catalog.m845NestedBody===M845_CATALOG_SHA)return catalog;
  replaceNativeBodySource(catalog,M845_BODY_SOURCE_SHA,extra.derived);
  catalog.m845NestedBody=M845_CATALOG_SHA;
  return catalog;
}

/** Callers supply their own exact-source allowlist and verified catalog. */
export function replaceNativeBodySource(catalog,sourceSha,derived){
  const oldAssets=new Map(),newAssets=new Map(images(derived).map(a=>[a.url,a]));
  const matches=d=>d?.sourceSha256===sourceSha;
  for(const source of Object.values(catalog.assets||{}))if(source.sha256===sourceSha){
    for(const asset of images(source.derived))oldAssets.set(asset.url,asset);
    source.derived=derived;
  }
  for(const appearance of Object.values(catalog.appearances||{}))if(matches(appearance.body?.derived)){
    for(const asset of images(appearance.body.derived))if(!newAssets.has(asset.url))oldAssets.set(asset.url,asset);
    appearance.body.derived=derived;
  }
  const seen=new WeakSet();
  const update=value=>{
    if(!value||typeof value!=='object'||seen.has(value))return;seen.add(value);
    if(Array.isArray(value.imageUrls) && value.imageUrls.some(url=>oldAssets.has(url))){
      const old=value.imageUrls.filter(url=>oldAssets.has(url));
      value.imageUrls=[...new Set([...value.imageUrls.filter(url=>!oldAssets.has(url)),...newAssets.keys()])].sort();
      if(Array.isArray(value.assetUrls))value.assetUrls=[...new Set([...value.assetUrls.filter(url=>!oldAssets.has(url)),...newAssets.keys()])].sort();
      if(Number.isFinite(value.decodedImageBytes))value.decodedImageBytes+=
        [...newAssets.values()].reduce((n,a)=>n+a.width*a.height*4,0)-old.reduce((n,url)=>n+oldAssets.get(url).width*oldAssets.get(url).height*4,0);
    }
    for(const v of Object.values(value))if(v&&typeof v==='object')update(v);
  };
  update(catalog.dependencyManifests);
  return catalog;
}

export function m845BodyClock(view,d,bodyState,now){
  if(!isM845Body(d))return null;
  return sourceBodyClock(view,bodyState,now);
}

export function sourceBodyClock(view,bodyState,now){
  const tick=view.effects.normalClock.sample(now),key=bodyState.key;
  const generation=bodyState.native?.generation??0;
  const states=view.nestedBodyStarts ||= new Map();
  let state=states.get(key);
  if(!state || state.generation!==generation){state={generation,startTick:tick};states.set(key,state);}
  return {normalTicks:Math.max(0,tick-state.startTick),generation};
}

// Visibility only hides the native display object. Retire its clock on life
// or component replacement, not when fog temporarily removes it from drawing.
export function pruneM845BodyClocks(states,state,changeOf){
  for(const key of states.keys()){
    const [id,epoch,change]=String(key).split(':').map(Number);
    const actor=state.actors[String(id)]||state.objects[String(id)];
    if(!actor||actor.removed||actor.dead||actor.lifeEpoch!==epoch||changeOf(actor)!==change)states.delete(key);
  }
}
