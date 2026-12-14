import test from 'node:test';
import assert from 'node:assert/strict';
import {encodeRoomsRequest,decodeRoomsPacket,createRoomsState,applyRoomsReply} from '../www/html5/m81337_rooms_protocol.js';
import {Reader,Writer} from '../www/html5/protocol.js';

const read=frame=>JSON.parse(new Reader(frame.slice(8)).string());
test('create, password change and password join use authenticated room commands',()=>{
  assert.deepEqual(read(encodeRoomsRequest('create','a',{kind:'random',password:'test123'})),{v:1,request_id:'a',action:'create',kind:'random',password:'test123'});
  assert.equal(read(encodeRoomsRequest('join','b',{code:'123456',password:'test123'})).password,'test123');
  assert.equal(read(encodeRoomsRequest('password','c',{revision:4,password:''})).password,'');
  for(const action of ['random_queue','random_cancel'])assert.equal(read(encodeRoomsRequest(action,'d')).action,action);
  assert.equal(read(encodeRoomsRequest('accept','e',{invite_id:'inv-a',password:'test123'})).password,'test123');
});
test('invalid kind and password shape never reach the socket',()=>{
  for(const password of [12,'with space','x'.repeat(17),'a\n'])assert.throws(()=>encodeRoomsRequest('join','a',{code:'123456',password}));
  assert.throws(()=>encodeRoomsRequest('create','a',{kind:'ranked'}));
  assert.throws(()=>encodeRoomsRequest('password','a',{password:'a'}));
});
test('random room metadata remains authoritative and contains only a lock flag',()=>{
  const room={room_id:123456,code:'123456',owner_id:1,revision:1,phase:'waiting',ranked:false,map_id:19,mode:3,name:'Test',room_type:3,kind:'random',matching:true,locked:true,capacity:5,bot_ai_camps:{'1':'legacy','2':'legacy'},human_count:1,bot_count:0,
    seats:Array.from({length:10},(_,slot)=>slot?{slot,camp:slot<5?1:2,kind:'empty'}:{slot:0,camp:1,kind:'human',account_id:1,name:'P1',level:1,avatar_id:0,tank_id:10000001,tank_level:1,external_id:0,ready:true,connected:true})};
  const reply={v:1,ok:true,request_id:'a',action:'random_queue',server_time_ms:1000,room,online:[],invites:[],queue:{active:false,status:'idle',wait_remaining_ms:0}};
  const packet=decodeRoomsPacket({msgId:60007,payload:new Writer().string(JSON.stringify(reply)).finish()});
  const state=applyRoomsReply(createRoomsState(),packet.rooms,1000);
  assert.equal(state.room.matching,true);assert.equal(state.room.kind,'random');assert.equal(state.room.locked,true);
  assert.equal(state.queue.active,false);
  assert.throws(()=>decodeRoomsPacket({msgId:60007,payload:new Writer().string(JSON.stringify({...reply,room:{...room,kind:'fake'}})).finish()}));
});
