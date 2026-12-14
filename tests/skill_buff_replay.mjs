import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {BattleView} from '../www/html5/battle_view.js';
import {BattleAssets} from '../www/html5/battle_assets.js';
import {hydrateM6Catalog} from '../www/html5/m6_assets.js';
import {createCombatState,applyCombatPacket} from '../www/html5/combat_state.js';
import {NativeEffectClock} from '../www/html5/m83_effect_timeline.js';

const catalog=hydrateM6Catalog(JSON.parse(zlib.gunzipSync(fs.readFileSync(
  new URL('../www/html5/m6_asset_catalog.json.gz',import.meta.url)))));
const kits=[['Iron Man',10000001,363301],['Groot',10000002,416401],['Kakashi',10000055,330402]];
function fixture(tankId,templateId){
  const makeBuff=instanceId=>({instanceId,templateId,casterId:1,stackCount:1});
  const state=createCombatState({sceneId:7,mapId:19,roomType:1,
    characters:[{accountId:1,tankId,tankLevel:1,externalId:0}],
    self:{objectId:1,accountId:1,x:200,y:200,hp:100,maxHp:100,camp:1,buffs:[makeBuff(91)]}},1,0);
  const store=new BattleAssets();store.catalog=catalog;store.loadResource=async()=>{};
  let frame=null;
  const view={client:{combat:state},prepared:{catalog},store,buffFirstSeen:new Map(),
    effects:{normalClock:new NativeEffectClock()},drawnResources:new Map(),
    drawSequence:(sequence,index)=>{frame=index;return true;},recordResourceDraw:()=>{}};
  const draw=now=>{const actor=state.actors[1];
    BattleView.prototype.drawBuffs.call(view,actor,{x:200,y:200},0,0,now,false,1);
    return frame;
  };
  return {state,draw,add:(id,now)=>applyCombatPacket(state,{type:'buffAdd',objectId:1,buff:makeBuff(id),durationMs:3000},now),
    remove:(id,now)=>applyCombatPacket(state,{type:'buffRemove',objectId:1,instanceId:id},now)};
}
for(const [name,tankId,buffId]of kits){
  test(`${name}: replacing the sole native buff restarts its skill movie`,()=>{
    const f=fixture(tankId,buffId);assert.equal(f.draw(0),0);assert.ok(f.draw(500)>0);
    f.add(91,550);
    assert.deepEqual(f.state.actors[1].buffPresentation.nativeHistory.slice(-2).map(e=>e.operation),['remove','add']);
    assert.equal(f.state.actors[1].buffPresentation.nativeHistory.at(-1).receivedAt,550);
    const before=JSON.stringify(f.state);
    assert.equal(f.draw(550),0,'S1558 REMOVE + ADD must create a fresh AutoCenterLoader');
    assert.equal(JSON.stringify(f.state),before,'Rendering must not change combat state');
  });
  test(`${name}: remove and reapply between two rendered frames restarts the movie`,()=>{
    const f=fixture(tankId,buffId);f.draw(0);f.draw(500);f.remove(91,550);f.add(92,550);
    assert.equal(f.draw(550),0,'A drained packet batch must not retain the removed movie');
  });
  test(`${name}: overlapping instances share one continuously playing movie`,()=>{
    const f=fixture(tankId,buffId);f.draw(0);const frame=f.draw(500);f.add(92,500);
    assert.equal(f.draw(500),frame,'An additional reference must not restart the movie');
    f.remove(91,520);assert.equal(f.draw(520),frame,'Removing one reference must keep the original movie');
    f.remove(92,550);f.add(93,550);assert.equal(f.draw(550),0);
  });
  test(`${name}: refreshing the timer and replacing one of two references preserve playback`,()=>{
    const f=fixture(tankId,buffId);f.draw(0);const frame=f.draw(500);
    applyCombatPacket(f.state,{type:'buffTime',instanceId:91,remainingMs:3000,stackCount:1},500);
    assert.equal(f.draw(500),frame,'S1581 does not recreate a movie');
    f.add(92,500);f.add(91,500);assert.equal(f.draw(500),frame);
  });
}
test('a pruned journal still detects a fresh skill movie after an unseen packet batch',()=>{
  const f=fixture(10000001,363301);f.draw(0);f.draw(500);
  for(let i=0;i<140;i++)applyCombatPacket(f.state,{type:'buffAdd',objectId:1,
    buff:{instanceId:200,templateId:363302,casterId:1,stackCount:1},durationMs:3000},510+i/10);
  assert.ok(f.state.actors[1].buffPresentation.nativeHistory[0].sequence>1);
  f.remove(91,550);f.add(92,550);assert.equal(f.draw(550),0);
});
