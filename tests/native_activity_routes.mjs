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
