import test from 'node:test';
import assert from 'node:assert/strict';
import {activityAvailability,activityRoute} from '../www/html5/m834_activities.js';
import {filterActivities} from '../www/html5/m834_activities.js';
import {sourceEventChecklist,sourceEventMinimumLevel,financeFundPreview} from '../www/html5/m834_original_rules.js';
import {EVENT_SOURCE_CONSTANTS} from '../www/html5/m834_event_constants.js';
import {GIFTS_NATIVE_CATALOG} from '../www/html5/m834_gifts_catalog.js';

test('activity center opens only implemented destinations and preserves closed events',()=>{
 for(const [id,route]of [[309,'mystery'],[350,'wheel'],[99124,'growth'],[990040,'bonfire'],[8,'worldboss']])assert.equal(activityRoute({nId:id,nLevel:1},{level:36,hour:15}),route);
 for(const [id,route]of [[99007,'returning'],[99016,'online_peak'],[99042,'online_rewards']])assert.equal(activityRoute({nId:id},{level:36,hour:15}),route);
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
 for(const id of [3,5,403,404])assert.equal(activityRoute({nId:id},{level:99,hour:20}),id<10?'happy':'fireball');
});

test('displayed reference bonuses preserve count, silver, EXP and materials by settlement type',()=>{
 assert.deepEqual(sourceCompetitionPrizes(1).map(row=>row[1]),[308,270,231]);
 assert.deepEqual(sourceCompetitionPrizes(3).map(row=>row[1]),[186,177,168]);
 assert.equal(sourceCompetitionPrizes(4),null);
 assert.deepEqual(teamPveAwards.map(row=>[row.silver,row.exp,row.quantity]),[[2500,497,50],[2000,385,45],[1500,274,40]]);
});


