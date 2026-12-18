import test from 'node:test';
import assert from 'node:assert/strict';
import {BattleChat,battleRosterLayout} from '../www/html5/m820_battle_chat.js';
const state=(room=20)=>({phase:'ready',accountId:1,play:{phase:'scene',room:{roomId:room},scene:{sceneId:10}}});
const response=data=>({ok:true,json:async()=>({success:true,...data})});
const deferred=()=>{let resolve;const promise=new Promise(done=>resolve=done);return {promise,resolve};};
const make=request=>{const timers=[];const chat=new BattleChat({request,schedule:fn=>{timers.push(fn);return timers.length;},cancel:()=>{}});return {chat,timers};};
const tick=async()=>{await Promise.resolve();await Promise.resolve();await Promise.resolve();};

test('battle chat uses the matched room id and authenticated API',async()=>{
  const calls=[];const {chat}=make(async(url,options)=>{calls.push({url,options});return response({messages:[]});});
  const s=state();s.multiplayer={room:{room_id:99}};chat.sync(s,{},3);await tick();
  assert.match(calls[0].url,/channel=team&roomId=99/);assert.equal(calls[0].options.credentials,'same-origin');
  chat.stop();
});
test('send waits for server reply, keeps failures visible to caller and deduplicates echo',async()=>{
  let fail=false;const sent=[];const {chat}=make(async(url,options)=>{
    if(!options.method)return response({messages:[]});sent.push(JSON.parse(options.body));
    return fail?{ok:false,json:async()=>({success:false,message:'Không ở trong phòng'})}:response({message:{id:4,channel:'team',sender:'QA',text:'hello'}});
  });
  chat.sync(state(),{},1);assert.equal(await chat.send(' hello '),true);
  assert.deepEqual(sent[0],{text:'hello',channel:'team',roomId:20});
  assert.equal(chat.since,0,'POST acknowledgement must not skip unread messages below its id');
  chat.append([{id:4,channel:'team',text:'hello'}]);assert.equal(chat.messages.length,1);
  fail=true;await assert.rejects(chat.send('retry'),/Không ở trong phòng/);assert.equal(chat.pending,false);chat.stop();
});
test('only one POST can be in flight and failed sends are not automatically retried',async()=>{
  const gate=deferred();let sends=0;const {chat}=make(async(url,options)=>options.method?(sends++,gate.promise):response({messages:[]}));
  chat.sync(state(),{},1);const sending=chat.send('hello');await assert.rejects(chat.send('again'),/Đang gửi/);
  gate.resolve(response({message:{id:1,channel:'team',text:'hello'}}));await sending;assert.equal(sends,1);chat.stop();
});
test('late GET and POST responses from previous scene never enter new room',async()=>{
  const read=deferred(),write=deferred();let reads=0;
  const {chat}=make((url,options)=>options.method?write.promise:++reads===1?read.promise:Promise.resolve(response({messages:[]})));
  chat.sync(state(20),{},1);const sending=chat.send('old');chat.sync(state(21),{},1);
  read.resolve(response({messages:[{id:2,channel:'team',text:'old read'}]}));write.resolve(response({message:{id:3,channel:'team',text:'old write'}}));
  assert.equal(await sending,false);await tick();assert.deepEqual(chat.messages,[]);assert.equal(chat.pending,false);chat.stop();
});
test('switching channel cancels old poll and resets its cursor',async()=>{
  const calls=[];const {chat}=make(async(url)=>{calls.push(url);return response({messages:[{id:8,channel:'team',text:'private'}]});});
  chat.sync(state(),{},1);await tick();assert.equal(chat.since,8);
  chat.setChannel('room');chat.sync(state(),{},1);await tick();assert.match(calls.at(-1),/channel=room&roomId=20&since=0/);assert.deepEqual(chat.messages,[]);
  assert.throws(()=>chat.setChannel('arbitrary'));chat.stop();
});
test('leaving, reconnecting and results stop chat; result does not issue a read',async()=>{
  let calls=0;const {chat,timers}=make(async()=>{calls++;return response({messages:[]});});
  chat.sync(state(),{},1);await tick();assert.equal(timers.length,1);chat.sync(state(),{result:{}},1);
  timers[0]();await tick();assert.equal(calls,1);assert.equal(chat.key,null);
  await assert.rejects(chat.send('old'),/tạm ngắt/);
  chat.sync({...state(),phase:'offline'},{},1);assert.equal(calls,1);
  chat.sync(state(),{},2);await tick();assert.equal(calls,2);chat.stop();
});
test('unsafe or wrong-channel payload is ignored and accepted rows are bounded',()=>{
  const {chat}=make(()=>{});chat.append([{id:0,channel:'team',text:'bad'},{id:1,channel:'room',text:'other'}]);assert.equal(chat.messages.length,0);
  chat.append(Array.from({length:80},(_,i)=>({id:i+1,channel:'team',text:'<img onerror=bad>'})));assert.equal(chat.messages.length,50);assert.equal(chat.since,80);
});
for(const height of [600,768,800,1080])test(`all five native roster cards remain above minimap at height ${height}`,()=>{
  const frame=battleRosterLayout(height,5);assert.ok(frame.top>=122+12,"portrait artwork must clear the chat buttons");assert.ok(frame.top+5*frame.step*frame.scale<=height-211-8+.001);assert.ok(frame.scale>0&&frame.scale<=1);
  if(height>=768)assert.equal(frame.scale,1);
});
