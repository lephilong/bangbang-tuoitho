import test from 'node:test';import assert from 'node:assert/strict';
import {M8UIAssets} from '../www/html5/m8_assets.js';
import {M86Postmatch} from '../www/html5/m86_postmatch.js';
function node(){return {style:{},dataset:{},children:[],classList:{add(){}},append(...items){this.children.push(...items)},setAttribute(){}};}
test('preparing a match does not download victory/defeat atlases before a result',()=>{
 const previous=globalThis.Image,calls=[];globalThis.Image=class{set src(url){calls.push(url)}decode(){return Promise.resolve()}};
 try{
  const view={portraits:{}};M86Postmatch.prototype.setUI.call(view,{assets:{postmatchPresentation:{assets:{win:{url:'/title-win-17MB.png',width:4000,height:4000},lose:{url:'/title-lose.png',width:1000,height:1000}}}}});
  assert.deepEqual(calls,[],'postmatch artwork must not compete with the battle asset gate');
 }finally{globalThis.Image=previous;}
});
test('a native portrait loads its heavy atlas only after the native player needs fallback',()=>{
 const previous=globalThis.document;globalThis.document={createElement:()=>node()};const paints=[];let options;
 const assets={panels:{selectionHeads:{999:{stillUrl:'/head.png',width:160,height:100}}},hud:{portraits:{999:{animation:{frames:[]}}}},presentation:{portraits:{999:{viewport:[0,0,200,200],nativeMovie:{},animation:true}}},animations:new Set(),schedule(){},drawPortrait(entry){paints.push(entry)},menuAnimations:{image(asset,alt,cls,opts){options=opts;return node()},release(){}}};
 try{
  M8UIAssets.prototype.createPortrait.call(assets,999,{size:200,clearEffect:true});
  assert.equal(paints.length,0,'constructing a native player must not start a 14 MB fallback download');
  options.onFallbackState(true,'native-loading');assert.equal(paints.length,0);
  options.onFallbackState(false,'native-playing');assert.equal(paints.length,0);
  options.onFallbackState(true,'fallback');assert.equal(paints.length,1);assert.equal(assets.animations.size,1);
  options.onFallbackState(false,'native-playing');assert.equal(paints.length,1);assert.equal(assets.animations.size,0);
 }finally{globalThis.document=previous;}
});

import {M6Assets} from '../www/html5/m6_assets.js';
import {SpriteSurface} from '../www/html5/sprite_surface.js';

