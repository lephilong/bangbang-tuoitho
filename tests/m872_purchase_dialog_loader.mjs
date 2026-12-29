import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';

if(!globalThis.crypto)globalThis.crypto=webcrypto;

const catalogBytes=fs.readFileSync(new URL('../www/html5/m872_purchase_ui_catalog.json',import.meta.url));
const response=bytes=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)});
const componentKey='mxml.main.shop.ItemBuyAskFrame';

test('purchase dialog loader shares the pinned original catalog request and exposes the source frame',async()=>{
  const originalFetch=globalThis.fetch;let calls=0,release;
  try{
    globalThis.fetch=()=>{calls++;return new Promise(resolve=>{release=()=>resolve(response(catalogBytes));});};
    const loader=await import('../www/html5/m872_purchase_dialog.js?m872-loader-shared');
    const first=loader.loadPurchaseDialogCatalog(),second=loader.loadPurchaseDialogCatalog();
    assert.equal(calls,1);
    release();
    const [catalogA,catalogB]=await Promise.all([first,second]);
    assert.strictEqual(catalogA,catalogB);
    assert.equal(catalogA.source.uiSha256,'8f046ed646f9270093e86722e07dccae7c564807a8baee1df411e0f0776767fc');
    const frame=catalogA.components[componentKey];
    assert.ok(frame);
    assert.equal(frame.sha256,'13159df422fd69a5d300b4c5f023ca3c2c358ff43f7a136f93e16a1875bea608');
    assert.deepEqual(frame.defaults,{width:398,height:498});
    assert.deepEqual({width:frame.tree.properties.width,height:frame.tree.properties.height},{width:398,height:498});
    const controls=new Set();
    const visit=node=>{if(node.id)controls.add(node.id);for(const child of node.children||[])visit(child);};
    visit(frame.tree);
    for(const id of ['btnClose','txtBuyNum','btnAddNum','btnReduceNum','btnConfirm'])assert.ok(controls.has(id),id);
    const currencyControls=new Set();
    const visitCurrency=node=>{if(node.id)currencyControls.add(node.id);for(const child of node.children||[])visitCurrency(child);};
    visitCurrency(catalogA.components['mxml.main.shop.CurrencyTypeFrame'].tree);
    for(const id of ['rbtnCostCash','rbtnCostGold','lblCostCash','lblCostSecondCoin'])assert.ok(currencyControls.has(id),id);
    assert.ok(frame.states.recommend.some(op=>op.node?.className==='mxml.main.shop.PayRecommendFrame'));
  }finally{globalThis.fetch=originalFetch;}
});

test('corrupt purchase catalog bytes reject and the same loader instance can retry',async()=>{
  const originalFetch=globalThis.fetch;let calls=0;
  try{
    globalThis.fetch=async()=>{calls++;return response(calls===1?Buffer.from('corrupt catalog bytes'):catalogBytes);};
    const loader=await import('../www/html5/m872_purchase_dialog.js?m872-loader-retry');
    await assert.rejects(loader.loadPurchaseDialogCatalog(),/chưa đồng bộ/);
    const catalog=await loader.loadPurchaseDialogCatalog();
    assert.equal(calls,2);
    assert.ok(catalog.components[componentKey]);
  }finally{globalThis.fetch=originalFetch;}
});

test('all 43 purchase dialog image references resolve to their pinned original local bytes',()=>{
  const catalog=JSON.parse(catalogBytes.toString('utf8'));
  const resources=[...Object.entries(catalog.bitmaps),...Object.entries(catalog.logicalImagePaths)];
  assert.equal(resources.length,43);
  assert.equal(new Set(resources.map(([,entry])=>entry.url.split('?')[0])).size,43);
  for(const [key,entry] of resources){
    assert.equal(entry.sourceAcquisition,'verified local original library',key);
    assert.equal(entry.url,`/html5/assets_m872/${entry.sha256.slice(0,24)}.png?v=${entry.sha256.slice(0,16)}`,key);
    const bytes=fs.readFileSync(new URL(`../www${entry.url.split('?')[0]}`,import.meta.url));
    assert.equal(bytes.length,entry.bytes,`${key}: byte count`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,`${key}: SHA-256`);
  }
});
