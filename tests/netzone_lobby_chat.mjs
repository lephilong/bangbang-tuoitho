import test from 'node:test';
import assert from 'node:assert/strict';
import {M824Lobby} from '../www/html5/m824_lobby.js';
const deferred=()=>{let resolve;const promise=new Promise(done=>resolve=done);return{promise,resolve};};
const response=data=>({ok:true,json:async()=>data});
const message=id=>({id,sender:'QA',text:'Tin '+id,channel:'world'});
function fixture(){
  const received=[];
  const lobby=Object.assign(Object.create(M824Lobby.prototype),{
    host:{hidden:false,inert:false},ui:{state:{phase:'ready',accountId:1,play:{phase:'lobby'}}},
    channel:'world',since:0,chatGeneration:0,native:{layout(){}},input:{value:'Xin chào'},movies:[],
    messages:new Map(),seen:new Set(),log:{replaceChildren(){received.length=0;}},
    appendChat:m=>received.push(m.id),syncMovies(){},
  });return{lobby,received};
}
test('the lobby keeps one poll in flight per channel generation',async t=>{
  const pending=deferred();let calls=0;const{lobby,received}=fixture();
  t.mock.method(globalThis,'fetch',()=>{calls++;return pending.promise;});
  const a=lobby.pollChat(),b=lobby.pollChat();assert.equal(calls,1);
  pending.resolve(response({messages:[message(1)],lastId:1}));await Promise.all([a,b]);assert.deepEqual(received,[1]);
});
test('hiding and reopening the lobby cannot accept an earlier session poll',async t=>{
  const pending=deferred();let calls=0;const{lobby,received}=fixture();
  t.mock.method(globalThis,'fetch',()=>++calls===1?pending.promise:Promise.resolve(response({messages:[],lastId:0})));
  const old=lobby.pollChat();lobby.setVisible(false);lobby.ui.state.accountId=2;lobby.setVisible(true);
  pending.resolve(response({messages:[message(1)],lastId:1}));await old;assert.deepEqual(received,[]);
});
test('a POST acknowledgement does not skip earlier unread GET messages',async t=>{
  const{lobby,received}=fixture();t.mock.method(globalThis,'fetch',async()=>response({success:true,message:message(10)}));
  await lobby.sendChat();assert.deepEqual(received,[10]);assert.equal(lobby.since,0);assert.equal(lobby.input.value,'');
});
test('private messages require an explicit recipient selected in the UI',async t=>{
  const{lobby}=fixture();lobby.channel='private';let opened=0;
  lobby.showPeers=()=>opened++;t.mock.method(globalThis,'fetch',()=>assert.fail('No recipient was selected'));
  await lobby.sendChat();assert.equal(opened,1);
});
test('private POST sends its selected recipient and learns the authenticated sender id',async t=>{
  const{lobby,received}=fixture();lobby.channel='private';lobby.peer={id:2,name:'P2'};let body;
  t.mock.method(globalThis,'fetch',async(url,options)=>{body=JSON.parse(options.body);return response({success:true,message:{...message(20),channel:'private',senderId:1,recipientId:2,recipient:'P2'}});});
  await lobby.sendChat();assert.equal(body.recipientId,2);assert.equal(body.channel,'private');assert.equal(lobby.privateSelfId,1);assert.deepEqual(received,[20]);assert.equal(lobby.since,0);
});
test('a private inbox poll records only the current authenticated inbox cursor',async t=>{
  const{lobby,received}=fixture();lobby.channel='private';lobby.privateBadge={hidden:false};
  t.mock.method(globalThis,'fetch',async()=>response({selfId:1,messages:[{...message(22),channel:'private'}],lastId:22}));
  await lobby.pollChat();assert.equal(lobby.privateSelfId,1);assert.equal(lobby.privateReadId,22);assert.equal(lobby.privateBadge.hidden,true);assert.deepEqual(received,[22]);
});
test('chat messages are bounded, ordered, deduplicated and checked for the active channel',()=>{
  const{lobby}=fixture();delete lobby.appendChat;lobby.renderChat=()=>{};
  lobby.appendChat(message(3));lobby.appendChat(message(1));lobby.appendChat(message(3));
  lobby.appendChat({...message(2),channel:'guild'});lobby.appendChat({...message(2),sender:null});
  assert.deepEqual(lobby.chatMessages().map(m=>m.id),[1,3]);
  for(let id=4;id<200;id++)lobby.appendChat(message(id));
  assert.equal(lobby.messages.size,80);assert.equal(lobby.chatMessages()[0].id,120);
});
