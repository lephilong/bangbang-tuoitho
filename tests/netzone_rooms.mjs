import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {roomLaunchReadiness,launchWaitingRoom} from '../www/html5/m826_room_state.js';
import {ROOM_NATIVE_CATALOG} from '../www/html5/m826_room_catalog.js';
import {ROOM_ART} from '../www/html5/m826_room_art.js';
function fixture(kind='free'){
 const room={room_id:123456,phase:'waiting',owner_id:1,kind,seats:[{kind:'human',account_id:1,camp:1,connected:true,ready:false},{kind:'human',account_id:2,camp:kind==='random'?1:2,connected:true,ready:true}]};
 const calls=[],ui={state:{accountId:1,play:{phase:'room',room:{roomId:123456}},multiplayer:{room},flow:{roster:[]}},client:{generation:1}};
 ui.client.setReady=async value=>{calls.push(['ready',value]);room.seats[0].ready=value;};ui.client.startMatch=async()=>calls.push(['start']);ui.client.queueRandomRoom=async()=>calls.push(['queue']);return{ui,room,calls};
}
for(const kind of ['free','random'])test(`${kind}: host click acknowledges ready before the existing start action`,async()=>{
 const{ui,room,calls}=fixture(kind);assert.equal(roomLaunchReadiness(room).canStart,true);await launchWaitingRoom(ui);assert.deepEqual(calls,[['ready',true],[kind==='random'?'queue':'start']]);
});
test('start remains blocked for unready, disconnected, matching and one-sided free rooms',async()=>{
 for(const edit of [r=>r.seats[1].ready=false,r=>r.seats[1].connected=false,r=>r.matching=true,r=>r.seats[1].camp=1]){const{ui,room,calls}=fixture();edit(room);assert.equal(roomLaunchReadiness(room).canStart,false);await launchWaitingRoom(ui);assert.deepEqual(calls,[]);}
 const{ui,calls}=fixture();ui.state.accountId=2;await launchWaitingRoom(ui);assert.deepEqual(calls,[]);
});
test('team PvE status names the exact next step for each teammate state',()=>{
 const{room}=fixture('team_pve');room.seats.pop();
 let state=roomLaunchReadiness(room);assert.equal(state.canStart,false);assert.match(state.reason,/Mời thêm 1 người.*\(1\/2\)/);
 room.seats.push({kind:'human',account_id:2,camp:1,connected:true,ready:false});
 state=roomLaunchReadiness(room);assert.equal(state.canStart,false);assert.match(state.reason,/Chờ đồng đội sẵn sàng/);
 room.seats[1].ready=true;state=roomLaunchReadiness(room);assert.equal(state.canStart,true);assert.match(state.reason,/2\/2 đã sẵn sàng.*chọn tank/);
 room.seats[1].connected=false;state=roomLaunchReadiness(room);assert.equal(state.canStart,false);assert.match(state.reason,/mất kết nối.*kết nối lại/);
 room.seats[1].connected=true;room.seats[1].result_pending=true;state=roomLaunchReadiness(room);assert.equal(state.canStart,false);assert.match(state.reason,/đóng kết quả/);
});
test('room launch status stays wrapped and is associated with the host action',()=>{
 const css=fs.readFileSync(new URL('../www/html5/m84_flow.css',import.meta.url),'utf8');
 const flow=fs.readFileSync(new URL('../www/html5/m84_flow.js',import.meta.url),'utf8');
 assert.match(css,/\.m826-launch-hint\{[^}]*white-space:normal/);assert.doesNotMatch(css,/\.m826-launch-hint\{[^}]*text-overflow:ellipsis/);
 assert.match(flow,/ui\.startButton\.setAttribute\('aria-describedby',ui\.roomLaunchHint\.id\)/);
 assert.match(flow,/aria-label',startAction/);
});
test('team PvE creation carries an optional room password and the solo room opens the working VIP welfare panel',()=>{
 const pve=fs.readFileSync(new URL('../www/html5/m81314_pve.js',import.meta.url),'utf8');
 const room=fs.readFileSync(new URL('../www/html5/m8_ui.js',import.meta.url),'utf8');
 const solo=fs.readFileSync(new URL('../www/html5/m81327_pve_room.js',import.meta.url),'utf8');
 assert.match(pve,/password\.dataset\.testid='pve-team-password'/);
 assert.match(pve,/createRoom\(\{kind:'team_pve',password:value\}\)/);
 assert.match(room,/this\.eventsTab='vip_welfare'/);
 assert.match(room,/initialTab:'vip'/);
 assert.match(solo,/testId:\s*'pve-room-vip'/);
 assert.doesNotMatch(solo,/pve-room-vip-unavailable/);
});
test('late ready acknowledgement cannot start after account, room, phase or peer changes',async()=>{
 for(const edit of [ui=>ui.client.generation++,ui=>ui.state.accountId=3,ui=>ui.state.play.phase='selecting',ui=>ui.state.multiplayer.room={...ui.state.multiplayer.room,room_id:456789},ui=>ui.state.multiplayer.room.seats[1].ready=false]){
  const{ui,room,calls}=fixture();ui.client.setReady=async()=>{calls.push(['ready',true]);room.seats[0].ready=true;edit(ui);};await launchWaitingRoom(ui);assert.deepEqual(calls,[['ready',true]]);
 }
});
test('a failed ready request never launches a room',async()=>{
 const{ui,calls}=fixture();ui.client.setReady=async()=>{throw new Error('rejected');};await assert.rejects(launchWaitingRoom(ui),/rejected/);assert.deepEqual(calls,[]);
});
test('room presentation uses source hashes and the authored 158x318 tall card',()=>{
 const c=ROOM_NATIVE_CATALOG;assert.equal(c.components[c.aliases.RoomPlayerFrame].tree.properties.height,318);
 for(const asset of [...Object.values(c.bitmaps),...Object.values(c.logicalImagePaths),...Object.values(ROOM_ART)]){
  const bytes=fs.readFileSync(new URL('../www'+asset.url,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);
 }
});
