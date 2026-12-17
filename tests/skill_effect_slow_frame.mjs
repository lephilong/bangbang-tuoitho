import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BattleEffects} from '../www/html5/battle_effects.js';

function fixture(){
 const image={url:'/original-atlas.png',width:3,height:1};
 const frames=[0,1,2].map(i=>({sx:i,sy:0,w:1,h:1,offsetX:0,offsetY:0}));
 const derived={mode:'root-timeline',rootFrameCount:3,frames,asset:image};
 const resource={logical:'original-three-frame.swf',url:'/original.swf'};
 const store={source:()=>resource,derived:()=>derived,loadResource:async()=>{},images:new Map([[image.url,{}]])};
 const fx=new BattleEffects(store),drawn=[];
 fx.add(resource,{x:100,y:100},0,{kind:'skill'});
 const draw=(layer,at)=>fx.draw(layer,at,(sequence,index)=>{drawn.push(index);return true;});
 return {fx,draw,drawn};
}

test('a delayed render does not skip the visible middle frame of a native skill movie',()=>{
 const f=fixture();f.draw('above-actors',0);
 f.draw('below-actors',500);f.draw('above-actors',500);
 assert.deepEqual(f.drawn,[0,1]);
 assert.equal(f.fx.effects.length,1,'CMovieClipLite normal queue advances once per ENTER_FRAME');
 f.draw('above-actors',550);assert.equal(f.fx.effects.length,0);
});

test('long tab suspension drops elapsed ticks without advancing native skills twice',()=>{
 const f=fixture();f.draw('above-actors',0);f.draw('above-actors',30000);
 assert.deepEqual(f.drawn,[0,1]);
 f.draw('above-actors',30000);assert.deepEqual(f.drawn,[0,1,1]);
 assert.equal(f.fx.normalClock.tick,1);
});
