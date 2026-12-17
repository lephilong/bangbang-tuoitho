import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {BattleView} from '../www/html5/battle_view.js';
import {NativeEffectClock,NATIVE_EFFECT_TICK_MS} from '../www/html5/m83_effect_timeline.js';
import {isM847Body,mergeM847BodyTimelines,M847_CATALOG_SHA,M847_CATALOG_FILE,m847LayerPlacement,loadM847BodyTimelines} from '../www/html5/m847_body_timelines.js';
const bytes=fs.readFileSync(new URL('../www/html5/'+M847_CATALOG_FILE,import.meta.url)),extra=JSON.parse(bytes);
test('already-open M847 tabs retain their published immutable catalog',()=>{
 const raw=fs.readFileSync(new URL('../www/html5/m847_complex_body_catalog.json',import.meta.url));
 assert.equal(createHash('sha256').update(raw).digest('hex'),'66e9b8130b51f7b2a38f30e180479911487292f41ea8ee6e19336f571cbeed81');
 const native=fs.readFileSync(new URL('../www/html5/m848_native_body_catalog.json',import.meta.url));
 assert.equal(createHash('sha256').update(native).digest('hex'),'431afae5d0d493a23ca9a2e0ce087fefd4a817de1faca584ea2fab7c75e9b0b1');
});
for(const b of extra.bindings)test(b.logical+': held parent retains independent phases and authored per-pose matrices',()=>{
 const submitted=[],view={bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()},
 store:{recordMissing(){}},drawFrame:(asset,frame,x,y,rotation,alpha,placement,blend)=>{
  submitted.push({frame:frame.sourceFrame,placement,blend});return !frame.empty;
 }};
 const draw=(now,pose=0,generation=1)=>{
  submitted.length=0;
  BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{logical:b.logical},derived:b.derived},
   0,0,Math.PI/4,false,now,null,1,{key:'1:1:0',native:{frame:pose,generation,timeline:{state:'freeze'}}});
  return structuredClone(submitted);
 };
 const first=draw(0),next=draw(8*NATIVE_EFFECT_TICK_MS);
 assert.notDeepEqual(first,next,'Descendant frame selection must not inherit the held parent frame');
 assert.deepEqual(draw(8*NATIVE_EFFECT_TICK_MS),next,'Second pass must not advance the stage clock');
 const pose=Math.min(7,b.bodyFrames-1),later=draw(9*NATIVE_EFFECT_TICK_MS,pose);
 for(let i=0;i<b.derived.layers.length;i++){
  const l=b.derived.layers[i];
  assert.equal(later[i].frame,l.nativeClock==='stage'?3:l.nativeClock==='static'?1:pose+1);
  assert.deepEqual(later[i].placement,m847LayerPlacement(l,pose,Math.PI/4,l.frames[later[i].frame-1]));
  assert.equal(later[i].blend,['invert','overlay'].includes(l.nativeBlend)?l.nativeBlend:false);
 }
 for(let tick=3;tick<=103;tick++){
  const frame=draw((tick+7)*NATIVE_EFFECT_TICK_MS,pose);
  b.derived.layers.forEach((l,i)=>{if(l.nativeClock==='stage')assert.equal(frame[i].frame,tick%l.frames.length+1);});
 }
 assert.deepEqual(draw(20000,0,2),first,'New component restarts descendant instances');
});
test('Ichigo source has eighteen identical child pictures; advancing its timeline must not invent motion',()=>{
 const d=extra.bindings.find(b=>b.bodyClip===43).derived,l=d.layers.find(l=>l.sourceDepth===1);
 assert.equal(l.frames.length,18);
 const {sourceFrame,...first}=l.frames[0];
 for(const {sourceFrame,...frame} of l.frames)assert.deepEqual(frame,first);
 assert.notDeepEqual(l.placements[0],l.placements[1],'The authored parent pose still changes this child placement');
});
test('only exact audited source trees, depth order, clock roles and matrices activate',()=>{
 assert.equal(createHash('sha256').update(bytes).digest('hex'),M847_CATALOG_SHA);
 for(const b of extra.bindings){
  assert.ok(isM847Body(b.derived));
  for(const mutate of [d=>d.sourceSha256='0'.repeat(64),d=>d.layers[1].nativeClock='body',
   d=>d.layers.reverse(),d=>d.layers[1].placements.pop(),d=>d.layers[1].rootPlacement.a=2]){
   const d=structuredClone(b.derived);mutate(d);assert.equal(isM847Body(d),false);
  }
 }
 const bad=structuredClone(extra);bad.bindings[0].logical='unverified.swf';
 assert.throws(()=>mergeM847BodyTimelines({assets:{},appearances:{}},bad),/source/);
});
test('published source snapshots are hash-bound, bounded and reusable across duplicate instances',()=>{
 for(const b of extra.bindings){
  const urls=new Set(b.derived.assets.map(a=>a.url));
  for(const a of b.derived.assets){
   const png=fs.readFileSync(new URL('../www'+a.url,import.meta.url));
   assert.equal(createHash('sha256').update(png).digest('hex'),a.sha256);
   assert.equal(png.length,a.bytes);
   assert.equal(png.readUInt32BE(16),a.width);assert.equal(png.readUInt32BE(20),a.height);
   assert.ok(a.width<=2048&&a.height<=2048);
  }
  for(const l of b.derived.layers)for(const f of l.frames){
   assert.ok(urls.has(f.asset.url));
   assert.ok(f.sx>=0&&f.sy>=0&&f.w>0&&f.h>0&&f.sx+f.w<=f.asset.width&&f.sy+f.h<=f.asset.height);
  }
  const asset={url:'/old.png',width:10,height:10},old={sourceSha256:b.sha256,asset};
  const c={assets:{[b.logical]:{sha256:b.sha256,derived:old}},appearances:{1:{body:{derived:old,componentId:77}}},
   dependencyManifests:{dense:{imageUrls:['/old.png'],assetUrls:['/old.png'],decodedImageBytes:400},sparse:{logicalResources:[b.logical]}}};
  mergeM847BodyTimelines(c,extra);
  assert.equal(c.appearances[1].body.derived,b.derived);assert.equal(c.appearances[1].body.componentId,77);
  assert.deepEqual(c.dependencyManifests.dense.imageUrls,[...urls].sort());
  assert.deepEqual(c.dependencyManifests.sparse,{logicalResources:[b.logical]});
  const once=JSON.stringify(c);mergeM847BodyTimelines(c,extra);assert.equal(JSON.stringify(c),once);
 }
});
test('catalog loader rejects changed bytes and retries',async()=>{
 const original=globalThis.fetch;let calls=0;
 globalThis.fetch=async()=>new Response(++calls===1?'{}':bytes);
 try{await assert.rejects(loadM847BodyTimelines(),/source/);assert.deepEqual(await loadM847BodyTimelines(),extra);}
 finally{globalThis.fetch=original;}
});
