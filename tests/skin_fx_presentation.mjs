import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {M8UIAssets} from '../www/html5/m8_assets.js';
import {BattleView} from '../www/html5/battle_view.js';
const presentation=JSON.parse(fs.readFileSync(new URL('../www/html5/m83_presentation_catalog.json',import.meta.url)));
const context=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(value,key)=>key in value?value[key]:()=>{}});
class Node {
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.style={};this.dataset={};this.className='';this.classList={add:(name)=>this.className+=' '+name};}
  append(...nodes){this.children.push(...nodes);}
  setAttribute(key,value){this[key]=value;}
  getContext(){return context;}
}
globalThis.document={createElement:tag=>new Node(tag)};
const descendants=node=>[node,...node.children.flatMap(descendants)];
function preview(externalId,tank,options={}){
  const entries=[];const assets={presentation,hud:{portraits:{[externalId]:{asset:{url:'/original.png',width:200,height:200}}}},animations:new Set(),drawPortrait:entry=>entries.push(entry),schedule(){}};
  return {host:M8UIAssets.prototype.createPortrait.call(assets,externalId,{tank,animate:true,...options}),entries,assets};
}
for(const preferNative of [false,true])test(`small room portraits preserve required native child timelines (preferNative=${preferNative})`,()=>{
 const id=10667,calls=[];
 const assets={presentation,hud:{portraits:{[id]:{animation:{frames:[{}],frameMs:1000/24}}}},animations:new Set(),drawPortrait(){},schedule(){},
  menuAnimations:{image(asset,alt,cls,options){calls.push({asset,options});return new Node('span');}}};
 M8UIAssets.prototype.createPortrait.call(assets,id,{size:100,animate:true,preferNative,clearEffect:true});
 assert.equal(calls.length,1,'A small CSS size cannot replace required native masks/child playback');
 assert.equal(calls[0].asset.logical,presentation.portraits[id].logical);
});
for(const quality of [2,3,4,5])test(`skin tier ${quality} preserves its source body without equipping a halo`,()=>{
  const [tankId,rows]=Object.entries(presentation.skinCandidates).find(([,rows])=>rows.some(row=>row.quality===quality));
  const skin=rows.find(row=>row.quality===quality),{host}=preview(skin.externalId,{tankId:Number(tankId),level:1,externalId:0,haloId:0});
  assert.equal(host.dataset.nativeHaloId,undefined);assert.equal(Number(host.dataset.skinQuality),quality);
});
test('native portrait layers play without generated particles or bitmap bobbing',()=>{
  const {host,entries}=preview(1,{tankId:10000001,level:6,externalId:1,haloId:0});
  const nodes=descendants(host);assert.ok(entries.length>0,'original halo timelines remain registered');
  assert.equal(nodes.filter(node=>node.tagName==='CANVAS').length,0);
  assert.equal(nodes.some(node=>/m83-(halo-aura|skin-spark|skin-sweep)|m8-portrait-bitmap-animated/.test(node.className)),false);
});
test('clearEffect suppresses every portrait effect and explicit custom halo keeps priority',()=>{
  const cleared=preview(1,{level:1},{clearEffect:true});assert.equal(cleared.host.dataset.nativeHaloId,undefined);
  assert.equal(cleared.entries.length,0);assert.equal(descendants(cleared.host).some(node=>node.tagName==='CANVAS'),false);
  const custom=preview(1,{level:1,haloId:5500005});assert.equal(custom.host.dataset.nativeHaloId,'5500005');
});
for(const secondary of [false,true])test(`battle native aura is submitted once at full authored scale (secondary=${secondary})`,()=>{
  const calls=[],particles=[],actor={objectId:1,lifeEpoch:1,buffs:{}},sequence={frames:[{},{}],frameMs:1000/24};
  const buff={templateId:15004,receivedAt:0,presentationSource:'native-character-halo',secondarySkinAura:secondary};
  const view={prepared:{catalog:{buffs:{15004:{iBuffLayer:1,nFollowType:0,resources:{szBuffSwf:{url:'/native.png',width:200,height:200}}}}}},
    client:{combat:{actors:{1:actor},objects:{}}},_frameHaloCache:new Map([[1,[buff]]]),store:{source:resource=>resource,derived:()=>null,image:()=>({}),loadResource:async()=>{}},
    effects:{normalClock:{sample:()=>0}},buffFirstSeen:new Map(),drawnResources:new Map(),camera:{zoom:1},screenPoint:(x,y)=>({x,y}),
    surface:{draw:(...args)=>particles.push(args)},drawSequence:(...args)=>{calls.push(args);return true;},recordResourceDraw(){}};
  // resourceSequence accepts a plain decoded bitmap as its single frame.
  BattleView.prototype.drawBuffs.call(view,actor,{x:100,y:100},0,0,0,true,1);
  assert.equal(calls.length,1);assert.equal(calls[0][5],1);assert.equal(calls[0][6].scaleX??1,1);assert.equal(particles.length,0);
});

import {nativeHaloBuffVector,nativeHaloSample} from '../www/html5/m83_battle_halo.js';
test('skin quality cannot fabricate a battle buff and native buffs are retained',()=>{
  const actor={objectId:1,accountId:1,tankLevel:1,buffs:{native:{templateId:15004}}};
  const state={actors:{1:actor}},prepared={m83BattleHalo:{byAccount:{1:{haloId:0,tankLevel:1,skinBuff:15005}},itemBuffIds:{5500005:15005}}};
  assert.deepEqual(nativeHaloBuffVector(actor,state,prepared),[{templateId:15004}]);
  actor.buffs={};assert.deepEqual(nativeHaloBuffVector(actor,state,prepared),[]);
  actor.tankLevel=6;assert.equal(nativeHaloBuffVector(actor,state,prepared)[0].templateId,15001);
  prepared.m83BattleHalo.byAccount[1].haloId=5500005;assert.equal(nativeHaloBuffVector(actor,state,prepared)[0].templateId,15005);
});
test('native halo keeps its final source frame then wraps at24fps',()=>{
 const sequence={frames:[{},{},{}],derived:{nativeConsumer:'AutoCenterLoader',rootFrameCount:3}},first={};
 assert.deepEqual([0,1,2,3,4].map(tick=>nativeHaloSample(sequence,first,tick).index),[0,1,2,0,1]);
 assert.equal(nativeHaloSample(sequence,first,0).cycleMs,125);
});
