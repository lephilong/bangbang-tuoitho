import test from 'node:test';
import assert from 'node:assert/strict';
import {activityRoute} from '../www/html5/m834_activities.js';

test('activity center opens only implemented destinations and preserves closed events',()=>{
 for(const [id,route]of [[309,'mystery'],[350,'wheel'],[99124,'growth'],[990040,'bonfire']])assert.equal(activityRoute({nId:id,nLevel:1},{level:36,hour:15}),route);
 for(const id of [351,99007,99016,99035,99036,99042])assert.equal(activityRoute({nId:id},{level:36,hour:15}),null);
 assert.equal(activityRoute({nId:309},{phase:'scene',level:36,hour:15}),null);
});
test('ranked center checks the exact opening boundary and source minimum level',()=>{
 const row={nId:39,nLevel:15};
 for(const [hour,level,expected]of [[8,36,null],[9,14,null],[9,15,'hall'],[21,15,'hall'],[22,36,null]])assert.equal(activityRoute(row,{hour,level}),expected);
});
