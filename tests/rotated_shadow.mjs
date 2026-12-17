import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BattleView} from '../www/html5/battle_view.js';
import {NativeEffectClock} from '../www/html5/m83_effect_timeline.js';

const extra=JSON.parse(fs.readFileSync(new URL('../www/html5/m846_groot_rotation_catalog.json',import.meta.url)));
test('source shadow rotation preserves authored x10/y9 placement through the actual draw pipeline',()=>{
  const calls=[],view={width:600,height:600,camera:{zoom:1},animationStart:0,
    screenPoint:(x,y)=>({x,y}),surface:{transform:{scale:1,x:0,y:0},draw:(image,options)=>calls.push(options)},
    store:{image:()=>({}),recordMissing(){}},bodyTimelines:new Map(),nestedBodyStarts:new Map(),
    effects:{normalClock:new NativeEffectClock()}};
  view.drawFrame=(...args)=>BattleView.prototype.drawFrame.call(view,...args);
  const draw=angle=>{
    calls.length=0;
    BattleView.prototype.drawPart.call(view,{kind:'body',format:'swf-derived',source:{},derived:extra.derived},
      300,300,angle,false,0,null,1,{key:'1:1:0',native:{frame:0,generation:1,timeline:{state:'freeze'}}});
    return {x:calls[0].x-300,y:calls[0].y-300};
  };
  const zero=draw(0),tx=10,ty=9; // Original root PlaceObject for named shadow.
  for(const degrees of [45,90,135,180,225,270,315]){
    const angle=degrees*Math.PI/180,p=draw(angle),cos=Math.cos(angle),sin=Math.sin(angle);
    const x=tx+cos*(zero.x-tx)-sin*(zero.y-ty),y=ty+sin*(zero.x-tx)+cos*(zero.y-ty);
    assert.ok(Math.hypot(p.x-x,p.y-y)<1e-8,`Shadow placement rotated at ${degrees} degrees`);
  }
});
