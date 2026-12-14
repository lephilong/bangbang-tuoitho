// Two source-backed cosmetic closures. Combat, inventory and economy stay native.
import {m81333ValueSha} from './m81333_skins.js';
export const M821_SKIN_SHA256='357b8fdf084fea9d2c8a48cb4729bb13b190b0874ab5d0439bf4c0254e28f8ef';
const TARGETS=[[10000078,10648,2907813],[10000052,10701,2905221]];
let pending;
const fail=label=>{throw new Error(`Tài nguyên skin chưa khớp nguồn đã kiểm: ${label}.`);};
export async function loadM821Skins(){
  return pending ||= (async()=>{
    const response=await fetch(`./m821_skin_completion_catalog.json?v=${M821_SKIN_SHA256}`);if(!response.ok)fail('danh mục');
    const bytes=await response.arrayBuffer();const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
    if(hash!==M821_SKIN_SHA256)fail('hash danh mục');
    const extra=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(extra.schemaVersion!==1||JSON.stringify(extra.targets.map(t=>[t.tankId,t.externalId,t.itemId]))!==JSON.stringify(TARGETS))fail('phạm vi');
    for(const t of extra.targets)if(t.dependency.nativeSupport!=='ready'||t.dependency.missing.length)fail(`phụ thuộc ${t.externalId}`);
    return extra;
  })().catch(error=>{pending=null;throw error;});
}
async function guard(value,expected,label){if((value==null?null:await m81333ValueSha(value))!==expected)fail(label);}
export async function mergeM821Battle(catalog,extra){
  if(catalog.m821Skins===M821_SKIN_SHA256)return catalog;
  for(const t of extra.targets){const tank=catalog.dependencyManifests.tanks[t.tankId],g=extra.guards.targets[t.externalId];
    await guard(tank.baseByExternal[t.baseExternal],g.base,`base/${t.tankId}`);await guard(tank.skins[t.externalId],g.skin,`skin/${t.externalId}`);}
  for(const[k,g]of Object.entries(extra.guards.assets))await guard(catalog.assets[k],g,k);
  for(const[table,rows]of Object.entries(extra.guards.bindings))for(const[id,g]of Object.entries(rows))await guard(catalog[table]?.[id],g,`${table}/${id}`);
  for(const[kind,rows]of Object.entries(extra.guards.runtime))for(const[id,g]of Object.entries(rows))await guard(catalog.dependencyManifests.runtime[kind]?.[id],g,`${kind}/${id}`);
  for(const[id,g]of Object.entries(extra.guards.links))await guard(catalog.linkBindings.exhibits[id],g,`link/${id}`);
  for(const t of extra.targets)for(const k of t.dependency.logicalResources)if(!(extra.assets[k]||catalog.assets[k])?.exists)fail(k);
  // All preimage checks complete before any mutation.
  Object.assign(catalog.assets,structuredClone(extra.assets));
  for(const[table,rows]of Object.entries(extra.bindings))Object.assign(catalog[table],structuredClone(rows));
  for(const[kind,rows]of Object.entries(extra.runtime))Object.assign(catalog.dependencyManifests.runtime[kind],structuredClone(rows));
  Object.assign(catalog.linkBindings.exhibits,structuredClone(extra.linkBindings.exhibits));
  for(const t of extra.targets){const tank=catalog.dependencyManifests.tanks[t.tankId];tank.skins={...tank.skins,[t.externalId]:structuredClone(t.dependency)};}
  catalog.m821Skins=M821_SKIN_SHA256;return catalog;
}
async function guardHud(hud,extra){for(const[id,g]of Object.entries(extra.guards.portraits))await guard(hud.portraits[id],g,`portrait/${id}`);}
function writeHud(hud,extra){Object.assign(hud.portraits,structuredClone(extra.ui.portraits));hud.m821Skins=M821_SKIN_SHA256;}
export async function mergeM821Hud(hud,extra){if(hud.m821Skins===M821_SKIN_SHA256)return hud;await guardHud(hud,extra);writeHud(hud,extra);return hud;}
export async function mergeM821Menus(ui,extra){
  if(ui.m821Skins===M821_SKIN_SHA256)return ui;
  await guardHud(ui.hud,extra);
  for(const t of extra.targets){await guard(ui.garage.items[t.itemId],extra.guards.items[t.itemId],`item/${t.itemId}`);await guard(ui.garage.skins.filter(r=>r.itemId===t.itemId),extra.guards.skins[t.itemId],`skin item/${t.itemId}`);}
  for(const[id,g]of Object.entries(extra.guards.skinAttributes))await guard(ui.garage.skinAttributes[id],g,`slots/${id}`);
  if(ui.presentation.portraits[10648])fail('native portrait collision');
  for(const t of extra.targets)if(ui.pve.bindings.appearances[t.externalId])fail(`menu appearance collision/${t.externalId}`);
  writeHud(ui.hud,extra);
  Object.assign(ui.garage.skinAttributes,structuredClone(extra.ui.skinAttributes));
  const rows=new Map(extra.ui.skins.map(r=>[r.itemId,r]));ui.garage.skins=ui.garage.skins.map(r=>rows.has(r.itemId)?structuredClone(rows.get(r.itemId)):r);
  Object.assign(ui.presentation.portraits,structuredClone(extra.ui.nativePortraits));
  // loadPveCatalog caches this source object for the later battle load too.
  // Keep menu additions local: otherwise menu-first startup changes the exact
  // preimage that mergeM821Battle must verify before accepting either skin.
  ui.pve={...ui.pve,bindings:{...ui.pve.bindings,
    appearances:{...ui.pve.bindings.appearances,...structuredClone(extra.bindings.appearances)}}};
  for(const[k,a]of Object.entries(extra.assets))ui.resources.set(k,structuredClone(a));
  ui.m821Skins=M821_SKIN_SHA256;return ui;
}
