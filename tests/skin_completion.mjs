import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import zlib from 'node:zlib';import crypto from 'node:crypto';
import {M6Assets,sceneDependencies} from '../www/html5/m6_assets.js';
import {M7Assets} from '../www/html5/m7_assets.js';import {M8UIAssets} from '../www/html5/m8_assets.js';
import {loadM821Skins,mergeM821Battle} from '../www/html5/m821_skin_completion.js';
const root=path.resolve(import.meta.dirname,'../www/html5');globalThis.fetch=async url=>{const f=path.join(root,String(url).split('?')[0].replace(/^.*\//,''));return new Response(fs.existsSync(f)?fs.readFileSync(f):zlib.gunzipSync(fs.readFileSync(f+'.gz')))};
globalThis.document={addEventListener(){},removeEventListener(){}};
const c=await new M6Assets().loadCatalog(),extra=await loadM821Skins();
const ui=new M8UIAssets();ui.preloadImages=async()=>{};await ui.load();
for(const t of extra.targets)test(`skin ${t.externalId} resolves its actual geometry, HUD, menu and scene preload`,()=>{
 const dep=c.dependencyManifests.tanks[t.tankId].skins[t.externalId];assert.equal(dep.nativeSupport,'ready');assert.deepEqual(dep.missing,[]);
 assert.ok(ui.hud.portraits[t.externalId]);assert.equal(ui.garage.skins.find(r=>r.itemId===t.itemId).ready,true);
 const scene={mapId:19,sceneType:2,characters:[{accountId:1,tankId:t.tankId,externalId:t.externalId,tankLevel:1}]};
 assert.equal(sceneDependencies(c,scene,1).supported,true);
 for(const logical of dep.logicalResources){const a=c.assets[logical];assert.ok(a?.exists,logical);if(/\.swf$/i.test(a.url))assert.ok(a.derived?.frames?.length,logical);}
});
test('Mikasa keeps all 720 distance-indexed rope frames and source hit/buff art',()=>{
 const a=c.assets['zh_CN/tank/bullet/swf/bullet_sanli02_pf01.swf'];assert.equal(a.derived.frames.length,720);assert.equal(a.derived.distanceFrameContract.temporalPlaybackAllowed,false);
 assert.deepEqual(a.derived.frames.map(f=>f.sourceFrame),Array.from({length:720},(_,i)=>i+1));
 assert.equal(c.exhibits[59121].resources.szBulletImage.sha256,a.sha256);
 assert.equal(c.buffs[474302].resources.szBuffSwf.logical,'zh_CN/swf/buff/buff_sanli02_pf01.swf');
 assert.ok(c.buffs[474302].canonicalNativeBuffIds.includes(352302));assert.equal(c.appearances[10648].body.frames.length,48);assert.equal(c.appearances[10648].cannon.frames[0].sourceFrame,5);
});
test('Pumpkin never borrows Fire Dance skill IDs',()=>{
 const dep=c.dependencyManifests.tanks[10000052].skins[10701];assert.deepEqual(dep.presentationRemap,{});
 assert.deepEqual(ui.garage.skinAttributes[10701].skills,{nSkill1:327201,nSkill2:327301,nSkill3:327101,nSkill4:327401,nSkill5:0});
 assert.equal(dep.typedIds.skill.some(id=>id>=648000&&id<649000),false);
 assert.equal(c.appearances[10701].body.source.sha256,c.appearances[10702].body.source.sha256);
});
test('new atlas pages and native portrait wrapper match their pinned hashes',()=>{
 const files=new Map();const walk=x=>{if(!x||typeof x!=='object')return;if(x.url?.startsWith('/html5/assets_m821/'))files.set(x.url,x.sha256);for(const y of Object.values(x))walk(y);};walk(extra);
 assert.ok(files.size>=9);for(const[url,sha]of files)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.resolve(root,'..'+url))).digest('hex'),sha,url);
 const m=extra.ui.nativePortraits[10648].nativeMovie;assert.equal(m.sourceTagStreamSha256,m.renderTagStreamSha256);
});
test('a changed skin preimage fails before any catalog mutation',async()=>{
 const before=structuredClone(c);delete before.m821Skins;
 const t=extra.targets[0];before.dependencyManifests.tanks[t.tankId].skins[t.externalId]=undefined;
 before.dependencyManifests.tanks[t.tankId].baseByExternal[t.baseExternal].nativeSupport='changed';const original=JSON.stringify(before);
 await assert.rejects(mergeM821Battle(before,extra),/base/);assert.equal(JSON.stringify(before),original);
});
test('repeat merge is stable and all tank skin manifests retain ready resources',async()=>{
 const original=JSON.stringify(c);await mergeM821Battle(c,extra);assert.equal(JSON.stringify(c),original);
 let total=0;for(const tank of Object.values(c.dependencyManifests.tanks))for(const dep of Object.values(tank.skins||{})){assert.equal(dep.nativeSupport,'ready');total++;}
 assert.equal(total,325);
});

test('all 91 tank defaults at six levels and all 325 skins have supported battle dependencies',()=>{
 // These are the existing server-approved base visuals, verified against both
 // staging and production. Old raw TankUp externals remain archival metadata.
 const base={10000002:833,10000063:453,10000090:723,10000105:872,10000103:825,10000107:866,10000096:782,10000060:10507,10000082:642,10000084:662,10000109:882,10000098:869,10000111:887};
 const scenarios=[];
 for(const row of Object.values(ui.garage.levels))if(c.dependencyManifests.tanks[row.tankId])scenarios.push({tankId:row.tankId,tankLevel:row.level,externalId:base[row.tankId]||row.externalId||0});
 for(const[tankId,tank]of Object.entries(c.dependencyManifests.tanks))for(const externalId of Object.keys(tank.skins||{}))scenarios.push({tankId:Number(tankId),tankLevel:1,externalId:Number(externalId)});
 assert.equal(Object.keys(c.dependencyManifests.tanks).length,91);assert.equal(scenarios.length,871);
 const missing=[];
 for(const tank of scenarios){const dep=sceneDependencies(c,{mapId:19,sceneType:2,characters:[{accountId:1,...tank}]},1);if(!dep.supported)missing.push({...tank,message:dep.message});}
 assert.deepEqual(missing,[]);
});
test('battle HUD catalog also contains the two native portraits',async()=>{const h=await new M7Assets().loadRoboCatalog();for(const t of extra.targets)assert.equal(h.portraits[t.externalId].externalId,t.externalId);});
