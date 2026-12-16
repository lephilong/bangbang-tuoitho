import test from 'node:test';
import assert from 'node:assert/strict';
import {WELFARE_ROUTES,welfareSessionCurrent} from '../www/html5/m830_welfare.js';
import {M8EventsUI} from '../www/html5/m8_events_ui.js';
const fixture=()=>Object.assign(Object.create(M8EventsUI.prototype),{generation:3,accountId:1,root:{isConnected:true},client:{generation:3,state:{accountId:1,phase:'ready'}},abort:new AbortController(),busy:false,spinning:false,notice:'',render(){}});
test('native event entrances reach their completed handlers and currency shortcuts keep supplies',()=>{
 for(const key of ['btnAddCash','btnAddGift','btnAddGold'])assert.equal(WELFARE_ROUTES[key],'supplies');
 assert.equal(WELFARE_ROUTES.btnActCenter,'activities');assert.equal(WELFARE_ROUTES.btnActPrize,'giftcode');
 assert.equal(WELFARE_ROUTES.btnConvertItem,'conversions');assert.equal(WELFARE_ROUTES.btnDailyReward,'signin');assert.equal(WELFARE_ROUTES.btnVnLuck,'wheel');assert.equal(WELFARE_ROUTES.btnBonfire,'bonfire');assert.equal(WELFARE_ROUTES.btnMysteriousStore,'mystery');
});
test('event requests belong to one connected account and generation',()=>{
 for(const change of [v=>v.disposed=true,v=>v.root.isConnected=false,v=>v.client.generation++,v=>v.client.state.accountId=2,v=>v.client.state.phase='reconnecting']){const view=fixture();assert.ok(welfareSessionCurrent(view));change(view);assert.equal(welfareSessionCurrent(view),false);}
});
test('late claim acknowledgements cannot refresh or notify another account',async t=>{
 const view=fixture();let finish,calls=0,notices=0;view.onStatusChange=()=>notices++;
 t.mock.method(globalThis,'fetch',()=>{calls++;return new Promise(resolve=>finish=resolve);});
 const pending=view.perform('/api/checkin/claim',{});view.client.generation++;
 finish({ok:true,json:async()=>({success:true,message:'Đã nhận'})});await pending;
 assert.equal(calls,1);assert.equal(notices,0);assert.equal(view.notice,'');
});
test('event actions lock duplicate requests and refresh from the acknowledged server state',async t=>{
 const view=fixture();let finish,calls=0;view.onStatusChange=data=>assert.equal(data.currency.cash,123);
 t.mock.method(globalThis,'fetch',async()=>{calls++;return calls===1?new Promise(resolve=>finish=resolve):{ok:true,json:async()=>({success:true,currency:{cash:123}})};});
 const pending=view.perform('/api/checkin/claim',{});await view.perform('/api/checkin/claim',{});assert.equal(calls,1);assert.equal(view.data,undefined);
 finish({ok:true,json:async()=>({success:true,message:'Đã nhận'})});await pending;assert.equal(calls,2);assert.equal(view.busy,false);assert.equal(view.data.currency.cash,123);
});
