import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BattleView} from '../www/html5/battle_view.js';
import {NativeEffectClock,NATIVE_EFFECT_TICK_MS} from '../www/html5/m83_effect_timeline.js';
import {pruneM845BodyClocks} from '../www/html5/m845_nested_body.js';

const extra=JSON.parse(fs.readFileSync(new URL('../www/html5/m846_groot_rotation_catalog.json',import.meta.url)));
function fixture(){
  const frames=[],view={bodyTimelines:new Map(),nestedBodyStarts:new Map(),effects:{normalClock:new NativeEffectClock()},
    store:{recordMissing(){}},drawFrame:(asset,frame,x,y,rotation,alpha,placement,additive)=>{
      frames.push({sourceFrame:frame.sourceFrame,alpha,additive:!!additive});return !frame.empty;
    }};
  const part={kind:'body',format:'swf-derived',source:{logical:extra.logical,sha256:extra.sourceSha256},derived:extra.derived};
  const draw=(now,frame=0,generation=1)=>{
    frames.length=0;
    const result=BattleView.prototype.drawPart.call(view,part,0,0,0,false,now,null,.5,
      {key:'1:1:0',native:{frame,generation,timeline:{state:'freeze'}}});
    return {result,frames:structuredClone(frames)};
  };
  return {view,draw};
}

test('Groot held body keeps masked groups still while glow and nested leaves advance',()=>{
  const f=fixture();f.draw(0);
  const a=f.draw(5*NATIVE_EFFECT_TICK_MS);
  assert.deepEqual(a.frames.map(r=>r.sourceFrame),[1,1,2,1,2,1],
    'A slow render advances child stage once, while the held parent remains on frame1');
  assert.deepEqual(f.draw(5*NATIVE_EFFECT_TICK_MS).frames,a.frames,'The second draw pass cannot tick twice');
  const b=f.draw(6*NATIVE_EFFECT_TICK_MS,39);
  assert.deepEqual(b.frames.map(r=>r.sourceFrame),[1,1,3,40,3,40],
    'Changing the held body pose must not reset independently playing descendants');
  assert.deepEqual(b.frames.map(r=>r.additive),[false,false,false,true,false,false]);
  assert.ok(b.frames.every(r=>r.alpha===.5),'Inherited tank alpha must be applied once');
});

test('Groot independent clocks retain 40/25 cycles and restart on component reload',()=>{
  const f=fixture();f.draw(0);
  for(let tick=1;tick<=80;tick++){
    const a=f.draw(tick*NATIVE_EFFECT_TICK_MS,98);
    assert.equal(a.frames[2].sourceFrame,tick%40+1);
    assert.equal(a.frames[4].sourceFrame,tick%25+1);
    assert.equal(a.frames[3].sourceFrame,99);
  }
  assert.deepEqual(f.draw(81*NATIVE_EFFECT_TICK_MS,0,2).frames.map(r=>r.sourceFrame),[1,1,1,1,1,1]);
});

test('fog hides a body without releasing its descendant clocks; replacement and death retire them',()=>{
  const f=fixture();f.draw(0);f.draw(NATIVE_EFFECT_TICK_MS);
  const actor={objectId:1,lifeEpoch:1,visible:false};
  const state={actors:{1:actor},objects:{}};
  pruneM845BodyClocks(f.view.nestedBodyStarts,state,()=>0);
  assert.equal(f.view.nestedBodyStarts.size,1);
  assert.equal(f.draw(2*NATIVE_EFFECT_TICK_MS).frames[2].sourceFrame,3);
  pruneM845BodyClocks(f.view.nestedBodyStarts,state,()=>1);
  assert.equal(f.view.nestedBodyStarts.size,0);
  f.draw(3*NATIVE_EFFECT_TICK_MS);actor.dead=true;
  pruneM845BodyClocks(f.view.nestedBodyStarts,state,()=>0);
  assert.equal(f.view.nestedBodyStarts.size,0);
});
