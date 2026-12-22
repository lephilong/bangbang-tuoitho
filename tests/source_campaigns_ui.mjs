import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignQuantity,M836Campaigns} from '../www/html5/m836_campaigns.js';
import {activityAvailability} from '../www/html5/m834_activities.js';
import {activityRoute} from '../www/html5/m834_activities.js';
import {GIFTS_NATIVE_CATALOG as C} from '../www/html5/m834_gifts_catalog.js';

test('outside match hours the competition panel remains reachable for registration and rewards',()=>{
 const context={level:36,hour:1,serverSeconds:Date.parse('2026-12-16T01:00:00+07:00')/1000};
 for(const [id,panel] of [[1,'team_ladder'],[2,'team_cup'],[3,'happy'],[401,'firepower'],[403,'fireball'],[4,'pvp_drop']]){
  const row=C.activities.find(r=>r.nId===id);
  const status=activityAvailability(row,context);
  assert.equal(status.route,null);
  assert.equal(status.detailsRoute,panel);
  assert.match(status.message,/Ngoài giờ thi đấu.*Lịch tiếp theo/);
  assert.equal(activityAvailability(row,{...context,phase:'scene'}).detailsRoute,undefined);
 }
});

test('a live campaign refresh preserves an open guide, scroll position and keyboard focus',()=>{
 const previousDocument=globalThis.document,previousCSS=globalThis.CSS;
 const previous={dataset:{testid:'rules'},open:true},closed={dataset:{testid:'history'},open:false};
 const active={tagName:'SUMMARY',dataset:{},parentElement:previous};
 globalThis.document={activeElement:active};globalThis.CSS={escape:value=>value};
 try{
  let focused=0,refreshes=0;
  const currentSummary={focus(options){assert.equal(options.preventScroll,true);focused++;}};
  const current={dataset:{testid:'rules'},open:false,querySelector:()=>currentSummary},currentHistory={dataset:{testid:'history'},open:true};
  const body={scrollTop:86,nodes:[previous,closed],contains:node=>node===active,
   querySelectorAll(){return this.nodes;},
   replaceChildren(){this.nodes=[];this.scrollTop=0;},
   querySelector(){return current;}};
  const view=Object.assign(Object.create(M836Campaigns.prototype),{body,data:{open:true},controls:[{}],
   renderContent(){body.nodes=[current,currentHistory];},refresh(){refreshes++;}});
  view.render();
  assert.equal(current.open,true);assert.equal(currentHistory.open,false);
  assert.equal(focused,1);assert.equal(body.scrollTop,86);assert.equal(refreshes,1);assert.deepEqual(view.controls,[]);
 }finally{
  if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument;
  if(previousCSS===undefined)delete globalThis.CSS;else globalThis.CSS=previousCSS;
 }
});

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
