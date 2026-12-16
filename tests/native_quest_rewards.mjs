import test from 'node:test';
import assert from 'node:assert/strict';
import {M833Quests} from '../www/html5/m833_quests.js';

test('quest details render currencies, material, stamina and EXP without an inherited renderer',()=>{
 const assets=new Map(['currency.money','currency.diamond','currency.coupon','chrome.expLabel'].map(key=>[key,{url:key}]));
 const view={assets:{get:key=>assets.get(key)},itemArt:id=>({url:'item:'+id})};
 for(const [kind,id,url]of [['currency','cash','currency.money'],['currency','golden','currency.diamond'],['currency','gift','currency.coupon'],['experience','character','chrome.expLabel']]){
  assert.equal(M833Quests.prototype.rewardArt.call(view,{kind,id}).url,url);
 }
 assert.ok(M833Quests.prototype.rewardArt.call(view,{kind:'stamina',id:'character'}).url);
 assert.ok(M833Quests.prototype.rewardArt.call(view,{kind:'item',id:3000051}).url);
});
