import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {normalShopCardPayment,normalShopCurrencyAsset} from '../www/html5/m81345_shop_ui.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

test('Dark Shop currency types resolve the verified original M84 source assets',()=>{
  const catalog=JSON.parse(fs.readFileSync(path.join(root,'www/html5/m84_panels_catalog.json'),'utf8'));
  const names={1:'money',2:'diamond',3:'coupon'};
  for(const [type,name] of Object.entries(names)){
    const logical=`zh_CN/gui_summer/controls/shop/${name}.png`,entry=catalog.assets[logical];
    assert.ok(entry,`missing original mapping ${logical}`);
    assert.equal(entry.source.sha256,entry.sha256,logical);
    assert.equal(entry.source.path,`www/rez/zh_CN/gui_summer/controls/shop/${entry.url.split('/').at(-1)}`,logical);
    let requested;
    const expected={url:entry.url,sha256:entry.sha256};
    const actual=normalShopCurrencyAsset({assets:{get:key=>(requested=key,expected)}},{image:()=>assert.fail('should use original mapped runtime art')},Number(type));
    assert.equal(requested,logical);
    assert.strictEqual(actual,expected);
  }
});

test('Dark Shop card shows the payment that the existing buy action can use',()=>{
  const primary={key:'primary',coinType:2,price:100},alternate={key:'alternate',coinType:3,price:20};
  const offer={payments:[primary,alternate]};
  const ui={shopSub:'all',snapshot:{meta:{character:{currency:{golden:0,silver:20}}}}};
  assert.strictEqual(normalShopCardPayment(ui,offer),alternate);
  ui.snapshot.meta.character.currency.silver=0;
  assert.strictEqual(normalShopCardPayment(ui,offer),primary);
  ui.shopSub='gift';
  assert.strictEqual(normalShopCardPayment(ui,offer),alternate);
});

test('native cards keep the original renderer’s hidden second-price pair',()=>{
  const source=fs.readFileSync(path.join(root,'www/html5/m81345_shop_ui.js'),'utf8');
  assert.match(source,/original Dark Shop renderer hides the second payment pair/);
  assert.match(source,/for\(const id of \['imgCoinType2','lblPrice2'\]\)/);
});
