import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {nativeLoadingClockFrame,loadingWaitSummary,sendLoadingChat} from '../www/html5/m827_loading.js';
import {SELECTION_LOADING_ART} from '../www/html5/m827_art.js';
import {selectionTanks} from '../www/html5/m81_flow_layout.js';
import {selectionRosterTank} from '../www/html5/m818_pvp_presentation.js';
import {BattleChat} from '../www/html5/m820_battle_chat.js';
import {M8UIAssets} from '../www/html5/m8_assets.js';
test('roster heads resolve the tank level rather than the character level',()=>{
 const person={tankId:1,level:36,tankLevel:5},assets={garage:{levels:{'1:5':{externalId:705}}}},tank=selectionRosterTank(person);
 assert.equal(M8UIAssets.prototype.tankExternal.call(assets,tank),705);assert.equal(person.level,36);
});
test('selection search folds accents and includes all native subclasses without exposing rentals',()=>{
 const c={tanks:{1:{name:'Xạ Thủ Bóng Đêm',classification:5},2:{name:'Xe Bí Ngô',classification:4},3:{name:'Tank chưa mở',deferred:true,classification:1}}},rows=[{tankId:1,level:3,containerType:0},{tankId:2,level:1,containerType:0},{tankId:1,level:5,containerType:1},{tankId:3,level:1,containerType:0},{tankId:99,containerType:0}];
 assert.deepEqual(selectionTanks(rows,c,4,'xa thu bong dem').map(t=>t.tankId),[1]);assert.deepEqual(selectionTanks(rows,c,2).map(t=>t.tankId),[2]);assert.deepEqual(selectionTanks(rows,c,1).map(t=>t.tankId),[1]);
});
test('the native clock reflects elapsed seconds and never substitutes for player load percentage',()=>{
 assert.equal(nativeLoadingClockFrame(0),0);assert.equal(nativeLoadingClockFrame(1999),0);assert.equal(nativeLoadingClockFrame(2000),1);assert.equal(nativeLoadingClockFrame(61000),60);assert.equal(nativeLoadingClockFrame(90000),60);
 const flow={roster:[{accountId:1},{accountId:2},{accountId:3}],nativeLoads:{1:{loaded:100},2:{loaded:99},3:{loaded:'100'}},localLoad:{stage:'ready'}};assert.deepEqual(loadingWaitSummary(flow),{ready:1,total:3,label:'1/3 người đã tải xong'});
});
function fixture(){const ui={state:{accountId:1,flow:{scene:{sceneId:7}},play:{scene:{sceneId:7},room:{roomId:123456}}},client:{generation:1}},view={ui,input:{value:'Tin của phe ta',setCustomValidity(value){this.validation=value;},reportValidity(){}},sendButton:{disabled:false},chatToast:{hidden:true,textContent:''},chatChannel:'team',root:{isConnected:true}};return view;}
test('loading chat preserves the draft on errors and prevents a duplicate send',async t=>{
 const view=fixture();let finish,count=0;t.mock.method(globalThis,'fetch',()=>{count++;return new Promise(resolve=>finish=resolve);});
 const pending=sendLoadingChat(view);await sendLoadingChat(view);assert.equal(count,1);assert.equal(view.input.value,'Tin của phe ta');finish({ok:false,json:async()=>({success:false,message:'Chưa kết nối'})});await pending;assert.equal(view.input.value,'Tin của phe ta');assert.equal(view.sendButton.disabled,false);assert.equal(view.input.validation,'Chưa kết nối');
});
test('loading chat sends the explicit team scope and clears only the acknowledged draft',async t=>{
 const view=fixture();let payload;t.mock.method(globalThis,'fetch',async(url,options)=>{payload=JSON.parse(options.body);return {ok:true,json:async()=>({success:true,message:{sender:'QA',text:payload.text}})};});await sendLoadingChat(view);assert.equal(payload.channel,'team');assert.equal(payload.roomId,123456);assert.equal(view.input.value,'');assert.equal(view.chatToast.hidden,false);
});
test('late loading acknowledgements cannot clear or paint another scene/account',async t=>{
 for(const change of [v=>v.disposed=true,v=>v.ui.client.generation++,v=>v.ui.state.accountId=2,v=>{v.ui.state.flow.scene.sceneId=8;v.ui.state.play.scene.sceneId=8;},v=>v.ui.state.play.room.roomId=654321]){
  const view=fixture();let finish;t.mock.method(globalThis,'fetch',()=>new Promise(resolve=>finish=resolve));const pending=sendLoadingChat(view);change(view);finish({ok:true,json:async()=>({success:true,message:{sender:'QA',text:'Tin cũ'}})});await pending;assert.equal(view.input.value,'Tin của phe ta');assert.equal(view.chatToast.hidden,true);
 }
});
test('native selection artwork and sandboxed clock retain their recorded hashes',()=>{
 for(const asset of Object.values(SELECTION_LOADING_ART)){const bytes=fs.readFileSync(new URL('../www'+asset.url,import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),asset.sha256);}
 const clock=fs.readFileSync(new URL('../www'+SELECTION_LOADING_ART.clock.url,import.meta.url),'utf8');assert.match(clock,/color-scheme:dark/);assert.doesNotMatch(clock,/cloudflareinsights|src=["']https?:\/\//);assert.match(clock,/a.source===parent&&Number.isInteger/);
});

test('battle chat default browser timers keep a valid Window receiver during scene transitions',async t=>{
 let scheduled=0,cancelled=0;
 const nativeReceiver=receiver=>{if(receiver!=null&&receiver!==globalThis)throw new TypeError('Illegal invocation');};
 t.mock.method(globalThis,'setTimeout',function(){nativeReceiver(this);scheduled++;return 1;});
 t.mock.method(globalThis,'clearTimeout',function(){nativeReceiver(this);cancelled++;});
 const chat=new BattleChat({request:async()=>({ok:true,json:async()=>({success:true,messages:[]})})});
 chat.sync({phase:'ready',accountId:1,play:{phase:'scene',room:{roomId:10},scene:{sceneId:7}}},{},1);
 for(let i=0;i<4;i++)await Promise.resolve();assert.equal(scheduled,1);
 chat.stop();assert.equal(cancelled,2);assert.equal(chat.key,null);
});
