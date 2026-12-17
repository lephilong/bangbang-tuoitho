import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {createHash} from 'node:crypto';
import {M8UIAssets} from '../www/html5/m8_assets.js';
import {hydrateM6Catalog} from '../www/html5/m6_assets.js';
import {mergePveCatalog} from '../www/html5/m81314_assets.js';
import {PVE_MENU_SHA256,PVE_MENU_SOURCE_SHA256} from '../www/html5/m852_menu_assets.js';
import {pveCards} from '../www/html5/m81314_pve.js';
const root=path.resolve(import.meta.dirname,'../www/html5');
globalThis.document={addEventListener(){},removeEventListener(){}};
const fetched=[];
globalThis.fetch=async url=>{
 const name=String(url).split('?')[0].replace(/^.*\//,'');fetched.push(name);
 const file=path.join(root,name);
 return new Response(fs.existsSync(file)?fs.readFileSync(file):zlib.gunzipSync(fs.readFileSync(file+'.gz')));
};
test('opening the game does not download the combat-only PvE timelines',async()=>{
 const ui=new M8UIAssets();ui.preloadImages=async()=>{};await ui.load();
 assert.equal(fetched.includes('m81314_assets_catalog.json'),false,'63 MB of combat timelines must not block login/lobby');
 assert.equal(Object.keys(ui.pve.maps).length,49);
 assert.ok(ui.garage.skins.find(s=>s.externalId===10648).ready);
 assert.ok(ui.garage.skins.find(s=>s.externalId===10701).ready);
});
test('the small menu document preserves source rules, map choices and UI timelines',()=>{
 const raw=zlib.gunzipSync(fs.readFileSync(path.join(root,'m81314_assets_catalog.json.gz')));
 const bytes=fs.readFileSync(path.join(root,'m852_pve_menu_catalog.json'));
 assert.equal(createHash('sha256').update(raw).digest('hex'),PVE_MENU_SOURCE_SHA256);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),PVE_MENU_SHA256);
 assert.ok(bytes.length<11_000_000);assert.ok(zlib.gzipSync(bytes).length<1_100_000);
 const original=JSON.parse(raw),menu=JSON.parse(bytes);
 assert.deepEqual(menu.templates,original.templates);
 assert.deepEqual(menu.supportedSkins,original.supportedSkins);
 const choices=catalog=>pveCards(catalog).map(({map,...choice})=>choice);
 assert.deepEqual(choices(menu),choices(original));
 for(const [id,row] of Object.entries(original.companions))
  for(const key of ['icon','inventoryIcon','rawItem','rawBooster'])assert.deepEqual(menu.companions[id][key],row[key],`${id}/${key}`);
 for(const [id,frames] of Object.entries(menu.derivedAssets))assert.deepEqual(frames,original.derivedAssets[id]);
 assert.deepEqual(hydrateM6Catalog(menu).ui,hydrateM6Catalog(original).ui);
 assert.throws(()=>mergePveCatalog({},menu,menu.source.m6CatalogSha256),'menu metadata must never enter the combat catalog');
});
test('a modified menu transport fails source verification',async()=>{
 const fetchOriginal=globalThis.fetch;
 try{
  globalThis.fetch=async()=>new Response('{}');
  const isolated=await import('../www/html5/m852_menu_assets.js?invalid-transport');
  await assert.rejects(isolated.loadPveMenuCatalog(),/phiên bản/);
 }finally{globalThis.fetch=fetchOriginal;}
});

test('boot has one stylesheet request instead of a blocking burst of small files',()=>{
 const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const styles=[...index.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)];
 assert.equal(styles.length,1,'a stalled stylesheet in the old 32-request burst blocked module execution for >40s');
});