test('source guides distinguish missing source rules from the implemented local trials',()=>{
 const mappings={
  1:[1],2:[2],3:[3,5],4:[4,6,7],28:[401,402],32:[403,404],7:[99007],
  16:[99016],35:[99035],36:[99036],42:[99042],135:[351],
 };
 for(const [type,ids] of Object.entries(mappings))for(const nId of ids){
  const row={nId,nType:Number(type),nLevel:1};
  assert.ok(sourceEventGuide(row).facts.length);
  assert.ok(sourceEventGuide(row).missing);
  assert.equal(activityRoute(row,{level:36,hour:20}),({99036:'finance',99035:'cloud',351:'roulette14',99007:'returning',99016:'online_peak',99042:'online_rewards',4:'pvp_drop',6:'pvp_drop',7:'pvp_drop',1:'team_ladder',2:'team_cup',401:'firepower',402:'firepower',3:'happy',5:'happy',403:'fireball',404:'fireball'})[nId]||null);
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

test('event filters partition the real catalog without advertising locked events as playable',()=>{
 const all=GIFTS_NATIVE_CATALOG.activities;
 const available=filterActivities(all,'available'),locked=filterActivities(all,'locked');
 assert.equal(all.length,23);assert.equal(available.length,23);assert.equal(locked.length,0);
 assert.deepEqual(filterActivities(all,'all'),all);
 assert.equal(new Set([...available,...locked].map(row=>row.nId)).size,all.length);
 for(const row of locked){
  assert.ok(sourceEventChecklist(row).length);
  assert.equal(activityRoute(row,{phase:'lobby',level:99,hour:20}),null);
 }
 assert.ok(available.some(row=>row.nId===39));
 assert.equal(activityRoute(available.find(row=>row.nId===39),{level:99,hour:23}),null);
});

test('source condition checks reflect real collection, level and time without opening unsupported matches',()=>{
 const row=GIFTS_NATIVE_CATALOG.activities.find(row=>row.nId===401);
 const tanks=[1,2,3,4,5].map(tankId=>({tankId,containerType:0}));
 const context={phase:'lobby',level:8,tanks,serverSeconds:Date.parse('2026-12-15T17:00:00+07:00')/1000};
 const byId=opts=>Object.fromEntries(sourceEventChecklist(row,opts).map(check=>[check.id,check.state]));
 assert.deepEqual(byId(context),{lobby:'pass',level:'pass',schedule:'pass',tanks:'pass','team-selection':'unknown','server-rules':'unknown'});
 assert.equal(byId({...context,level:7}).level,'fail');
 assert.equal(byId({...context,phase:'scene'}).lobby,'fail');
 assert.equal(byId({...context,serverSeconds:context.serverSeconds+3600}).schedule,'fail');
 assert.equal(byId({...context,serverSeconds:null}).schedule,'unknown');
 assert.equal(byId({...context,tanks:[...tanks.slice(0,4),tanks[0],{tankId:8,containerType:1}]}).tanks,'fail');
 assert.equal(byId({}).tanks,'unknown');assert.equal(byId({}).level,'unknown');
 assert.equal(activityRoute(row,{level:99,hour:17}),'firepower');
});

test('login quest dates are independent from unresolved ticket expiry and actual claim availability',()=>{
 const row=GIFTS_NATIVE_CATALOG.activities.find(row=>row.nId===351);
 const state=iso=>sourceEventChecklist(row,{phase:'lobby',level:36,serverSeconds:Date.parse(iso)/1000});
 for(const [iso,expected] of [['2024-12-31T23:59:59+07:00','fail'],['2025-01-01T00:00:00+07:00','pass'],['2030-12-31T23:59:59+07:00','pass'],['2031-01-01T00:00:00+07:00','fail']]){
  const checks=state(iso);assert.equal(checks.find(r=>r.id==='login-period').state,expected);
  assert.equal(checks.find(r=>r.id==='ticket-validity').state,'unknown');
 }
 assert.equal(sourceEventChecklist(row).find(r=>r.id==='login-period').state,'unknown');
 assert.deepEqual(sourceEventChecklist({nId:1,nType:999}),[]);
});

test('finance preview preserves all seven reward days without borrowing the separate growth fund',()=>{
 assert.equal(financeFundPreview.length,7);
 assert.equal(financeFundPreview.reduce((sum,row)=>sum+row.gift,0),80);
 assert.equal(financeFundPreview.at(-1).day,7);
 assert.ok(Object.isFrozen(financeFundPreview)&&financeFundPreview.every(Object.isFrozen));
});

test('source finance minimum is sixteen and the separate growth maximum is not applied to finance',()=>{
 const row=GIFTS_NATIVE_CATALOG.activities.find(row=>row.nId===99036);
 assert.equal(row.nLevel,1); // Generic activity row is not the actual finance gate.
 assert.equal(sourceEventMinimumLevel(row),16);
 const levelState=level=>sourceEventChecklist(row,{phase:'lobby',level}).find(r=>r.id==='level').state;
 assert.equal(levelState(15),'fail');assert.equal(levelState(16),'pass');assert.equal(levelState(99),'pass');
 assert.deepEqual(EVENT_SOURCE_CONSTANTS.finance,{price:100,minimumLevel:16});
 assert.match(sourceEventGuide(row).facts.join(' '),/ngày lịch/);
 for(const level of [1,15,16,99])assert.equal(activityRoute(row,{level,hour:20}),level>=16?'finance':null);
});

test('cloud formula facts preserve the guaranteed wrapper and four related boxes for the trial handler',()=>{
 assert.deepEqual(EVENT_SOURCE_CONSTANTS.cloud,{price:100,packageId:3206016,boxIds:[3206019,3206020,3206021,3206022]});
 const row=GIFTS_NATIVE_CATALOG.activities.find(row=>row.nId===99035);
 assert.match(sourceEventGuide(row).facts.join(' '),/Loại tiền thanh toán chưa được xác minh/);
 assert.equal(sourceEventChecklist(row).find(r=>r.id==='payment-currency').state,'unknown');
 assert.equal(activityRoute(row,{level:99,hour:20}),'cloud');
});
