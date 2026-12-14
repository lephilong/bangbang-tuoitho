import test from 'node:test';
import assert from 'node:assert/strict';
import {PVP_RESULT_LAYOUT as L,resultTeamRows,postmatchLayout,resultPortraitFit} from '../www/html5/m819_pvp_result_layout.js';
import {postmatchModel,PostmatchFlow,nativeSettlementOrder} from '../www/html5/m86_postmatch.js';
import {fitNativeViewport} from '../www/html5/m814_viewport.js';

test('complete native roster leaves the lower left area for chat',()=>{
  const own=Array.from({length:5},(_,i)=>({accountId:i+1})),enemy=Array.from({length:5},(_,i)=>({accountId:i+6}));
  const rows=resultTeamRows(own,enemy);assert.equal(rows.length,10);
  assert.equal(rows[5].y,180);assert.equal(rows.at(-1).y+rows.at(-1).height,360);
  assert.ok(L.roster[1]+360<L.chat[1]);assert.ok(L.chat[1]+160+30<L.height);
  assert.ok(L.chat[0]+230<L.exit[0]);
  assert.ok(L.reward[1]+L.reward[3]<=L.featured[1]);
  assert.equal(new Set(resultTeamRows(own,[...enemy,...enemy]).map(row=>row.y)).size,15);
});
for(const [w,h] of [[1280,800],[1366,768],[1000,600],[844,390],[508,848],[390,844],[320,568]]){
  test(`result fits the native scaled battle stage once at ${w}x${h}`,()=>{
    const parent=fitNativeViewport(w,h),frame=postmatchLayout(parent.width,parent.height);
    const left=parent.x+(parent.width-frame.width*frame.scale)*parent.scale/2;
    const top=parent.y+(parent.height-frame.height*frame.scale)*parent.scale/2;
    assert.ok(left>=0&&top>=0);
    assert.ok(left+frame.width*frame.scale*parent.scale<=w+.001);
    assert.ok(top+frame.height*frame.scale*parent.scale<=h+.001);
    if(w<1000)assert.ok(frame.scale>.94,'inner dialog must not shrink for CSS-scaled screen pixels a second time');
  });
}
test('featured native movie fits above its bottom edge without covering text outside its clip',()=>{
  for(const bounds of [null,{left:-100,top:-100,width:500,height:450}]){
    const fit=resultPortraitFit(bounds),left=Math.min(0,bounds?.left??0),top=Math.min(0,bounds?.top??0);
    const right=Math.max(200,(bounds?.left??0)+(bounds?.width??200)),bottom=Math.max(200,(bounds?.top??0)+(bounds?.height??200));
    assert.ok(fit.x+left*fit.scale>=0&&fit.y+top*fit.scale>=0);
    assert.ok(fit.x+right*fit.scale<=200.001&&fit.y+bottom*fit.scale<=164.001);
  }
});
test('compact presentation preserves server stats, rewards and actual earned ranking',()=>{
  const actors=[{accountId:1,camp:1,tankId:10000001,stats:[2,4,99,3,0,0,0,0,0,0,150,200],coins:[{type:0,value:200}],items:[{templateId:42,count:3}],oldElo:1000,newElo:1000},{accountId:2,camp:2,stats:[1,2,70,4]}];
  const result={sceneId:9,sceneUuid:'qa',mapId:19,roomType:2,winCamp:1,actors,escaped:[],kdaId:1};
  const model=postmatchModel({result,selfAccountId:1},{accountId:1,meta:{character:{name:'Self'}}});
  assert.deepEqual([model.self.kills,model.self.deaths,model.self.assists],[4,2,3]);
  assert.deepEqual([model.rewards.coins,model.rewards.exp],[200,150]);assert.equal(model.rewards.items[0].count,3);
  assert.equal(model.featured.accountId,1);assert.equal(model.outcome,'win');
  assert.equal(model.self.eloDelta,0);
});
test('return waits for server acknowledgement, rejects duplicate clicks and allows retry',async()=>{
  let resolve,calls=0;const flow=new PostmatchFlow();flow.phase='results';
  const pending=flow.returnToLobby(()=>{calls++;return new Promise(done=>resolve=done);});
  assert.equal(flow.phase,'returning');assert.equal(await flow.returnToLobby(()=>calls++),false);assert.equal(calls,1);
  resolve();assert.equal(await pending,true);
  flow.phase='results';await flow.returnToLobby(()=>Promise.reject(new Error('server unavailable')));
  assert.equal(flow.phase,'results');assert.equal(flow.error,'server unavailable');
});
