import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {decodeCombatPacket} from '../www/html5/combat_protocol.js';
import {applyCombatPacket,createCombatState} from '../www/html5/combat_state.js';
import {loadArenaAssets} from '../www/html5/m840_arena_assets.js';
import {hydrateM6Catalog} from '../www/html5/m6_assets.js';
import {createBattleGeometry} from '../www/html5/battle_geometry.js';
import {arenaRanking,drawArenaProjectile} from '../www/html5/m840_arena_battle.js';
import {postmatchModel} from '../www/html5/m86_postmatch.js';
import {BattleInput} from '../www/html5/battle_input.js';
import {selectionMode} from '../www/html5/m6_control_contract.js';
const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url));
const extra=JSON.parse(read('www/html5/m840_event_maps_catalog.json'));
const event={v:1,sceneId:123,mode:'happy',begin:1000,end:241000,drops:[],lava:[],areas:[],loadouts:[]};
const bytes=p=>new TextEncoder().encode(JSON.stringify(p));
const makeState=()=>createCombatState({sceneId:123,mapId:80,characters:[{accountId:1,name:'A'},{accountId:2,name:'B'}]},1,0);
test('bounded arena extension rejects corrupt/oversized/unknown layouts',()=>{
 assert.equal(decodeCombatPacket(60010,bytes(event)).type,'arenaEvent');
 for(const p of [{...event,mode:'random'},{...event,drops:new Array(25).fill({})},{...event,lava:[[9,0,1,5]]},{...event,end:NaN},{...event,type:'sceneSelf'},{...event,loadouts:[{objectId:1,q:42,qUses:1,space:''}]}])assert.throws(()=>decodeCombatPacket(60010,bytes(p)),RangeError);
 assert.throws(()=>decodeCombatPacket(60010,new Uint8Array(16001)),RangeError);
 assert.throws(()=>decodeCombatPacket(60010,new Uint8Array([255])),RangeError);
});
test('native Happy scores preserve thousandths, tie order and authenticated roster',()=>{
 const data=new Uint8Array(26),v=new DataView(data.buffer);v.setUint16(0,3,true);for(const [i,id,score] of [[0,2,10000],[1,1,10000],[2,99,999999]]){v.setUint32(2+i*8,id,true);v.setInt32(6+i*8,score,true);}
 const p=decodeCombatPacket(1573,data),state=makeState();applyCombatPacket(state,p,1);
 assert.deepEqual(arenaRanking(state).map(r=>[r.id,r.score]),[[1,10],[2,10]]);
 assert.throws(()=>decodeCombatPacket(1573,data.slice(0,-1)),RangeError);
 v.setInt32(6,-1,true);assert.throws(()=>decodeCombatPacket(1573,data),RangeError);
});
test('event reducer isolates scenes and freezes final scores',()=>{
 const s=makeState();assert.equal(applyCombatPacket(s,{type:'arenaEvent',...event,sceneId:44},1),false);assert.equal(s.arenaEvent,null);
 applyCombatPacket(s,{type:'arenaEvent',...event},2);applyCombatPacket(s,{type:'happyScores',scores:[{accountId:1,score:20000}]},3);
 s.result={winCamp:3};applyCombatPacket(s,{type:'happyScores',scores:[{accountId:1,score:0}]},4);assert.equal(s.happyScores[1],20000);
 assert.equal(makeState().arenaEvent,null);
});
test('all added source assets match their byte hashes',()=>{
 for(const row of Object.values(extra.assets)){const data=read('www'+row.url);assert.equal(createHash('sha256').update(data).digest('hex'),row.sha256);assert.equal(data.length,row.bytes);}
});
test('lazy source-map merge resolves shared refs and source collision geometry',async t=>{
 const base=JSON.parse(gunzipSync(read('www/html5/m6_asset_catalog.json.gz')));
 for(const file of ['m89_pk_catalog.json','m810_modes_catalog.json','m81314_assets_catalog.json.gz']){
  const raw=read('www/html5/'+file),p=JSON.parse(file.endsWith('.gz')?gunzipSync(raw):raw);
  for(const [k,row] of Object.entries(p.assets||{}))if(!row.reuseM6)base.assets[k]=row;
  Object.assign(base.derivedAssets??={},p.derivedAssets||{});
  for(const [k,rows] of Object.entries(p.bindings||{}))Object.assign(base[k]??={},rows);
 }
 hydrateM6Catalog(base);
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>structuredClone(extra)}));
 await loadArenaAssets(base,hydrateM6Catalog);assert.equal(base.maps[80].width,1656);
 const g=createBattleGeometry(base.maps[80],base);assert.ok(g);assert.equal(Object.keys(base.dependencyManifests.runtime.npc).includes('2407'),true);
 assert.equal(base.buffs[10400312].fEffectValA,-.5);assert.equal(base.skills[1040061].iCoolTime,8000);
 const before=base.arenaPresentation;await loadArenaAssets(base,hydrateM6Catalog);assert.equal(before,base.arenaPresentation);
});
test('fireball sprite renders only the acknowledged event using verified native strip',()=>{
 const image={width:1074,height:303},draws=[];const view={width:1000,height:700,camera:{zoom:1},screenPoint:(x,y)=>({x,y}),prepared:{catalog:{arenaPresentation:extra}},store:{image:()=>image},surface:{draw:(i,p)=>draws.push(p)}};
 const bullet={templateId:1040061,startX:0,startY:0,destX:528,destY:0,speed:528,startedAt:0};
 assert.equal(drawArenaProjectile(view,{},bullet,500,'above-actors'),false);
 assert.equal(drawArenaProjectile(view,{arenaEvent:{mode:'fireball'}},bullet,500,'above-actors'),true);
 assert.equal(draws.length,1);assert.equal(draws[0].x,264);assert.equal(draws[0].sw,179);
});
test('individual result uses actual actor camp and final score, no team honors',()=>{
 const s=makeState();s.selfObjectId=1;s.actors[1]={objectId:1,accountId:1,camp:3};s.arenaEvent=event;s.happyScores={1:42000,2:9000};s.result={sceneId:123,winCamp:3,actors:[{accountId:1,camp:3,stats:[],tankId:10000019},{accountId:2,camp:4,stats:[],tankId:10000001}],escaped:[]};
 const model=postmatchModel(s);assert.equal(model.outcome,'win');assert.equal(model.self.eventPoints,42);assert.equal(model.self.eventRank,1);assert.deepEqual(model.honors,[]);
});
test('browser permits fireball Q through lava seal while other skills remain sealed',()=>{
 const state=makeState();state.arenaEvent={mode:'fireball'};state.selfObjectId=1;state.clock={serverTimeMs:'10000',receivedAt:0};
 const self={objectId:1,accountId:1,tankId:10000019,hp:100,mp:100,buffs:{7:{templateId:10400313,instanceId:7}}};
 state.skills={1:{0:{skillId:1040061,count:-1,endTime:'0',nextChargeTime:'0'},1:{skillId:1040061,count:-1,endTime:'0',nextChargeTime:'0'}}};
 const geometry={skillCatalog:extra.bindings.skills,buffCatalog:extra.bindings.buffs};const input={client:{sceneAssets:{catalog:{skills:geometry.skillCatalog}}}};
 assert.equal(BattleInput.prototype.resolveCast.call(input,0,0,{state,self,geometry}).ready,true);
 assert.equal(BattleInput.prototype.resolveCast.call(input,1,0,{state,self,geometry}).ready,false);
 for(const row of Object.values(extra.bindings.skills))assert.ok(selectionMode(row,row.nId),row.nId);
});
