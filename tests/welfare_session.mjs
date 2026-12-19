import test from 'node:test';
import assert from 'node:assert/strict';
import {WELFARE_ROUTES,welfareSessionCurrent} from '../www/html5/m830_welfare.js';
import {M831Events} from '../www/html5/m831_events.js';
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

test('all event routes have a deadline, including parameterized arena status and purchases',async t=>{
 const view=Object.assign(Object.create(M831Events.prototype),{abort:new AbortController(),accountId:1,apiBase:'/api/test/'});
 const deadline=new AbortController(),expire=new DOMException('Máy chủ phản hồi chậm.','TimeoutError'),signals=[];
 t.mock.method(AbortSignal,'timeout',()=>deadline.signal);
 t.mock.method(globalThis,'fetch',async(_url,options)=>{signals.push(options.signal);return {ok:true,json:async()=>({profileId:1})};});
 await view.request('status?mode=happy');
 await view.request('action',{method:'POST',body:'{}'});
 deadline.abort(expire);
 for(const signal of signals){assert.equal(signal.aborted,true);assert.equal(signal.reason,expire);}
});

test('a delayed event purchase keeps the same operation through timeout, expired login and retry',async t=>{
 const view=Object.assign(Object.create(M831Events.prototype),{
  abort:new AbortController(),accountId:1,apiBase:'/api/test/',busy:false,requestVersion:0,current:()=>true,
  savePending(value){this.pending=value;},closeModal(){},notice(text){this.statusMessage=text;},refresh(){},
  stopSpin(){},render(){},showReceipt(){},onStatusChange(){}
 });
 const payload={action:'buy_tickets',operationId:'old-operation',count:2};
 const deadline=new AbortController(),expire=new DOMException('Timed out','TimeoutError'),sent=[];
 t.mock.method(AbortSignal,'timeout',()=>deadline.signal);
 t.mock.method(globalThis,'fetch',async(_url,options)=>{
  const parsed=JSON.parse(options.body);sent.push(parsed);
  if(sent.length===1){
   assert.notEqual(options.signal,view.abort.signal);
   deadline.abort(expire);
   options.signal.throwIfAborted();
  }
  if(sent.length===2)return {ok:false,status:401,json:async()=>({success:false,message:'Chưa đăng nhập.'})};
  return {ok:true,json:async()=>({success:true,status:{profileId:1},receipt:{operationId:parsed.operationId,rewards:[]}})};
 });
 await view.perform(payload);
 assert.equal(view.busy,false);assert.deepEqual(view.pending,payload);assert.match(view.statusMessage,/phản hồi chậm/i);
 await view.perform(view.pending);
 assert.deepEqual(view.pending,payload);
 await view.perform(view.pending);
 assert.deepEqual(sent,[payload,payload,payload]);assert.equal(view.pending,null);
});
