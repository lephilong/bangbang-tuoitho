import test from 'node:test';
import assert from 'node:assert/strict';
import {M832Meta,vipPresentation} from '../www/html5/m832_meta.js';
import {nativeServerSeconds} from '../www/html5/m84_character.js';

const levels=[
  {nId:3,nPoint:3000,nExtraThew:30},
  {nId:1,nPoint:10,nExtraThew:20},
  {nId:2,nPoint:1000,nExtraThew:25},
];

test('VIP1 at 840 points retains VIP1 and previews next-tier VIP2 rewards',()=>{
  const view=vipPresentation({vipPoints:840,vipTime:2000},1000,levels);
  assert.equal(view.level,1);
  assert.equal(view.next.nId,2);
  assert.equal(view.preview.nId,2);
  assert.equal(view.preview.nExtraThew,25);
  assert.equal(view.progress,.84);
});

test('an active VIP tier advances at its exact points threshold',()=>{
  const view=vipPresentation({vipPoints:1000,vipTime:2000},1000,levels);
  assert.equal(view.level,2);
  assert.equal(view.next.nId,3);
  assert.equal(view.progress,1/3);
});

test('expired VIP time keeps the points preview but removes the active badge',()=>{
  const view=vipPresentation({vipPoints:840,vipTime:999},1000,levels);
  assert.equal(view.level,0);
  assert.equal(view.next.nId,2);
  assert.equal(view.preview.nId,2);
});

test('zero points preview the first tier without progress',()=>{
  const view=vipPresentation({vipPoints:0,vipTime:2000},1000,levels);
  assert.equal(view.level,0);
  assert.equal(view.next.nId,1);
  assert.equal(view.progress,0);
});

test('the last VIP tier uses MAX and has no claimed-next reward',()=>{
  const view=vipPresentation({vipPoints:3000,vipTime:2000},1000,levels);
  assert.equal(view.level,3);
  assert.equal(view.next,null);
  assert.equal(view.preview.nId,3);
  assert.equal(view.progress,1);
});

test('an open VIP panel follows native point/expiry updates without waiting for an HTTP poll',()=>{
 const character={name:'QA',avatarId:1,vipPoints:840,vipTime:2000},drawn=[];
 const view=Object.assign(Object.create(M832Meta.prototype),{
  mode:'vip',data:{serverNow:1000},accountId:7,generation:3,root:{isConnected:true},
  client:{generation:3,state:{accountId:7,phase:'ready',meta:{character}},lastClock:{packet:{serverTimeSeconds:1000},receivedAt:performance.now()}},
  native:{layout(){}},renderVip(){drawn.push(vipPresentation(character,nativeServerSeconds(this),levels));},
  dispose(){this.disposed=true;},
 });
 view.update();assert.equal(drawn.at(-1).level,1);
 character.vipPoints=1000;view.update();assert.equal(drawn.at(-1).level,2);
 const count=drawn.length;view.update();assert.equal(drawn.length,count,'unchanged packets must not rebuild the panel');
 view.client.lastClock={packet:{serverTimeSeconds:2000},receivedAt:performance.now()};
 view.update();assert.equal(drawn.at(-1).level,0,'expiry uses the live native clock, not the earlier status timestamp');
 view.client.generation++;view.update();assert.equal(view.disposed,true);assert.equal(drawn.length,count+1);
});