test('scene gate keeps the map, own and shared attacks, defers large opponent FX until runtime',async()=>{
 const s=new M6Assets(),requests=[],downloads=[];
 const names=['self','shared','opponent','map','tiny'].map(n=>'zh_CN/swf/skills/'+n+'.swf');
 const [self,shared,opponent,map,tiny]=names;
 const assets=Object.fromEntries(names.map(logical=>[logical,{logical,exists:true,url:logical,
  derived:{asset:{url:logical+'.png',width:1024,height:logical===tiny?8:2048}}}]));
 const manifest=logicalResources=>({nativeSupport:'ready',logicalResources});
 const scene={sceneId:9,mapId:19,characters:[{accountId:2,tankId:2,externalId:2},{accountId:1,tankId:1,externalId:1}]};
 s.loadCatalog=async()=>s.catalog={assets,maps:{19:{background:{exists:true,url:'map.jpg'}}},appearances:{},
   dependencyManifests:{maps:{19:manifest([map])},tanks:{1:{baseByExternal:{1:manifest([self,shared])}},2:{baseByExternal:{2:manifest([shared,opponent,map,tiny])}}},
    runtime:{skill:{7:manifest([opponent])}}}};
 s.binary=async a=>{downloads.push(a.url);return new ArrayBuffer(2);};
 s.loadImage=async a=>{requests.push(a.url);s.images.set(a.url,{});};
 let fxStarted=false,fxDone=false,ran=false;
 const stageBytes=s.stageEffectBytes.bind(s);
 s.stageEffectBytes=async()=>{fxStarted=true;await stageBytes();fxDone=true};
 s.prepareScenePresentation=async(scene,prepared)=>{
   assert.ok(fxStarted&&!fxDone,'start HUD before other tanks finish downloading');
   await new Promise(done=>setTimeout(done,5));
   ran=true;return {...prepared,readyHud:true};
 };
 const prepared=await s.prepareScene(scene,1);assert.equal(prepared.supported,true);
 assert.ok(ran&&prepared.readyHud&&fxDone,'entry waits for both HUD and downloads');
 for(const name of [self,shared,map,tiny])assert.ok(requests.includes(name+'.png'),name);
 assert.ok(!requests.includes(opponent+'.png'));
 assert.ok(downloads.includes(opponent+'.png'),'opponent bytes should arrive before input starts');
 await s.preparePacket({type:'sceneUpdate',skills:[{skillId:7}]});
 assert.ok(requests.includes(opponent+'.png'));
 s.releaseScene();
});
test('texture budget evicts unused pages while preserving active frames and re-uploading on demand',()=>{
 const deleted=[];
 const s=new SpriteSurface({getContext:()=>({})},{forceCanvas:true,maxTextureBytes:128});
 s.gl={clear(){},createTexture:()=>({}),bindTexture(){},texParameteri(){},texImage2D(){},deleteTexture(t){deleted.push(t)}};
 s.maxTextureSize=4096;
 const [a,b,c]=Array.from({length:3},()=>({width:4,height:4}));
 const ta=s.texture(a),tb=s.texture(b);s.clear();s.texture(b);s.clear();
 s.texture(c);assert.deepEqual(deleted,[ta]);assert.equal(s.texture(b),tb);assert.equal(s.textureBytes,128);
 assert.notEqual(s.texture(a),ta);assert.equal(s.textures.size,3,'all three active pages must survive the current frame');
 s.clear();s.texture(b);s.clear();assert.ok(s.textureBytes<=128);assert.equal(s.texture(b),tb);
});

import {M7Assets} from '../www/html5/m7_assets.js';
import {RoboHud} from '../www/html5/m7_robo_hud.js';

test('HUD reuses the decoded verified page for CSS and releases it only at eviction',async()=>{
 const s=new M7Assets(),asset={url:'/hud.png',width:5,height:6,sha256:'c'.repeat(64)};
 const previous=globalThis.Image;let reads=0;
 globalThis.Image=class {
   naturalWidth=5;naturalHeight=6;
   set src(url){this.url=url;queueMicrotask(()=>this.onload());}
   decode(){return Promise.resolve();}
 };
 s.binary=async()=>{reads++;return new ArrayBuffer(2)};
 try{
   await s.loadRoboImages({asset},{pin:true});
   s.beginRoboHudFrame();
   const url=s.resolveRoboFrameAsset(asset),node={getAttribute(){return null}};
   RoboHud.prototype.bindImage.call({resolveFrameAsset:a=>s.resolveRoboFrameAsset(a)},node,asset);
   s.endRoboHudFrame();
   assert.equal(node.src,s.images.get(asset.url).url);
   assert.equal(node.src,url);assert.ok(url.startsWith('blob:'));assert.equal(reads,1);
   assert.equal((await fetch(url)).status,200);
   s.releaseScene();await assert.rejects(fetch(url));
 }finally{globalThis.Image=previous;}
});

test('shared HUD pack has only original, hash-matching image bytes and avoids individual requests',async()=>{
 const fs=await import('node:fs'),crypto=await import('node:crypto');
 const data=fs.readFileSync(new URL('../www/html5/assets_m853_hud_641d96428da1e7ec.json',import.meta.url));
 const s=new M7Assets(),original=globalThis.fetch,calls=[];
 globalThis.fetch=async url=>{calls.push(url);return new Response(data)};
 try{
   await s.loadHudPack();
   for(const [sha256,base64] of Object.entries(JSON.parse(data))){
     const bytes=await s.binary({sha256,url:'/one.png'});
     assert.equal(crypto.createHash('sha256').update(Buffer.from(bytes)).digest('hex'),sha256);
     assert.deepEqual(Buffer.from(bytes),Buffer.from(base64,'base64'));
   }
   assert.equal(calls.length,1);
 }finally{globalThis.fetch=original;}
});

