import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {M847_CATALOG_FILE} from '../www/html5/m847_body_timelines.js';
const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/m851/native_jpegs.json',import.meta.url)));

test('source JPEG3 frames use the bitmap colors exported by Adobe with unchanged alpha',()=>{
 const current=JSON.parse(fs.readFileSync(new URL('../www/html5/'+M847_CATALOG_FILE,import.meta.url)));
 assert.equal(fixture.cases.length,4);
 for(const s of fixture.fixtureSamples){
  const frame=current.bindings[s.sourceIndex].derived.layers[s.layerIndex].frames[0];
  assert.equal(frame.asset.sha256,s.atlasSha256);
  const bytes=fs.readFileSync(new URL('./fixtures/m851/'+s.file,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),s.sha256);
  assert.equal(bytes.readUInt32BE(16),frame.w);assert.equal(bytes.readUInt32BE(20),frame.h);
 }
});

test('the M850 catalog stays byte-identical for existing tabs',()=>{
 const bytes=fs.readFileSync(new URL('../www/html5/m850_native_body_catalog.json',import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'6fe87c87fec26cba982e9ad21449bd763dae881afd47f2123524daef4e9f5cdb');
});
