import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

const html5=new URL('../www/html5/',import.meta.url);
const catalogBytes=fs.readFileSync(new URL('m871_shop_native_ui_catalog.json',html5));
const catalog=JSON.parse(catalogBytes.toString('utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

test('the native Shop catalog is pinned to the verified original Dark descriptors',()=>{
  const module=fs.readFileSync(new URL('m81345_shop_ui.js',html5),'utf8');
  assert.match(module,new RegExp("DARK_SHOP_CATALOG_SHA256='"+sha(catalogBytes)+"'"));
  assert.equal(catalog.source.uiSha256,'8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc');
  assert.equal(catalog.source.assetsIndexSha256,'6ef0cef50c2e681510b7934fbc4b0c5b22fee964c56717bcfd2450c3f8b4277d');
  const frames={
    'mxml.shop.ItemGoodsFrame':[250,190,'lblItemName',[16,13,219,24]],
    'mxml.shop.TankGoodsFrame':[250,380,'btnBuy',[24,336]],
    'mxml.shop.TankSkinGoodsFrame':[250,380,'btnBuy',[32,336]],
    'mxml.shop.CharAvatarGoodsFrame':[250,380,'btnBuy',[32,336]],
  };
  for(const [name,[width,height,control,coordinates]] of Object.entries(frames)){
    const component=catalog.components[name];assert.ok(component,name);
    assert.equal(component.tree.properties.width,width,name);assert.equal(component.tree.properties.height,height,name);
    const node=(root,id)=>{if(root?.id===id)return root;for(const child of root?.children||[]){const found=node(child,id);if(found)return found;}return null;};
    const target=node(component.tree,control);assert.ok(target,name+' '+control);
    assert.deepEqual([target.properties.x,target.properties.y,...(control==='lblItemName'?[target.properties.width,target.properties.height]:[])],coordinates,name+' '+control);
  }
});

test('every original Shop bitmap resolves to a local PNG with recorded source mapping',()=>{
  const records=[...Object.values(catalog.bitmaps),...Object.values(catalog.logicalImagePaths)];
  assert.equal(records.length,26);
  const urls=new Set();
  for(const asset of records){
    assert.match(asset.url,/^(?:\/html5\/assets_m871\/[a-f0-9]+\.png\?v=[a-f0-9]{16}|\/rez\/[A-Za-z0-9_./-]+\.png)$/);
    assert.ok(!urls.has(asset.url),asset.url);urls.add(asset.url);
    assert.match(asset.sourceUrl,/^https:\/\/bangbangdark\.com\/(?:p\/[a-f0-9]+\.bin|assets\.bin#offset=\d+&length=\d+)$/);
    assert.equal(asset.assetsIndexSha256,catalog.source.assetsIndexSha256);
    assert.equal(typeof asset.assetsIndexEntry?.kind,'string');
    const local=new URL('assets_m871/'+asset.sha256.slice(0,24)+'.png',html5),bytes=fs.readFileSync(local);
    assert.equal(sha(bytes),asset.sha256,asset.url);assert.equal(bytes.length,asset.bytes,asset.url);
    assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10],asset.url);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[asset.width,asset.height],asset.url);
  }
});