test('stageEffectBytes tolerates an unavailable decoration, never a bad hash or cancellation',async()=>{
 const s=new M6Assets(),page={url:'/remote.png',sha256:'c'.repeat(64)};
 s.deferredEffects=[{name:'remote',page}];
 s.readAsset=async()=>{throw new TypeError('network')};
 await s.stageEffectBytes();assert.equal(s.missing.size,1);
 s.readAsset=async()=>new ArrayBuffer(2);
 await assert.rejects(s.stageEffectBytes());assert.equal(s.integrityFailures,1);
 s.readAsset=async()=>{throw new DOMException('aborted','AbortError')};
 await assert.rejects(s.stageEffectBytes(),{name:'AbortError'});
 s.releaseScene();
});
test('compressed effect reuse is scoped to verified bytes in one scene',async()=>{
 const s=new M6Assets(),data=new ArrayBuffer(131072);
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',data)).toString('hex');
 const asset={url:'/effect.png',sha256:hash};
 let reads=0;s.readAsset=async()=>{reads++;return data};
 await s.binary(asset);await s.binary(asset);assert.equal(reads,1);
 await assert.rejects(s.binary({...asset,sha256:'d'.repeat(64)}));
 assert.equal(reads,2);assert.equal(s.compressedBytes,data.byteLength);
 s.releaseScene();assert.equal(s.compressedBytes,0);await s.binary(asset);assert.equal(reads,3);
});

test('distance skills stage adjacent compressed pages once, within the extra transfer budget',()=>{
 const s=new M6Assets(),name='zh_CN/swf/skills/tether.swf';
 const pages=Array.from({length:6},(_,i)=>({url:'tether_distance_'+i+'.png',width:4096,height:4059,bytes:3800000,sha256:(i+1).toString(16).repeat(64)}));
 s.catalog={assets:{[name]:{exists:true,logical:name,url:name,derived:{mode:'distance-frames',assets:pages}}}};
 const manifest={logicalResources:[name]};
 const ready=s.splitSceneEffects({manifests:[manifest,manifest]},{characters:[{accountId:1}]},1,[name,name]);
 assert.deepEqual(ready,[name]);assert.deepEqual(s.deferredEffects.map(e=>e.page.url),pages.slice(1,4).map(p=>p.url));
});
test('distance crop keeps neighbouring pixels for interpolation and releases slices with the source',()=>{
 const surface=new SpriteSurface({getContext:()=>({})},{forceCanvas:true}),history=[];
 surface.gl={deleteTexture(){}};
 surface.canvas={ownerDocument:{createElement(){return {getContext:()=>({drawImage(...args){history.push(args)}})}}}};
 const page={width:4096,height:4059},frame={sx:55,sy:0,w:345,h:70};
 const tile=surface.atlasRegion(page,frame,{distance:true});
 assert.deepEqual(history[0],[page,54,0,347,71,0,0,347,71]);
 assert.equal(tile.sx,1);assert.equal(tile.sy,0);
 assert.equal(surface.atlasRegion(page,frame,{distance:true}),tile);
 assert.equal(surface.atlasRegion(page,{...frame,sx:1.5},{distance:true}),null);
 surface.releaseTexture(page);assert.notEqual(surface.atlasRegion(page,frame,{distance:true}),tile);
 for(let i=0;i<70;i++)surface.atlasRegion(page,{...frame,sx:i+1},{distance:true});
 assert.ok(surface.distanceTiles.size<=48&&surface.distanceBytes<=8*1024*1024);
 surface.releaseTexture(page);assert.equal(surface.distanceBytes,0);
});

