import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {webcrypto} from 'node:crypto';

if(!globalThis.crypto)globalThis.crypto=webcrypto;
const catalogBytes=fs.readFileSync(new URL('../www/html5/m871_shop_native_ui_catalog.json',import.meta.url));
const response=bytes=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});

test('the Dark Shop catalog loader shares one fetch and rejects unpinned catalog bytes',async()=>{
  const originalFetch=globalThis.fetch;let calls=0;
  try{
    globalThis.fetch=async()=>{calls++;return response(catalogBytes);};
    const good=await import('../www/html5/m81345_shop_ui.js?m871-loader-valid');
    const [first,second]=await Promise.all([good.loadDarkShopCatalog(),good.loadDarkShopCatalog()]);
    assert.equal(calls,1);assert.strictEqual(first,second);
    assert.ok(first.components['mxml.shop.ItemGoodsFrame']);
    assert.ok(first.components['mxml.shop.TankGoodsFrame']);

    globalThis.fetch=async()=>response(Buffer.from('corrupted Dark catalog'));
    const bad=await import('../www/html5/m81345_shop_ui.js?m871-loader-corrupt');
    await assert.rejects(bad.loadDarkShopCatalog(),/chưa đồng bộ/);
  }finally{globalThis.fetch=originalFetch;}
});
