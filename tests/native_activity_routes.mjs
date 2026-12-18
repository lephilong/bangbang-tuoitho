import test from 'node:test';
import assert from 'node:assert/strict';
import {activityAvailability,activityRoute} from '../www/html5/m834_activities.js';

test('activity center opens only implemented destinations and preserves closed events',()=>{
 for(const [id,route]of [[309,'mystery'],[350,'wheel'],[99124,'growth'],[990040,'bonfire'],[8,'worldboss']])assert.equal(activityRoute({nId:id,nLevel:1},{level:36,hour:15}),route);
 for(const id of [351,99007,99016,99035,99036,99042])assert.equal(activityRoute({nId:id},{level:36,hour:15}),null);
 assert.equal(activityRoute({nId:309},{phase:'scene',level:36,hour:15}),null);
});
test('ranked center checks the exact opening boundary and source minimum level',()=>{
 const row={nId:39,nLevel:15};
 for(const [hour,level,expected]of [[8,36,null],[9,14,null],[9,15,'ranked'],[21,15,'ranked'],[22,36,null]])assert.equal(activityRoute(row,{hour,level}),expected);
});

test('activity center explains each unavailable state and lets the boss panel show its live schedule',()=>{
 const row={nId:39,nLevel:15};
 assert.match(activityAvailability(row,{phase:'room'}).message,/Về sảnh/);
 assert.match(activityAvailability(row,{level:14,hour:10}).message,/cấp 15/);
 assert.match(activityAvailability(row,{level:15}).message,/đồng bộ giờ/);
 assert.match(activityAvailability(row,{level:15,hour:22}).message,/09:00/);
 assert.equal(activityRoute({nId:8,nLevel:1},{level:1,hour:9}),'worldboss');
});

import {sourceCompetition,sourceCompetitionPrizes,teamPveAwards,sourceEventGuide,permanentTankCount,luckyRoulettePreview} from '../www/html5/m834_original_rules.js';

test('source schedules distinguish two fire-power sessions and exclude days outside their mask',()=>{
 const time=(localISO)=>Date.parse(localISO+'+07:00')/1000;
 assert.equal(sourceCompetition(402,time('2026-12-15T11:59:59')).inWindow,false);
 assert.equal(sourceCompetition(402,time('2026-12-15T12:00:00')).inWindow,true);
 assert.equal(sourceCompetition(402,time('2026-12-15T13:00:00')).inWindow,false);
 assert.equal(sourceCompetition(401,time('2026-12-15T12:30:00')).inWindow,false);
 assert.equal(sourceCompetition(401,time('2026-12-15T17:30:00')).inWindow,true);
 assert.equal(sourceCompetition(401,time('2026-12-16T17:30:00')).inWindow,false);
 assert.deepEqual(sourceCompetition(401,time('2026-12-16T17:30:00')).next,{weekday:'Thứ Năm',time:'17:00'});
 assert.deepEqual(sourceCompetition(2,time('2026-12-13T20:00:00')).next,{weekday:'Thứ Bảy',time:'19:00'});
 assert.equal(sourceCompetition(99042),null);
 for(const id of [4,3,6,5,2,1,7,401,402,403,404])assert.equal(activityRoute({nId:id},{level:99,hour:20}),null);
});

test('displayed reference bonuses preserve count, silver, EXP and materials by settlement type',()=>{
 assert.deepEqual(sourceCompetitionPrizes(1).map(row=>row[1]),[308,270,231]);
 assert.deepEqual(sourceCompetitionPrizes(3).map(row=>row[1]),[186,177,168]);
 assert.equal(sourceCompetitionPrizes(4),null);
 assert.deepEqual(teamPveAwards.map(row=>[row.silver,row.exp,row.quantity]),[[2500,497,50],[2000,385,45],[1500,274,40]]);
});


test('source guides cover the locked events without treating reference rules as live',()=>{
 const mappings={
  1:[1],2:[2],3:[3,5],4:[4,6,7],28:[401,402],32:[403,404],7:[99007],
  16:[99016],35:[99035],36:[99036],42:[99042],135:[351],
 };
 for(const [type,ids] of Object.entries(mappings))for(const nId of ids){
  const row={nId,nType:Number(type),nLevel:1};
  assert.ok(sourceEventGuide(row).facts.length);
  assert.ok(sourceEventGuide(row).missing);
  assert.equal(activityRoute(row,{level:36,hour:20}),null);
 }
 assert.equal(sourceEventGuide({nType:28}).permanentTanks,5);
 assert.match(sourceEventGuide({nType:35}).facts.join(' '),/20 phần\/ngày/);
 assert.match(sourceEventGuide({nType:32}).facts.join(' '),/8 tank/);
 assert.equal(permanentTankCount(null),null);
 const owned=[1,2,3,4,5,5].map(tankId=>({tankId,containerType:0}));
 assert.equal(permanentTankCount([...owned,{tankId:6,containerType:1},null]),5);
});


test('roulette preview retains the conditional prize and full base weight table',()=>{
 assert.equal(luckyRoulettePreview.length,12);
 assert.equal(luckyRoulettePreview.reduce((total,row)=>total+row.weight,0),10000000);
 assert.deepEqual(luckyRoulettePreview.filter(row=>row.requiredUses).map(row=>[row.id,row.requiredUses]),[[146,10]]);
 assert.equal(luckyRoulettePreview.find(row=>row.id===155).weight,3000);
 assert.equal(luckyRoulettePreview.find(row=>row.id===148).quantity,2);
});
