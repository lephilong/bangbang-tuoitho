import test from 'node:test';
import assert from 'node:assert/strict';
import {Reader,Writer} from '../www/html5/protocol.js';
import {decodeRoomsPacket,encodeRoomsRequest,validRoomDirectory,createRoomsState,applyRoomsReply} from '../www/html5/m81337_rooms_protocol.js';
import {M81337Connection} from '../www/html5/m81337_connection.js';
import {M882PveFinder,validTeamPveStatus} from '../www/html5/m882_pve_finder.js';
import {M81314Pve} from '../www/html5/m81314_pve.js';

const row=()=>({room_id:400001,code:'400001',kind:'team_pve',name:'Đội 1',map_id:201,room_type:3,mode:1,human_count:1,capacity:2,locked:false,revision:1,joinable:true});
const directory=()=>({kind:'team_pve',offset:0,limit:8,total:1,rows:[row()]});
const reply=(d=directory())=>({v:1,request_id:'read-1',action:'directory',ok:true,room:null,directory:d,online:[],invites:[],queue:{active:false,status:'idle',wait_remaining_ms:0},server_time_ms:1});
function decode(value){return decodeRoomsPacket({msgId:60007,payload:new Writer().string(JSON.stringify(value)).finish()});}

test('directory codec retains original room type and requires all bounded public fields',()=>{
  assert.equal(decode(reply()).rooms.directory.rows[0].room_type,3);
  assert.equal(validRoomDirectory(directory()),true);
  for(const mutate of [d=>d.rows[0].code='400002',d=>d.rows[0].kind='free',d=>d.rows[0].human_count=3,
    d=>d.rows[0].capacity=0,d=>d.rows[0].password='secret',d=>d.rows[0].joinable='yes',d=>d.rows.push({...d.rows[0]}),
    d=>d.limit=0,d=>d.limit=51,d=>d.offset=-1,d=>d.rows[0].human_count=2]){
    const d=directory();mutate(d);assert.equal(validRoomDirectory(d),false);assert.throws(()=>decode(reply(d)));
  }
  const absent=reply();delete absent.directory;assert.throws(()=>decode(absent));
});

test('directory reads preserve existing UI state on unrelated replies and reset on new connection',()=>{
  const state=applyRoomsReply(createRoomsState(),reply(),100);
  assert.equal(state.directory.receivedAt,100);
  const next=reply();next.action='status';delete next.directory;
  assert.deepEqual(applyRoomsReply(state,next,200).directory,state.directory);
  assert.equal(createRoomsState().directory,null);
  const bad=reply();bad.directory.rows[0].name='<img onerror=alert(1)>';
  assert.equal(decode(bad).rooms.directory.rows[0].name,'<img onerror=alert(1)>'); // renderer must bind textContent
});

test('directory and explicit join kind serialize without inventing a native type-4 packet',()=>{
  const frame=encodeRoomsRequest('directory','read',{kind:'team_pve',offset:8,limit:8});
  // Sixcube header is 8 bytes: size, message id and reserved word.
  const view=new DataView(frame.buffer,frame.byteOffset,frame.byteLength);assert.equal(view.getUint16(2,true),60006);
  const request=JSON.parse(new Reader(frame.slice(8),60006).string());assert.deepEqual(request,{v:1,request_id:'read',action:'directory',kind:'team_pve',offset:8,limit:8});
  assert.throws(()=>encodeRoomsRequest('directory','read',{kind:'team_pve',offset:0,limit:51}));
  assert.throws(()=>encodeRoomsRequest('join','read',{code:'400001',kind:'ranked'}));
});

test('background directory requests deduplicate without setting play busy',async()=>{
  let calls=0,resolve;const client=Object.create(M81337Connection.prototype);
  Object.assign(client,{generation:2,state:{phase:'ready',accountId:1,play:{phase:'lobby',busy:''}},gate:{},ensureRoomSupport:async()=>{},
    roomRequest:async()=>{calls++;return new Promise(r=>{resolve=r;});}});
  const first=client.roomDirectory(),second=client.roomDirectory();await new Promise(r=>setImmediate(r));
  assert.equal(calls,1);assert.equal(client.state.play.busy,'');resolve(reply());await Promise.all([first,second]);assert.equal(client.directoryRequests.size,0);
  client.state.play.phase='scene';await assert.rejects(()=>client.roomDirectory(),/chỉ mở tại sảnh/);
});