test('decode large distance sheets once, release the bitmap and fall back when unavailable',async()=>{
 const s=new M6Assets(),previous=globalThis.createImageBitmap,oldImage=globalThis.Image;
 const page={url:'/beam_distance_1.png',width:4096,height:4059,sha256:'b'.repeat(64)};
 s.binary=async()=>new ArrayBuffer(8);
 let closed=0;
 const bitmap={width:4096,height:4059,close(){closed++}};
 globalThis.createImageBitmap=async blob=>{assert.equal(blob.type,'image/png');return bitmap};
 globalThis.Image=class {
   naturalWidth=4096;naturalHeight=4059;
   set src(url){queueMicrotask(()=>this.onload())}
   decode(){return Promise.resolve()}
 };
 try{
   assert.equal(await s.loadImage(page),bitmap);
   assert.equal(s.decodedBytes,4096*4059*4);
   s.releaseScene();assert.equal(closed,1);assert.equal(s.decodedBytes,0);
   globalThis.createImageBitmap=async()=>{throw Error('unsupported')};
   assert.ok((await s.loadImage(page)) instanceof Image);
   s.releaseScene();assert.equal(s.reservedDecodedBytes,0);
   globalThis.createImageBitmap=async()=>{s.releaseScene();return bitmap};
   await assert.rejects(s.loadImage(page));assert.equal(closed,2);assert.equal(s.reservedDecodedBytes,0);
 }finally{
   globalThis.Image=oldImage;
   if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap;
 }
});

test('late legacy audio lookup uses the verified replacement in the same scene only',async()=>{
 const s=new M7Assets(),legacy='zh_CN/sound/tank/hitbody.mp3';
 const native={logical:'zh_CN/sound/death/hitbody.mp3',url:'/rez/zh_CN/sound/death/hitbody.mp3',
   sha256:'a'.repeat(64),exists:true,bytes:4};
 const previous=M6Assets.prototype.prepareScene;
 s.binary=async()=>new ArrayBuffer(4);
 s.decodeAudio=async()=>({numberOfChannels:1,length:4,duration:1,getChannelData(){}});
 M6Assets.prototype.prepareScene=async function(){
   this.releaseScene();
   await this.prepareNativeHitSound({asset:native,replacesLogical:legacy});
   await this.loadResource({logical:legacy,exists:false});
   this.recordMissing('other','source_absent');
   return {supported:true,roboHudCatalog:{}};
 };
 try{
   await s.prepareScene({mapId:0},1);
   assert.equal(s.source({logical:legacy}).url,native.url);
   assert.ok(!s.missing.has(legacy));assert.ok(s.missing.has('other'));
   s.releaseScene();assert.equal(s.source({logical:legacy}).logical,legacy);
 }finally{M6Assets.prototype.prepareScene=previous}
});

test('large world effect atlases decode to bitmap outside the frame loop',async()=>{
 const s=new M6Assets();
 const page={url:'/effect_root_0.png',width:2048,height:1600,sha256:'a'.repeat(64)};
 const previous=globalThis.createImageBitmap,oldImage=globalThis.Image;
 const bitmap={width:page.width,height:page.height,close(){}};
 globalThis.createImageBitmap=async()=>bitmap;
 globalThis.Image=class {set src(_) {queueMicrotask(()=>this.onload())} decode(){}};
 s.binary=async()=>new ArrayBuffer(8);
 try{assert.equal(await s.loadImage(page),bitmap);}
 finally{
  s.releaseScene();globalThis.Image=oldImage;
  if(previous)globalThis.createImageBitmap=previous;else delete globalThis.createImageBitmap;
 }
});
test('verified PNG bytes are shared between alternate source paths',async()=>{
 const s=new M6Assets(),data=new ArrayBuffer(150000);
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',data)).toString('hex');
 let count=0;s.readAsset=async()=>{count++;return data;};
 const a={url:'/atlas.png',sha256:hash},b={...a,url:'/other/atlas.png'};
 await Promise.all([s.binary(a),s.binary(b)]);
 assert.equal(count,1);assert.equal(s.compressedBytes,data.byteLength);
 s.releaseScene();
});

test('a failed atlas mirror does not cancel a verified alternate URL',async()=>{
 const s=new M6Assets(),data=new ArrayBuffer(150000);
 const sha256=Buffer.from(await crypto.subtle.digest('SHA-256',data)).toString('hex');
 const urls=[];s.readAsset=async a=>{
  urls.push(a.url);if(a.url==='/missing.png')throw Error('missing');
  return data;
 };
 const [old,next]=await Promise.allSettled([
  s.binary({url:'/missing.png',sha256}),s.binary({url:'/valid.png',sha256})
 ]);
 assert.equal(old.reason.name,'AssetTransferError');
 assert.equal(next.value,data);assert.deepEqual(urls,['/missing.png','/valid.png']);
 s.releaseScene();
});
