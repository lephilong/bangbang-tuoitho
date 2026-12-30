import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {mergeM875RankEffects} from '../www/html5/m8_assets.js';
import {M875_LEVEL_STRIPS,M875_RANK_STRIPS} from '../www/html5/m875_rank_effects_catalog.js';

test('recovered strips retain original PNG bytes and exact source sheet dimensions', async()=>{
  assert.equal(Object.keys(M875_LEVEL_STRIPS).length,6);
  assert.equal(Object.keys(M875_RANK_STRIPS).length,7);
  assert.equal(M875_RANK_STRIPS['5'],undefined);
  for(const [kind,rows] of [['level',M875_LEVEL_STRIPS],['rank',M875_RANK_STRIPS]]) {
    for(const row of Object.values(rows)) {
      const local=row.url.split('?')[0].replace(/^\/html5\//,'../www/html5/');
      const data=await readFile(new URL(local,import.meta.url));
      assert.equal(createHash('sha256').update(data).digest('hex'),row.sha256);
      assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.equal(data.readUInt32BE(16),row.width*(kind==='level'?row.frames:1));
      assert.equal(data.readUInt32BE(20),row.height*(kind==='rank'?row.frames:1));
      assert.ok(row.frames>0&&row.fps>0);
    }
  }
});

test('asset integration adds verified chrome strips without mutating source aliases',async()=>{
  const catalog=JSON.parse(await readFile(new URL('../www/html5/m83_presentation_catalog.json',import.meta.url),'utf8'));
  const resources=new Map();
  for(const [id,row] of Object.entries(M875_LEVEL_STRIPS)) {
    const original=catalog.assets[`chrome.charLevelEffect${id}`];
    assert.ok(original?.nativeMovie,'Missing original movie for level effect '+id);
    resources.set(`chrome.charLevelEffect${id}`,original);resources.set(original.logical,original);
  }
  const assets={resources,get:key=>resources.get(key),flowPresentation:{sections:{}}};
  const result=mergeM875RankEffects(assets);
  assert.equal(result.levelIds.length,6);assert.equal(result.rankIds.length,7);
  for(const [id,row] of Object.entries(M875_LEVEL_STRIPS)) {
    assert.equal(assets.get(`chrome.charLevelEffect${id}`).levelStrip,row);
    assert.equal(assets.get(catalog.assets[`chrome.charLevelEffect${id}`].logical).levelStrip,undefined);
  }
  assert.deepEqual(assets.flowPresentation.sections,{});
  assert.deepEqual(assets.flowPresentation.rankStrips,M875_RANK_STRIPS);
});

test('different SWF provenance is not silently assigned another effect strip',()=>{
  const original={source:{sha256:'different-original'}};
  const resources=new Map([['chrome.charLevelEffect1',original]]);
  const assets={resources,get:key=>resources.get(key),flowPresentation:{}};
  assert.deepEqual(mergeM875RankEffects(assets).levelIds,[]);
  assert.equal(resources.get('chrome.charLevelEffect1'),original);
  assert.equal(original.levelStrip,undefined);
});
