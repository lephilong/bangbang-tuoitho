import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {resultRosterMedals,resultRewardPage} from '../www/html5/m828_result.js';
import {RESULT_NATIVE_CATALOG} from '../www/html5/m828_result_catalog.js';
import {postmatchModel} from '../www/html5/m86_postmatch.js';

test('result tank appearance uses the same accepted combat actor and respects an explicit empty halo',()=>{
 const combat={selfAccountId:1,result:{sceneId:7,mapId:19,winCamp:1,actors:[{accountId:1,tankId:11,camp:1,stats:[]},{accountId:2,tankId:22,camp:2,stats:[]}]},
  actors:{a:{accountId:1,tankId:11,externalId:123,tankLevel:6,haloId:0},b:{accountId:2,tankId:22,externalId:456,tankLevel:5}}};
 const state={accountId:1,flow:{scene:{sceneId:7},roster:[{accountId:1,tankId:11,tankLevel:1,haloId:99},{accountId:2,tankId:22,externalId:888,tankLevel:1}]}};
 const model=postmatchModel(combat,state);assert.equal(model.self.tank.externalId,123);assert.equal(model.self.tank.level,6);assert.equal(model.self.tank.haloId,0);assert.equal(model.players[1].tank.externalId,456);
 combat.actors.a.tankId=999;assert.equal(postmatchModel(combat,state).self.tank.level,1,'a transformed actor for a different tank cannot overwrite settlement appearance');
});
test('native row medals distinguish team MVP nominees from the all-round movie award',()=>{
 const result={mapId:19,killerId:1,assisterId:2,kdaId:3,victoryMvpId:1,defeatMvpId:2,destroyerId:1};
 assert.deepEqual(resultRosterMedals(result,1).filter(m=>m.visible).map(m=>m.state),['kill','allRound']);
 assert.deepEqual(resultRosterMedals(result,3).filter(m=>m.visible),[]);result.mapId=12;assert.ok(resultRosterMedals(result,1).find(m=>m.state==='demolish').visible);
});
test('every authoritative reward remains available through bounded five-slot pages',()=>{
 const items=Array.from({length:12},(_,i)=>({templateId:i+1,count:i+2})),found=[];
 for(let page=0;page<3;page++)found.push(...resultRewardPage(items,page).items.filter(Boolean));assert.deepEqual(found,items);
 assert.equal(resultRewardPage(items,100).page,2);assert.equal(resultRewardPage(items,-2).page,0);assert.deepEqual(resultRewardPage([],0),{page:0,pages:1,items:[null,null,null,null,null]});
});
test('published result descriptors retain source metadata and every local bitmap hash',()=>{
 const assets=[...Object.values(RESULT_NATIVE_CATALOG.bitmaps),...Object.values(RESULT_NATIVE_CATALOG.logicalImagePaths)];assert.ok(assets.length>60);
 for(const a of assets){const bytes=fs.readFileSync(new URL('../www'+a.url,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);assert.match(a.sourceUrl,/^https:\/\/netzone\.id\.vn\//);}
 const frame=RESULT_NATIVE_CATALOG.components[RESULT_NATIVE_CATALOG.aliases.ResultPvpBroadFrame];assert.equal(frame.defaults.width,977);assert.equal(frame.defaults.height,618);
});
