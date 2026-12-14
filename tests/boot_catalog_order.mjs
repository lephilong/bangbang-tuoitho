import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';
import {M8UIAssets,M8BattleAssets} from '../www/html5/m8_assets.js';
import {loadPveCatalog} from '../www/html5/m81314_assets.js';
const root=path.resolve(import.meta.dirname,'../www/html5');
globalThis.fetch=async url=>{const f=path.join(root,String(url).split('?')[0].replace(/^.*\//,''));return new Response(fs.existsSync(f)?fs.readFileSync(f):zlib.gunzipSync(fs.readFileSync(f+'.gz')))};
globalThis.document={addEventListener(){},removeEventListener(){}};
const menu=()=>{const ui=new M8UIAssets();ui.preloadImages=async()=>{};return ui;};
test('the login/menu load leaves shared PvE appearances unchanged before the first battle',async()=>{
 const source=(await loadPveCatalog()).catalog;assert.equal(source.bindings.appearances[10648],undefined);assert.equal(source.bindings.appearances[10701],undefined);
 const ui=menu();await ui.load();assert.ok(ui.pve.bindings.appearances[10648]);assert.ok(ui.pve.bindings.appearances[10701]);
 assert.equal(source.bindings.appearances[10648]===undefined,true,'menu must not inject skin geometry into the cached source sidecar');assert.equal(source.bindings.appearances[10701],undefined);
 const battle=await new M8BattleAssets().loadCatalog();for(const[id,ext]of [[10000078,10648],[10000052,10701]])assert.equal(battle.dependencyManifests.tanks[id].skins[ext].nativeSupport,'ready');
 const again=menu();await again.load();assert.equal(again.garage.skins.find(r=>r.externalId===10648).ready,true);
});
