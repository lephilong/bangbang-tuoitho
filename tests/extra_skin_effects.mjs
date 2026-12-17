import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {BattleView} from '../www/html5/battle_view.js';
import {NativeEffectClock,NATIVE_EFFECT_TICK_MS} from '../www/html5/m83_effect_timeline.js';
import {isM846Body,loadM846SkinEffects,mergeM846SkinEffects,m846FramePlacement,M846_CATALOG_SHA} from '../www/html5/m846_skin_effects.js';
const catalog=JSON.parse(fs.readFileSync(new URL('../www/html5/m846_skin_effects_catalog.json',import.meta.url)));

for(const binding of catalog.bindings)test(`${binding.logical}: held pose cannot freeze its independently playing effect`,()=>{
  const frames=[],view={bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()},
    store:{recordMissing(){}},drawFrame:(asset,frame)=>{frames.push(frame.sourceFrame);return !frame.empty;}};
  const part={kind:'body',format:'swf-derived',source:{logical:binding.logical},derived:binding.derived};
  const draw=(now,body=0,generation=1)=>{
    frames.length=0;
    BattleView.prototype.drawPart.call(view,part,0,0,0,false,now,null,1,
      {key:'1:1:0',native:{frame:body,generation,timeline:{state:'freeze'}}});
    return [...frames];
  };
  assert.deepEqual(draw(0),[1,1,1]);
  assert.deepEqual(draw(500),[1,1,2]);
  assert.deepEqual(draw(500),[1,1,2]);
  const body=Math.min(7,binding.bodyFrames-1);
  assert.deepEqual(draw(30000,body),[1,body+1,3]);
  for(let t=3;t<=binding.effectFrames+2;t++)assert.equal(draw(30000+(t-2)*NATIVE_EFFECT_TICK_MS,body)[2],t%binding.effectFrames+1);
  assert.deepEqual(draw(50000,0,2),[1,1,1]);
});

test('all added skin atlas pixels and source-frame crops are hash-bound',()=>{
  for(const binding of catalog.bindings){
    assert.equal(binding.derived.sourceSha256,binding.sha256);
    for(const asset of binding.derived.assets){
      const png=fs.readFileSync(new URL('../www'+asset.url,import.meta.url));
      assert.equal(createHash('sha256').update(png).digest('hex'),asset.sha256);assert.equal(png.length,asset.bytes);
      assert.equal(png.readUInt32BE(16),asset.width);assert.equal(png.readUInt32BE(20),asset.height);
    }
    for(const l of binding.derived.layers)for(const f of l.frames){
      assert.ok(f.sx>=0&&f.sy>=0&&f.w>0&&f.h>0&&f.sx+f.w<=f.asset.width&&f.sy+f.h<=f.asset.height);
    }
  }
});

test('only the four audited source trees and their clocks can use this compositor',()=>{
  for(const binding of catalog.bindings){
    assert.ok(isM846Body(binding.derived));
    for(const mutate of [d=>d.sourceSha256='0'.repeat(64),d=>d.layers[2].nativeClock='body',
      d=>d.layers[2].frames.pop(),d=>d.layers[1].nativeBlend='add']){
      const d=structuredClone(binding.derived);mutate(d);assert.equal(isM846Body(d),false);
    }
  }
  const bad=structuredClone(catalog);bad.bindings[0].logical='unverified.swf';
  assert.throws(()=>mergeM846SkinEffects({assets:{},appearances:{}},bad),/source/);
});

test('skin catalog loader rejects changed bytes and retries the pinned asset',async()=>{
  const bytes=fs.readFileSync(new URL('../www/html5/m846_skin_effects_catalog.json',import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),M846_CATALOG_SHA);
  const previous=globalThis.fetch;let attempts=0;
  globalThis.fetch=async()=>new Response(++attempts===1?'{}':bytes,{status:200});
  try{
    await assert.rejects(loadM846SkinEffects(),/source/);
    assert.equal((await loadM846SkinEffects()).bindings.length,4);assert.equal(attempts,2);
  }finally{globalThis.fetch=previous;}
});

test('original bitmap transforms and clipped-fill smoothing reach the real sprite surface',()=>{
  for(const binding of catalog.bindings){
    const calls=[],view={width:600,height:600,camera:{zoom:1},screenPoint:(x,y)=>({x,y}),animationStart:0,
      surface:{transform:{scale:1,x:0,y:0},draw:(image,o)=>calls.push(o)},store:{image:()=>({}),recordMissing(){}},
      bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()}};
    view.drawFrame=(...args)=>BattleView.prototype.drawFrame.call(view,...args);
    BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{},derived:binding.derived},300,300,Math.PI/4,false,0,null,1,
      {key:'1:1:0',native:{frame:0,generation:1,timeline:{state:'freeze'}}});
    assert.equal(calls.length,3,'One bitmap for shadow/base/effect, with no baked overlay');
    for(let i=0;i<3;i++){
      const f=binding.derived.layers[i].frames[0];assert.ok(calls[i].matrix.every(Number.isFinite));
      assert.equal(calls[i].bitmapSmoothing===false,f.sourceFillType===0x43);
    }
    assert.equal(m846FramePlacement(binding.derived,binding.derived.layers[0],undefined,0),null);
    const f=structuredClone(binding.derived.layers[0].frames[0]);f.nativeAffineMatrix.a=NaN;
    assert.equal(m846FramePlacement(binding.derived,binding.derived.layers[0],f,0),null);
  }
});
