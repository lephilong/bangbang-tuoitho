import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {nativeStaticFilter,nativeRenderableFilter,NATIVE_STONE_SOURCE,NativeStatusPresentation} from '../www/html5/m72_status_presentation.js';
import {colorMatrixPixel,nativeConvolutionImage,colorGroupBounds} from '../www/html5/m72_sprite_filters.js';
test('stone uses the original convolution then gray, with Adobe-verified zero padding',()=>{
 const f=nativeStaticFilter(2),pass=nativeRenderableFilter(f);
 assert.equal(f.rendererReady,true);
 assert.equal(f.matrix,NATIVE_STONE_SOURCE.grayMatrix);
 assert.equal(pass.kind,'stone');assert.equal(pass.complete,true);
 assert.equal(NATIVE_STONE_SOURCE.matrix.length,8,'Keep the eight authored coefficients as provenance');
 assert.deepEqual(NATIVE_STONE_SOURCE.resolvedMatrix,[-2,-1,-1,0,1,0,1,2,0],
  'Adobe Flash 32.0.0.465 pads the native constructor array with zero');
 assert.equal(pass.convolution,NATIVE_STONE_SOURCE);assert.equal(f.unresolved,null);
 assert.deepEqual([...colorMatrixPixel([89,42,167,160],pass.matrix)],[89,89,89,160]);
});
test('native convolution matches Adobe signed-kernel, bias, clamp and preserved alpha controls',()=>{
 const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/m848_adobe_stone.json',import.meta.url)));
 const rgba=hex=>[16,8,0,24].map(shift=>(parseInt(hex,16)>>>shift)&255);
 const src=new Uint8ClampedArray(fixture.source.flatMap(rgba)),expected=fixture.convolution.flatMap(rgba);
 const actual=nativeConvolutionImage(src,5,5,NATIVE_STONE_SOURCE);
 for(let i=0;i<actual.length;i++){
  if(i%4===3)assert.equal(actual[i],expected[i]);
  else assert.ok(Math.abs(actual[i]-expected[i])<=3,'Native integer/premultiplied rounding at '+i);
 }
 const control={...NATIVE_STONE_SOURCE,resolvedMatrix:Array(9).fill(0),divisor:1,bias:100};
 const zero=nativeConvolutionImage(src,5,5,control);
 for(let i=0;i<zero.length;i++)assert.equal(zero[i],i%4===3?src[i]:100);
 assert.deepEqual([...src],fixture.source.flatMap(rgba),'Input neighbors are never modified in place');
 assert.throws(()=>nativeConvolutionImage(src,5,5,{...control,resolvedMatrix:[0]}),/verified/);
});
test('convolution retains the single offscreen neighbor required at a clipped viewport edge',()=>{
 const commands=[{options:{x:0,y:5,width:10,height:8,rotation:0}}];
 assert.equal(colorGroupBounds(commands,1,10,10).x,0);
 assert.equal(colorGroupBounds(commands,1,10,10,1).x,-1);
 assert.equal(colorGroupBounds(commands,1,10,10,1).width,6);
});
test('known freeze/golden and no-filter states retain their complete/empty pass',()=>{
 for(const type of [3,7]){
  const f=nativeStaticFilter(type),p=nativeRenderableFilter(f);
  assert.equal(p.matrix,f.matrix);assert.equal(p.kind,f.kind);assert.equal(p.complete,true);
 }
 assert.equal(nativeRenderableFilter(nativeStaticFilter(0)),null);
 assert.equal(nativeRenderableFilter(null),null);
 assert.equal(nativeRenderableFilter({kind:'stone',partialMatrix:Array(20).fill(0)}),null,
  'An arbitrary partial matrix cannot claim the verified native pass');
});
test('native stone callbacks apply the complete chain to body and cannon and remove it without changing actor state',()=>{
 const body={format:'swf-derived'},catalog={appearances:{1:{body}},buffs:{2:{nBuffShowType:2}}};
 const actor={objectId:1,lifeEpoch:1,buffs:{1:{instanceId:1,templateId:2}},buffPresentation:{nativeHistory:[
  {sequence:1,receivedAt:10,operation:'add',templateId:2,nativeOrderSnapshot:[{instanceId:1,templateId:2}]}
 ]}};
 const status=new NativeStatusPresentation(),before=JSON.stringify(actor);
 const added=status.sample({actor,catalog,body,baseExternalId:1,now:10});
 assert.equal(added.staticState,true);
 for(const component of ['body','cannon']){
  const pass=nativeRenderableFilter(added[component+'Filter']);
  assert.equal(pass.kind,'stone');assert.equal(pass.complete,true);assert.equal(pass.convolution,NATIVE_STONE_SOURCE);
 }
 assert.equal(JSON.stringify(actor),before);
 actor.buffs={};actor.buffPresentation.nativeHistory.push({sequence:2,receivedAt:20,operation:'remove',templateId:2,nativeOrderSnapshot:[]});
 const removed=status.sample({actor,catalog,body,baseExternalId:1,now:20});
 assert.equal(removed.staticState,false);
 assert.equal(nativeRenderableFilter(removed.bodyFilter),null);assert.equal(nativeRenderableFilter(removed.cannonFilter),null);
});
