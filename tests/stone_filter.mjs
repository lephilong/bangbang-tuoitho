import test from 'node:test';
import assert from 'node:assert/strict';
import {nativeStaticFilter,nativeRenderableFilter,NATIVE_STONE_SOURCE} from '../www/html5/m72_status_presentation.js';
import {colorMatrixPixel} from '../www/html5/m72_sprite_filters.js';
test('stone restores its verified source gray pass and explicitly retains the unresolved convolution',()=>{
 const f=nativeStaticFilter(2),pass=nativeRenderableFilter(f);
 assert.equal(f.rendererReady,false);assert.equal(f.matrix,null);
 assert.equal(f.partialMatrix,NATIVE_STONE_SOURCE.grayMatrix);
 assert.equal(pass.kind,'stone-gray-only');assert.equal(pass.complete,false);
 assert.equal(NATIVE_STONE_SOURCE.matrix.length,8,'Do not invent a ninth native coefficient');
 assert.match(f.unresolved,/eight-coefficients/);
 assert.deepEqual([...colorMatrixPixel([89,42,167,160],pass.matrix)],[89,89,89,160]);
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
