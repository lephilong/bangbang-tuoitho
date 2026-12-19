test('scheduled team events disable entry outside their server window while keeping the guide available',()=>{
 const row=C.activities.find(r=>r.nId===1);
 assert.equal(activityRoute(row,{level:5,hour:20,serverSeconds:1770000000}),null);
 assert.match(activityAvailability(row,{level:5,hour:20,serverSeconds:1770000000}).message,/Ngoài giờ thi đấu|Lịch tiếp theo/);
});
import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignQuantity} from '../www/html5/m836_campaigns.js';
import {activityAvailability} from '../www/html5/m834_activities.js';
import {activityRoute} from '../www/html5/m834_activities.js';
import {GIFTS_NATIVE_CATALOG as C} from '../www/html5/m834_gifts_catalog.js';

test('campaign quantity respects the smaller of daily quota, remaining stock and the maximum batch',()=>{
 for(const text of ['0','-1','1.5','1e1','Infinity','NaN','',true,'21'])assert.equal(campaignQuantity(text,20),null);
 assert.equal(campaignQuantity('10',20),10);
 assert.equal(campaignQuantity('10',9),null);
 assert.equal(campaignQuantity('1',0),null);
 assert.equal(campaignQuantity('20',999),20);
});

test('the separate source roulette and cloud use their real handlers and cannot open from a battle',()=>{
 for(const [id,route]of [[351,'roulette14'],[99035,'cloud']]){
  const row=C.activities.find(r=>r.nId===id);
  assert.equal(activityRoute(row,{level:1,hour:12}),route);
  assert.equal(activityRoute(row,{phase:'scene',level:36,hour:12}),null);
 }
 assert.equal(activityRoute(C.activities.find(r=>r.nId===350),{level:36}),'wheel');
});

test('all three source multi-drop sessions reach the actual random PvP event panel',()=>{
 for(const id of [4,6,7]){
  const row=C.activities.find(r=>r.nId===id);
  assert.equal(activityRoute(row,{level:1,hour:10}),'pvp_drop');
  assert.equal(activityRoute(row,{phase:'scene',level:36,hour:10}),null);
 }
});

test('team ladder and weekend cup open only their server-backed competition panels',()=>{
 for(const [id,route] of [[1,'team_ladder'],[2,'team_cup']]){
  const row=C.activities.find(r=>r.nId===id);
  assert.equal(activityRoute(row,{level:5,hour:20}),route);
  assert.equal(activityRoute(row,{level:4,hour:20}),null);
  assert.equal(activityRoute(row,{phase:'scene',level:36,hour:20}),null);
 }
});

import {battleMapName,battleObjectiveText,isFirepowerRoom} from '../www/html5/m810_modes.js';

test('acknowledged firepower room has a distinct battle label and ordinary rooms retain theirs',()=>{
 const room={roomType:2,name:'Hỏa lực · 5v5'};
 assert.equal(isFirepowerRoom(room),true);
 assert.match(battleMapName(19,room),/Hỏa lực/);
 assert.match(battleObjectiveText(19,room),/20%/);
 assert.equal(isFirepowerRoom({...room,roomType:9}),false);
 assert.doesNotMatch(battleMapName(19),/Hỏa lực/);
 assert.doesNotMatch(battleObjectiveText(19),/20%/);
});
