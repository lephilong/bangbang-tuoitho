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

import {sourceCompetition,sourceCompetitionPrizes,teamPveAwards} from '../www/html5/m834_original_rules.js';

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
