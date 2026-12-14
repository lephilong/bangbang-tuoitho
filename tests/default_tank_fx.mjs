import assert from 'node:assert/strict';
import fs from 'node:fs';
import {nativeTankHalo} from '../www/html5/m83_tank_presentation.js';
import {nativeHaloBuffVector,prepareM83BattleHalo} from '../www/html5/m83_battle_halo.js';
const presentation=JSON.parse(fs.readFileSync(new URL('../www/html5/m83_presentation_catalog.json',import.meta.url)));
const garage=JSON.parse(fs.readFileSync(new URL('../www/html5/m8_garage_catalog.json',import.meta.url)));
const haloCatalog=JSON.parse(fs.readFileSync(new URL('../www/html5/m83_battle_halo_catalog.json',import.meta.url)));
import zlib from 'node:zlib';
let portraits=0;
for(const row of Object.values(garage.levels)){
 const tank={tankId:row.tankId,level:row.level,externalId:row.externalId||0,haloId:0};
 assert.equal(!!nativeTankHalo(presentation,tank),row.level===6,`Native LEVEL=6 effect: ${row.tankId}, level ${row.level}`);portraits++;
}
assert.equal(nativeTankHalo(presentation,{tankId:10000104,level:5,externalId:826,haloId:0}),null);
assert.equal(nativeTankHalo(presentation,{level:1,haloId:5500005}).itemId,5500005);
assert.equal(nativeTankHalo(presentation,{tankId:10000104,level:1,externalId:827}),null);
assert.equal(nativeTankHalo(presentation,{level:1},{clearEffect:true}),null);
const prepared={catalog:{aiNPCs:{42:{nType:4}}},m83BattleHalo:{byAccount:{1:{haloId:0,skinBuff:0}},itemBuffIds:haloCatalog.itemBuffIds}};
const parent={objectId:1,accountId:1,tankLevel:1,lastSnapshotAt:100,buffs:{skill:{templateId:1234}}};
const state={actors:{1:{...parent,tankLevel:6}}};
for(const level of [1,2,3,4,5,6]){
 const actor={...parent,tankLevel:level},before=JSON.stringify(actor);
 const buffs=nativeHaloBuffVector(actor,state,prepared);
 assert.equal(buffs.filter(b=>b.templateId===15001).length,level===6?1:0,`Native master FX at level ${level}`);
 if(level===6)assert.equal(buffs.find(b=>b.templateId===15001).presentationSource,'native-level6-halo');
 assert.equal(buffs[0].templateId,1234);assert.equal(JSON.stringify(actor),before);
}
for(const flag of ['dead','removed'])assert.equal(nativeHaloBuffVector({...parent,[flag]:true},state,prepared).length,1);
assert.equal(nativeHaloBuffVector({...parent,objectId:(1<<26)|1},state,prepared).length,1);
assert.equal(nativeHaloBuffVector({...parent,buffs:{a:{templateId:15001}}},state,prepared).length,1);
const shadow={objectId:(5<<26)|1,templateId:42,ownerId:1,buffs:{}};
assert.equal(nativeHaloBuffVector(shadow,state,prepared)[0].templateId,15001);
assert.deepEqual(nativeHaloBuffVector({...shadow,ownerId:99},state,prepared),[]);
prepared.m83BattleHalo.byAccount[1]={haloId:5500005,skinBuff:15004};
assert.deepEqual(nativeHaloBuffVector(parent,state,prepared).map(b=>b.templateId),[1234,15005]);
const nativeCatalog=JSON.parse(zlib.gunzipSync(fs.readFileSync(new URL('../www/html5/m6_asset_catalog.json.gz',import.meta.url))));
const loaded=[];const store={sceneGeneration:1,pinnedUrls:new Set(),activeLogical:new Set(),loadResource:async r=>loaded.push(r.logical),image:()=>({}),recordMissing:()=>assert.fail('Unexpected missing default asset')};
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>({ok:true,json:async()=>String(url).includes('battle_halo')?structuredClone(haloCatalog):presentation});
try{
 const preparedLow={supported:true,catalog:nativeCatalog};
 await prepareM83BattleHalo(store,preparedLow,{sceneId:1,characters:[{accountId:1,tankId:10000104,tankLevel:6,haloId:0,externalId:0}]});
 assert.ok(preparedLow.m83BattleHalo.readyBuffIds.includes(15001));
 assert.ok(loaded.includes(haloCatalog.buffs[15001].resource.logical));
}finally{globalThis.fetch=originalFetch;}
console.log(JSON.stringify({portrait_level_combinations:portraits,source_level6_master_only:true,equipment_priority:true,gameplay_state_unchanged:true,npc_dead_and_orphan_guards:true}));
