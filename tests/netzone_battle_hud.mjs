import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {liveScoreTeams,hudBoundAction,hudHeaderWidth} from '../www/html5/m829_battle_hud.js';
import {HUD_NATIVE_CATALOG} from '../www/html5/m829_hud_catalog.js';
import {nativeInputOptions} from '../www/html5/m81_input_options.js';
import {BattleChat} from '../www/html5/m820_battle_chat.js';

test('in-battle teams project accepted S1561 indices without changing total-kill units or inventing missing stats',()=>{
 const state={selfObjectId:1,actors:{1:{objectId:1,accountId:11,camp:2,name:'Self'},2:{objectId:2,accountId:12,camp:1,name:'Enemy'},3:{objectId:3,accountId:13,camp:2,name:'Ally'},4:{objectId:4,accountId:11,camp:2},5:{objectId:5,accountId:99,camp:0}},stats:{11:{stats:[2,4,1001,7],battleLevel:5},12:{stats:[1,5,6,3]}}};
 const teams=liveScoreTeams(state);assert.deepEqual(teams.map(t=>t.map(p=>p.accountId)),[[11,13],[12]]);assert.equal(teams[0][0].total,1001);assert.equal(teams[0][0].kills,4);assert.equal(teams[0][0].deaths,2);assert.equal(teams[0][0].assists,7);assert.equal(teams[0][0].battleLevel,5);assert.equal(teams[0][1].kills,null);assert.equal(state.stats[11].stats[2],1001);
});
test('HUD score and team-signal shortcuts respect native remapping and reject collisions',()=>{
 assert.equal(hudBoundAction({code:'KeyG'}),71);assert.equal(hudBoundAction({code:'KeyZ'}),90);
 const options=nativeInputOptions({options:{keyBoardSet:['71-84']}});assert.equal(hudBoundAction({code:'KeyG'},options.mapping),null);assert.equal(hudBoundAction({code:'KeyT'},options.mapping),71);
 const collision=nativeInputOptions({options:{keyBoardSet:['71-82']}});assert.equal(hudBoundAction({code:'KeyR'},collision.mapping),null);
});
test('header reserves the real score frame and system controls for every native viewport',()=>{
 for(const width of [1000,1280,1440,1920])for(const score of [293,300,346]){const value=hudHeaderWidth(width,score);assert.ok(value>=0&&value<=405);assert.ok(width-108-value>=width/2+score/2+8);}
});
test('team signals keep the selected room channel and cannot leak into room chat',async t=>{
 const sent=[],chat=new BattleChat({schedule:()=>1,cancel:()=>{},request:async(url,options)=>{
  if(!options.method)return {ok:true,json:async()=>({success:true,messages:[]})};const body=JSON.parse(options.body);sent.push(body);return {ok:true,json:async()=>({success:true,message:{id:4,channel:body.channel,text:body.text}})};
 }});
 chat.channel='room';chat.sync({phase:'ready',accountId:1,play:{phase:'scene',room:{roomId:22},scene:{sceneId:7}}},{},1);
 assert.equal(await chat.send('Tấn công',{channel:'team'}),true);assert.equal(sent[0].channel,'team');assert.equal(chat.channel,'room');assert.deepEqual(chat.messages,[]);
 await assert.rejects(chat.send('bad',{channel:'world'}),/Kênh chat/);chat.stop();
});
test('malformed or wrong-scope chat acknowledgement cannot clear a user draft',async()=>{
 const chat=new BattleChat({schedule:()=>1,cancel:()=>{},request:async()=>({ok:true,json:async()=>({success:true,message:{id:1,channel:'room',text:'wrong'}})})});
 chat.key='current';chat.roomId=22;await assert.rejects(chat.send('team draft'),/Chưa gửi/);assert.equal(chat.pending,false);chat.stop();
});
test('HUD native assets use recorded hashes and already shipped local copies',()=>{
 for(const asset of [...Object.values(HUD_NATIVE_CATALOG.bitmaps),...Object.values(HUD_NATIVE_CATALOG.logicalImagePaths)]){const bytes=fs.readFileSync(new URL('../www'+asset.url,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);}
 assert.equal(HUD_NATIVE_CATALOG.components[HUD_NATIVE_CATALOG.aliases.GamePlayerScoreFrame].defaults.height,420);
});
