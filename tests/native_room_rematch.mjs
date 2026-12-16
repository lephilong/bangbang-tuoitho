import test from 'node:test';
import assert from 'node:assert/strict';
import {M81337Connection} from '../www/html5/m81337_connection.js';
import {M86Postmatch} from '../www/html5/m86_postmatch.js';
import {roomLaunchReadiness} from '../www/html5/m826_room_state.js';
import {roomCanStart} from '../www/html5/m81337_rooms_ui.js';
import {encodeRoomsRequest} from '../www/html5/m81337_rooms_protocol.js';

test('room return is bound to the completed scene and rejects invalid scene IDs',async()=>{
 const calls=[],view={generation:3,state:{phase:'ready',play:{phase:'scene'},multiplayer:{room:{room_id:123456}}},combat:{sceneId:77,result:{sceneUuid:'1'.repeat(32)}},
  action:async(name,phases,work)=>{calls.push([name,phases]);return work('gate');},roomRequest:async(gate,generation,action,payload)=>{calls.push([generation,action,payload]);return{room:{room_id:123456}};}};
 await M81337Connection.prototype.closeResult.call(view);
 assert.deepEqual(calls,[['result',['scene']],[3,'result_close',{scene_id:77,scene_uuid:'1'.repeat(32)}]]);
 for(const scene_id of [0,-1,true,2**32])assert.throws(()=>encodeRoomsRequest('result_close','close-result',{scene_id,scene_uuid:'1'.repeat(32)}));
 assert.ok(encodeRoomsRequest('result_close','close-result',{scene_id:77,scene_uuid:'1'.repeat(32)}).length>8);
});
for(const keepRoom of [true,false])test(`postmatch ${keepRoom?'back preserves room':'exit leaves after room acknowledgement'}`,async()=>{
 const calls=[],state={phase:'ready',play:{phase:'scene'}},client={generation:1,state,
  closeResult:async()=>{calls.push('close');state.play.phase='room';},leaveRoom:async()=>{calls.push('leave');state.play.phase='lobby';},refreshHall:async()=>calls.push('hall')};
 const view={client,releaseInput(){},flow:{model:{soloPve:false},returnToLobby:fn=>fn()}};
 await M86Postmatch.prototype.returnToLobby.call(view,keepRoom);
 assert.deepEqual(calls,keepRoom?['close']:['close','leave','hall']);
});
test('a pending result blocks start even if stale ready flags say everyone is ready',()=>{
 const room={owner_id:1,kind:'free',seats:[{kind:'human',account_id:1,camp:1,connected:true,ready:true},{kind:'human',account_id:2,camp:2,connected:true,ready:true,result_pending:true}]};
 assert.equal(roomLaunchReadiness(room).canStart,false);assert.equal(roomCanStart(room),false);
 assert.match(roomLaunchReadiness(room).reason,/kết quả/);room.seats[1].result_pending=false;assert.equal(roomCanStart(room),true);
});