function finder(fetch){const f=Object.create(M882PveFinder.prototype),calls=[];Object.assign(f,{personal:{remaining:3},loading:false,pending:false,status:{textContent:''},live:()=>true,mutable:()=>!f.pending,update:()=>{},
  perform:async(label,action)=>action(),owner:{client:{roomDirectory:fetch,joinRoomCode:async(...args)=>calls.push(['join',...args]),createRoom:async config=>calls.push(['create',config])}}});return {f,calls};}

test('quick join scans later pages, never sends passwords, and only creates after a complete fresh read',async()=>{
  const pages=[];const {f,calls}=finder(async(kind,offset)=>{pages.push(offset);return {directory:{kind,total:51,rows:offset===0?[]:[row()]}};});
  await f.quickJoin();assert.deepEqual(pages,[0,50]);assert.deepEqual(calls,[['join','400001',undefined,'','team_pve']]);
  const empty=finder(async()=>({directory:{kind:'team_pve',total:0,rows:[]}}));await empty.f.quickJoin();assert.deepEqual(empty.calls,[['create',{kind:'team_pve'}]]);
  const locked=finder(async()=>({directory:{kind:'team_pve',total:1,rows:[{...row(),locked:true}]}}));await locked.f.quickJoin();assert.equal(locked.calls.some(c=>c[0]==='join'),false);
});

test('failed or late directory reads never trigger a create/join',async()=>{
  const failed=finder(async()=>{throw Error('unavailable');});await failed.f.quickJoin();assert.deepEqual(failed.calls,[]);
  const late=finder(async()=>{late.f.live=()=>false;return {directory:directory()};});await late.f.quickJoin();assert.deepEqual(late.calls,[]);
});


test('personal preview rejects another account, invalid remaining count and bogus award',()=>{
  const v={success:true,accountId:1,mapId:201,playerCount:2,sharedLives:6,dailyLimit:3,day:'2026-12-31',resetAt:1798736400,used:1,clears:1,pendingDelivery:0,remaining:2,nextAward:{clearIndex:2,silver:2000,experience:385,material:{itemId:3000001,quantity:45}}};
  assert.equal(validTeamPveStatus(v,1),true);assert.equal(validTeamPveStatus(v,2),false);
  for(const patch of [{remaining:3},{used:-1},{nextAward:null},{clears:2},{nextAward:{...v.nextAward,material:{itemId:123,quantity:45}}}])assert.equal(validTeamPveStatus({...v,...patch},1),false);
  assert.equal(validTeamPveStatus({...v,used:3,remaining:0,nextAward:null},1),true);
});

test('opening the team finder cancels the detached chapter-marker animation loop',()=>{
  const oldDocument=globalThis.document,oldCancel=globalThis.cancelAnimationFrame;
  const cancelled=[];globalThis.document={hidden:false};globalThis.cancelAnimationFrame=id=>cancelled.push(id);
  const owner={live:()=>true,mutable:true,dialogOpen:false,teamInfoOpen:true,windowFocused:true,
    snapshot:{play:{phase:'lobby'}},content:{isConnected:true,parentElement:null,style:{}},
    motionRequest:17,markerStamp:10,startGameMarker:{},motionPreference:{matches:false},hideTip:()=>{},
    canShowVisuals:M81314Pve.prototype.canShowVisuals};
  try{M81314Pve.prototype.syncVisualState.call(owner);assert.deepEqual(cancelled,[17]);assert.equal(owner.motionRequest,0);assert.equal(owner.markerStamp,null);}
  finally{if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
    if(oldCancel===undefined)delete globalThis.cancelAnimationFrame;else globalThis.cancelAnimationFrame=oldCancel;}
});
