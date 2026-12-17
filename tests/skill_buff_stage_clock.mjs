import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {BattleView} from '../www/html5/battle_view.js';
import {BattleAssets} from '../www/html5/battle_assets.js';
import {hydrateM6Catalog} from '../www/html5/m6_assets.js';
import {NativeEffectClock,NATIVE_EFFECT_TICK_MS} from '../www/html5/m83_effect_timeline.js';
import {resourceSequence} from '../www/html5/battle_effects.js';
import {nativeBuffMovieSample} from '../www/html5/m844_buff_timeline.js';

const catalog=hydrateM6Catalog(JSON.parse(zlib.gunzipSync(fs.readFileSync(
  new URL('../www/html5/m6_asset_catalog.json.gz',import.meta.url)))));

function fixture(templateId){
  const row=catalog.buffs[templateId],store=new BattleAssets();store.catalog=catalog;
  store.loadResource=async()=>{};
  const actor={objectId:1,lifeEpoch:1,buffs:{one:{templateId,instanceId:91,casterId:1,receivedAt:0}}};
  const frames=[];
  const view={client:{combat:{actors:{1:actor},objects:{}}},prepared:{catalog},store,
    buffFirstSeen:new Map(),effects:{normalClock:new NativeEffectClock()},drawnResources:new Map(),
    drawSequence:(sequence,index)=>{frames.push(index);return true;},recordResourceDraw:()=>{}};
  const draw=now=>{
    BattleView.prototype.drawBuffs.call(view,actor,{x:0,y:0},0,0,now,[1,2].includes(Number(row.iBuffLayer)),1);
    return frames.at(-1);
  };
  return {draw,actor,view,sequence:resourceSequence(store,row.resources.szBuffSwf)};
}

for(const [name,buffId,count] of [
  ['Groot filtered armor-break',416415,15],
  ['Iron Man skill',363301,24],
  ['Kakashi lightning',330402,7],
  ['Sima nested orb',373202,16],
  ['Sima skin nested orb',615202,16],
])test(`${name}: a slow frame advances one authored frame and looping includes the last frame`,()=>{
  const f=fixture(buffId),before=JSON.stringify(f.actor);
  assert.equal(f.draw(0),0);
  assert.equal(f.draw(500),1,'AutoCenterLoader must not skip twelve source frames after one slow render');
  assert.equal(f.draw(500),1,'Repeated passes in one stage tick must share their sample');
  assert.equal(f.draw(30000),2,'A background pause must not consume the remaining clip');
  for(let i=3;i<=count;i++){
    const now=30000+(i-2)*NATIVE_EFFECT_TICK_MS;
    assert.equal(f.draw(now),i%count);
    assert.equal(f.draw(now),i%count);
  }
  assert.equal(JSON.stringify(f.actor),before,'Graphics must not change native buff state');
});

test('Groot one-frame healing buff remains a static source movie',()=>{
  const f=fixture(416104);
  assert.deepEqual([0,500,30000].map(f.draw),[0,0,0]);
});

test('an unverified SWF or truncated root cannot opt into the audited buff clock',()=>{
  const base=fixture(416415).sequence;
  for(const mutate of [
    s=>{s.source.sha256='0'.repeat(64);s.derived.sourceSha256=s.source.sha256;},
    s=>{s.derived.sourceSha256='0'.repeat(64);},
    s=>{s.frames.pop();},
    s=>{s.derived.rootFrameCount--;},
  ]){
    const sequence=structuredClone(base);mutate(sequence);
    assert.equal(nativeBuffMovieSample(sequence,{},0),null);
  }
});

test('the nested buff clock requires an intact independent child and identity root',()=>{
  const base=fixture(373202).sequence;
  for(const mutate of [
    s=>{delete s.derived.layers;},
    s=>{s.derived.layers[0].placement.x=3;},
    s=>{s.derived.rootFireTransforms[3].a=2;},
    s=>{s.derived.layers[0].sourceFrameCount=10;},
    s=>{s.derived.layers[0].frames[2].sx++;},
  ]){
    const sequence=structuredClone(base);mutate(sequence);
    assert.equal(nativeBuffMovieSample(sequence,{},0),null);
  }
});
