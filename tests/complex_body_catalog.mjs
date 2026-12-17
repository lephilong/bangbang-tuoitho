import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {M845_BODY_SOURCE_SHA,M845_CATALOG_SHA,isM845Body,loadM845NestedBody,mergeM845NestedBody} from '../www/html5/m845_nested_body.js';
const bytes=fs.readFileSync(new URL('../www/html5/m846_groot_rotation_catalog.json',import.meta.url));
const extra=JSON.parse(bytes);

test('the previously published catalog remains available to already-open game tabs',()=>{
  const historical=fs.readFileSync(new URL('../www/html5/m845_nested_body_catalog.json',import.meta.url));
  assert.equal(createHash('sha256').update(historical).digest('hex'),
    'ab9f0d3a8b34829aeada82ddfbf5ccd84e9cff9f55dd536be91594c35f65b78b');
});

test('source-derived composite pages match their published hashes and bounds',()=>{
  assert.equal(createHash('sha256').update(bytes).digest('hex'),M845_CATALOG_SHA);
  assert.ok(isM845Body(extra.derived));
  const assets=new Map(extra.derived.assets.map(a=>[a.url,a]));
  for(const [url,a]of assets){
    const png=fs.readFileSync(new URL('../www'+url,import.meta.url));
    assert.equal(createHash('sha256').update(png).digest('hex'),a.sha256);
    assert.equal(png.length,a.bytes);assert.ok(a.width<=2048&&a.height<=2048);
    assert.equal(png.readUInt32BE(16),a.width);assert.equal(png.readUInt32BE(20),a.height);
  }
  for(const l of extra.derived.layers)for(const f of l.frames){
    const a=assets.get(f.asset.url);assert.ok(a);
    assert.ok(f.sx>=0&&f.sy>=0&&f.w>0&&f.h>0&&f.sx+f.w<=a.width&&f.sy+f.h<=a.height);
  }
});

test('body conversion changes artwork bindings and preload pages without altering templates',()=>{
  const oldAsset={url:'/old-body.png',width:64,height:64},otherAsset='/unrelated.png';
  const old={mode:'body-layers',sourceSha256:M845_BODY_SOURCE_SHA,asset:oldAsset};
  const body={format:'swf-derived',componentId:7,derived:old,raw:{iReuseD:0}};
  const manifest={imageUrls:[oldAsset.url,otherAsset],assetUrls:[oldAsset.url,otherAsset,'/sound.mp3'],decodedImageBytes:64*64*4+100};
  const c={assets:{[extra.logical]:{sha256:M845_BODY_SOURCE_SHA,derived:old}},appearances:{11:{body}},
    skills:{1:{damage:18}},dependencyManifests:{tanks:{1:{byExternal:{11:manifest}}}}};
  const skills=JSON.stringify(c.skills);mergeM845NestedBody(c,extra);
  assert.equal(c.appearances[11].body.derived,extra.derived);assert.equal(c.assets[extra.logical].derived,extra.derived);
  assert.equal(c.appearances[11].body.componentId,7);assert.deepEqual(c.appearances[11].body.raw,{iReuseD:0});
  assert.equal(JSON.stringify(c.skills),skills);assert.ok(manifest.imageUrls.includes(otherAsset));
  assert.ok(!manifest.imageUrls.includes(oldAsset.url));assert.ok(manifest.assetUrls.includes('/sound.mp3'));
  for(const a of extra.derived.assets)assert.ok(manifest.imageUrls.includes(a.url));
  assert.equal(manifest.decodedImageBytes,100+extra.derived.assets.reduce((n,a)=>n+a.width*a.height*4,0));
  const once=JSON.stringify(c);mergeM845NestedBody(c,extra);assert.equal(JSON.stringify(c),once,'Merge is idempotent');
});

test('unverified source, groups or parent control cannot activate the composite',()=>{
  for(const mutate of [d=>d.sourceSha256='0'.repeat(64),d=>d.layers[2].nativeClock='body',
    d=>d.layers[3].nativeBlend='normal',d=>d.animation.nativeEndExclusive=99,d=>d.layers.pop()]){
    const d=structuredClone(extra.derived);mutate(d);assert.equal(isM845Body(d),false);
  }
});

test('catalog download rejects changed bytes and can retry the verified source',async()=>{
  const previous=globalThis.fetch;let attempts=0;
  globalThis.fetch=async()=>new Response(++attempts===1?'{}':bytes,{status:200});
  try{
    await assert.rejects(loadM845NestedBody(),/nguồn/);
    assert.ok(isM845Body((await loadM845NestedBody()).derived));assert.equal(attempts,2);
  }finally{globalThis.fetch=previous;}
});
