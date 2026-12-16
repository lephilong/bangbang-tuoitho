import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {M824_CATALOG_SHA256} from '../www/html5/m824_lobby.js';
const root=new URL('../www/html5/',import.meta.url);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
test('the native lobby catalog and every imported bitmap retain their source hashes',()=>{
  const raw=fs.readFileSync(new URL('m824_native_ui_catalog.json',root));assert.equal(sha(raw),M824_CATALOG_SHA256);
  const catalog=JSON.parse(raw);assert.equal(Object.keys(catalog.components).length,20);
  const assets=[...Object.values(catalog.bitmaps),...Object.values(catalog.logicalImagePaths)];assert.equal(assets.length,321);
  for(const asset of assets){assert.match(asset.url,/^\/html5\/assets_m824\/[a-f0-9]+\.(png|jpe?g|webp)$/);const bytes=fs.readFileSync(new URL(asset.url.replace('/html5/',''),root));assert.equal(sha(bytes),asset.sha256,asset.url);assert.ok(asset.width>0&&asset.height>0);}
});
test('the sandboxed native artwork has no reference-site analytics or external script dependency',()=>{
    for(const name of ['platform','quest','gambling']){const html=fs.readFileSync(new URL(`assets_m824/${name}.html`,root),'utf8');assert.doesNotMatch(html,/cloudflareinsights|src=["']https?:\/\//i);assert.match(html,/canvas/);assert.match(html,/background:transparent;color-scheme:dark/);}
});
