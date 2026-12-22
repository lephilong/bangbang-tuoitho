import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {roomLaunchReadiness,launchWaitingRoom} from '../www/html5/m826_room_state.js';
import {M81314Pve} from '../www/html5/m81314_pve.js';
import {ROOM_NATIVE_CATALOG} from '../www/html5/m826_room_catalog.js';
import {ROOM_ART} from '../www/html5/m826_room_art.js';
function fixture(kind='free'){
 const room={room_id:123456,phase:'waiting',owner_id:1,human_count:2,kind,seats:[{kind:'human',account_id:1,camp:1,connected:true,ready:false},{kind:'human',account_id:2,camp:kind==='free'?2:1,connected:true,ready:true}]};
 const calls=[],ui={state:{accountId:1,play:{phase:'room',room:{roomId:123456}},multiplayer:{room},flow:{roster:[]}},client:{generation:1}};
 ui.client.setReady=async value=>{calls.push(['ready',value]);room.seats[0].ready=value;};ui.client.startMatch=async()=>calls.push(['start']);ui.client.queueRandomRoom=async()=>calls.push(['queue']);return{ui,room,calls};
}
for(const kind of ['free','random','team_pve'])test(`${kind}: host click acknowledges ready before the existing start action`,async()=>{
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
test('team PvE retry retains the optional password after a rejected create',async()=>{
 class Node{
  constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.events={};}
  append(...nodes){this.children.push(...nodes);}
  setAttribute(){}
  addEventListener(type,run){this.events[type]=run;}
  setCustomValidity(message){this.invalid=message;}
  reportValidity(){}
  find(tag){return this.tag===tag?this:this.children.map(n=>n.find(tag)).find(Boolean);}
  findAll(tag){return [...(this.tag===tag?[this]:[]),...this.children.flatMap(n=>n.findAll(tag))];}
 }
 const original=globalThis.document;globalThis.document={createElement:tag=>new Node(tag)};
 try{
  const calls=[],ui=Object.assign(Object.create(M81314Pve.prototype),{
   assets:{},teamInfoOpen:true,teamRoomPassword:'',epoch:1,connectionGeneration:2,snapshot:{phase:'ready',play:{phase:'lobby'}},
   client:{generation:2,createRoom:async request=>{calls.push(request);throw new Error('Máy chủ bận');}},
   run:work=>work(),render(){},update(){}
  });
   const dialog=ui.renderTeamInfo(),form=dialog.findAll('form')[1],field=form.find('input'),submit=()=>form.events.submit({preventDefault(){}});
  field.value='contains space';field.events.input();submit();assert.equal(calls.length,0);assert.ok(field.invalid);
  for(const value of ['', 'PvE123']){
   field.value=value;field.events.input();
   await assert.rejects(submit(),/Máy chủ bận/);
   assert.deepEqual(calls.at(-1),{kind:'team_pve',password:value});
   assert.equal(ui.teamInfoOpen,true);
    assert.equal(ui.renderTeamInfo().findAll('form')[1].find('input').value,value);
  }
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
});
test('team PvE menu joins a shared six-digit room code with its optional password',async()=>{
 class Node{
  constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.events={};this.value='';}
  append(...nodes){this.children.push(...nodes);}
  setAttribute(){}
  addEventListener(type,run){this.events[type]=run;}
  setCustomValidity(message){this.invalid=message;}
  reportValidity(){}
  findAll(tag){return [...(this.tag===tag?[this]:[]),...this.children.flatMap(n=>n.findAll(tag))];}
 }
 const original=globalThis.document;globalThis.document={createElement:tag=>new Node(tag)};
 try{
  const calls=[],ui=Object.assign(Object.create(M81314Pve.prototype),{
   assets:{},teamInfoOpen:true,teamRoomPassword:'',teamJoinCode:'',teamJoinPassword:'',epoch:1,connectionGeneration:2,
   snapshot:{phase:'ready',play:{phase:'lobby'}},client:{generation:2,joinRoomCode:async(...args)=>{calls.push(args);throw new Error('Sai mật khẩu');}},
   run:work=>work(),render(){},update(){}
  });
  const dialog=ui.renderTeamInfo(),forms=dialog.findAll('form'),form=forms[0],fields=form.findAll('input');
  assert.equal(forms.length,2);
  const [code,password]=fields;code.value='12x456';forms[0].events.submit({preventDefault(){}});assert.equal(calls.length,0);assert.match(code.invalid,/6 chữ số/);
  code.value='123456';code.events.input();assert.equal(code.invalid,'');password.value='wrong';password.events.input();
  await assert.rejects(forms[0].events.submit({preventDefault(){}}),/Sai mật khẩu/);
  assert.deepEqual(calls,[['123456',undefined,'wrong']]);
  assert.equal(ui.teamJoinPassword,'wrong');
  const next=ui.renderTeamInfo().findAll('form')[0].findAll('input');assert.equal(next[0].value,'123456');assert.equal(next[1].value,'wrong');
 }finally{if(original===undefined)delete globalThis.document;else globalThis.document=original;}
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
