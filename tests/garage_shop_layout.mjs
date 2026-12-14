import assert from 'node:assert/strict';
import test from 'node:test';
import {GARAGE_FRAME,shopPageLayout,garageAttributeRows,fitShopPortrait} from '../www/html5/m815_garage_shop_layout.js';
import {flashOutsideLayout} from '../www/html5/m83_flash_layout.js';

for(const tab of [1,2,4,5,6,7])test(`tab ${tab}: pagination retains each offer and fits cards`,()=>{
 const rows=Object.freeze(Array.from({length:207},(_,goodsId)=>Object.freeze({goodsId,price:100+goodsId})));
 const first=shopPageLayout(rows,tab),seen=[];
 for(let page=0;page<first.pages;page++){
  const layout=shopPageLayout(rows,tab,page);seen.push(...layout.items);
  for(let i=0;i<layout.items.length;i++){
   const a=layout.cells[i];assert.ok(a.x>=0&&a.y>=0&&a.x+a.width<=750&&a.y+a.height<=380);
   for(let j=0;j<i;j++){const b=layout.cells[j];assert.ok(a.x>=b.x+b.width||b.x>=a.x+a.width||a.y>=b.y+b.height||b.y>=a.y+a.height);}
  }
 }
 assert.deepEqual(seen,rows);assert.equal(shopPageLayout(rows,tab,999).page,first.pages-1);
 assert.equal(shopPageLayout([],tab).pages,1);
 assert.equal(first.pageSize,[1,4,5,6].includes(tab)?6:3);
});
test('garage title, close and panel fit on desktop and narrow windows',()=>{
 for(const [w,h] of [[1280,800],[1366,768],[1000,600],[844,390],[508,848],[390,844]]){
  const l=flashOutsideLayout(w,h,GARAGE_FRAME);
  for(const r of [{x:10,y:1,width:1005,height:627},{x:981,y:32,width:30,height:30}]){
   assert.ok(l.x+(l.panel.x+r.x)*l.scale>=0);assert.ok(l.y+(l.panel.y+r.y)*l.scale>=0);
   assert.ok(l.x+(l.panel.x+r.x+r.width)*l.scale<=w+.001);assert.ok(l.y+(l.panel.y+r.y+r.height)*l.scale<=h+.001);
  }
 }
});
test('tank attack and penetration follow its actual damage type',()=>{
 const stats={iHp:2325,iAttack:238,iEgAtk:341,iCentesis:30,iEgCtsis:42,iArmor:150,iEgArmor:151,iSpeed:170,iFireInterv:900,nFireRange:480};
 const physical=garageAttributeRows({type:1},stats),energy=garageAttributeRows({type:2},stats);
 assert.equal(physical.length,8);assert.equal(physical[1].value,238);assert.equal(physical[2].value,30);
 assert.equal(energy[1].value,341);assert.equal(energy[2].value,42);assert.equal(physical[6].value,66);
 assert.equal(garageAttributeRows({type:1},{}).find(r=>r.key==='iHp').value,null);
});
test('fashion and decoration artwork never cover price or buy controls',()=>{
 for(const asset of [{width:600,height:725},{width:180,height:240},{width:725,height:190},{width:100,height:100}]){
  const r=fitShopPortrait(asset);assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=228.001&&r.y+r.height<=240.001);
  assert.ok(Math.abs(r.width/r.height-asset.width/asset.height)<1e-9);
 }
});
