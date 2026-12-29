import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {garageTankList,shopOfferPayment,shopOfferTank,shopOfferOwned} from '../www/html5/m825_menu_model.js';
import {NETZONE_SHOP_ART} from '../www/html5/m825_shop_art.js';
import {flashOutsideLayout} from '../www/html5/m83_flash_layout.js';
import {openNormalShopPurchase,shopQuantityState} from '../www/html5/m81345_shop_ui.js';
test('tank search accepts Vietnamese names without accents and never mutates owned ordering',()=>{
 const tanks=[{uuid:'b',tankId:2,level:2},{uuid:'a',tankId:1,level:5}],before=structuredClone(tanks),catalog={tanks:{1:{name:'Xạ Thủ Bóng Đêm',classification:1,sortValue:20},2:{name:'Xe Bí Ngô II',classification:2,sortValue:10}}};
 assert.deepEqual(garageTankList(tanks,catalog,{query:'xa thu bong dem'}).map(t=>t.tankId),[1]);
 assert.deepEqual(garageTankList(tanks,catalog,{group:'panzer'}).map(t=>t.tankId),[2]);
 assert.deepEqual(garageTankList(tanks,catalog,{query:'2'}).map(t=>t.tankId),[2]);
 assert.deepEqual(garageTankList(tanks,catalog).map(t=>t.tankId),[2,1]);
 assert.deepEqual(garageTankList(tanks,catalog,{sort:'level'}).map(t=>t.tankId),[1,2]);assert.deepEqual(tanks,before);
});
test('gift currency selection uses its actual payment key including an alternate payment',()=>{
 const offer={payments:[{key:'primary',coinType:1,price:100},{key:'alternate',coinType:3,price:20}]};
 assert.equal(shopOfferPayment(offer,'gift').key,'alternate');assert.equal(shopOfferPayment(offer,'all').key,'primary');
});
test('preview resolves only existing ready appearances and preserves the skin skill override',()=>{
 const c={tanks:{1:{},2:{deferred:true}},skins:[{itemId:20,tankId:1,externalId:111,ready:true},{itemId:21,tankId:2,ready:false}]};
 assert.equal(shopOfferTank(c,{grantKind:'skin',itemId:20}).externalId,111);
 assert.equal(shopOfferTank(c,{grantKind:'skin',itemId:21}),null);assert.equal(shopOfferTank(c,{grantKind:'tank',itemId:2}),null);
 assert.equal(shopOfferTank(c,{grantKind:'tank',itemId:99}),null);assert.equal(shopOfferTank(c,{grantKind:'item',itemId:1}),null);
});
test('permanent ownership badges do not confuse rented tanks, expired skins or materials',()=>{
 const meta={tanks:[{tankId:1,containerType:0},{tankId:2,containerType:1}],containers:{6:{items:[{templateId:20,count:1,lifeTime:0},{templateId:21,count:1,lifeTime:100},{templateId:22,count:0,lifeTime:0}]}}};
 assert.equal(shopOfferOwned(meta,{grantKind:'tank',itemId:1}),true);assert.equal(shopOfferOwned(meta,{grantKind:'tank',itemId:2}),false);
 assert.equal(shopOfferOwned(meta,{grantKind:'skin',itemId:20}),true);assert.equal(shopOfferOwned(meta,{grantKind:'skin',itemId:21}),false);assert.equal(shopOfferOwned(meta,{grantKind:'skin',itemId:22}),false);assert.equal(shopOfferOwned(meta,{grantKind:'item',itemId:20}),false);
});
test('shop card and buy artwork retain their published source hashes',()=>{
 for(const asset of Object.values(NETZONE_SHOP_ART)){const bytes=fs.readFileSync(new URL('../www'+asset.url,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);}
});
test('Netzone menu magnification retains the complete panel inside every viewport',()=>{
 for(const [w,h] of [[1440,1000],[1280,800],[1000,600],[844,390],[390,844]])for(const panel of [{width:1020,height:656},{width:1020,height:620}]){
  const l=flashOutsideLayout(w,h,panel,1.125);assert.ok(l.scale<=1.125);
  assert.ok(l.x+l.panel.x*l.scale>=-.001&&l.y+l.panel.y*l.scale>=-.001);
  assert.ok(l.x+(l.panel.x+panel.width)*l.scale<=w+.001&&l.y+(l.panel.y+panel.height)*l.scale<=h+.001);
 }
 assert.equal(flashOutsideLayout(1440,1000,{width:1020,height:620},1.125).scale,1.125);
});
test('a newly acknowledged permanent tank cannot open a duplicate purchase dialog',()=>{
 const ui={snapshot:{phase:'ready',play:{phase:'lobby'},meta:{tanks:[{tankId:1,containerType:0}]}},render:()=>assert.fail('Owned purchase should not open a dialog')};
 openNormalShopPurchase(ui,{available:true,grantKind:'tank',itemId:1});assert.equal(ui.confirmation,undefined);
});

test('normal shop opens on an affordable alternate currency and does not cross the gift filter',t=>{
 const previous=globalThis.document;
 globalThis.document={activeElement:null};
 t.after(()=>{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;});
 const render=()=>{};
 const ui={snapshot:{phase:'ready',play:{phase:'lobby'},meta:{character:{currency:{cash:0,silver:20}}}},
  client:{generation:1},section:'shop',shopSub:'all',render,
  // Payment selection is independent of the separately tested async loader.
  shopPurchaseNativeCatalog:JSON.parse(fs.readFileSync(new URL('../www/html5/m872_purchase_ui_catalog.json',import.meta.url),'utf8'))};
 const offer={available:true,grantKind:'item',itemId:1,payments:[
  {key:'primary',coinType:1,price:100,quantity:1},
  {key:'alternate',coinType:3,price:20,quantity:1},
 ]};
 openNormalShopPurchase(ui,offer);
 assert.equal(ui.confirmation.payment,'alternate');
 const coinOnly={...ui,snapshot:{...ui.snapshot,meta:{character:{currency:{cash:120,silver:0}}}},shopSub:'gift',confirmation:null};
 openNormalShopPurchase(coinOnly,offer);
 assert.equal(coinOnly.confirmation,null);
});

test('shop quantity preview updates totals and affordability without requiring a rerender',()=>{
 const payment={price:80,quantity:3};
 assert.deepEqual(shopQuantityState(1,payment,500),{valid:true,total:80,received:3,affordable:true,enabled:true,shortfall:0});
 assert.deepEqual(shopQuantityState(4,payment,500),{valid:true,total:320,received:12,affordable:true,enabled:true,shortfall:0});
 assert.deepEqual(shopQuantityState(7,payment,500),{valid:true,total:560,received:21,affordable:false,enabled:false,shortfall:60});
 assert.equal(shopQuantityState(4,payment,500,false).enabled,false);
 assert.equal(shopQuantityState(5,payment,500,true,4).valid,false);
});
