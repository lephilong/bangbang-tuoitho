import test from 'node:test';
import assert from 'node:assert/strict';
import {SELECTION_LAYOUT as S,LOADING_FRAME as L,selectionRosterSlots,playerLoadingDisplay,resourceLoadingPercent,chatRoomId,loadingPortraitRect} from '../www/html5/m818_pvp_presentation.js';
import {LOADING_CAMP_POSITIONS} from '../www/html5/m81_flow_layout.js';
import {flashOutsideLayout} from '../www/html5/m83_flash_layout.js';

test('selection controls leave a complete chat area below the action strip',()=>{
  const [x,y,w,h]=S.chat;assert.ok(x>=0&&y+h<=600&&x+w<=800);
  assert.ok(S.grid[1]+S.grid[3]<=S.mapCover[1]);
  assert.ok(S.map[1]+S.map[3]<=y);
  assert.ok(S.leave[1]+S.leave[3]<=y+1);
  assert.ok(S.confirm[1]+58<=S.leave[1]);
});
for(const [width,height] of [[1280,800],[1366,768],[1000,600],[844,390],[508,848],[390,844]]){
  test(`all ten loading cards and native border outsets fit ${width}x${height}`,()=>{
    const frame=flashOutsideLayout(width,height,L);
    for(const [x,y] of Object.values(LOADING_CAMP_POSITIONS).flat()){
      // 261x224 bronze border, centered on a 235x190 card.
      const left=frame.x+(frame.panel.x+L.x+x-13)*frame.scale;
      const top=frame.y+(frame.panel.y+L.y+y-17)*frame.scale;
      assert.ok(left>=0&&top>=0);
      assert.ok(left+261*frame.scale<=width+.001);
      assert.ok(top+224*frame.scale<=height+.001);
    }
  });
}
test('selection shows five slots on each side, own camp is always on the left',()=>{
  const roster=[{accountId:1,camp:2},{accountId:2,camp:1}];
  const [left,right]=selectionRosterSlots(roster,1);
  assert.equal(left.length,5);assert.equal(right.length,5);
  assert.equal(left[0].person.accountId,1);assert.equal(left[0].opponent,false);
  assert.equal(right[0].person.accountId,2);assert.equal(right[0].opponent,true);
  assert.equal(right[1].person,null);
});
test('unknown peer loads stay unknown even when local resources are fully ready',()=>{
  const flow={localLoad:{stage:'ready',completed:99,total:99},nativeLoads:{1:{loaded:0},2:{loaded:52.4},3:{loaded:100}}};
  assert.deepEqual(playerLoadingDisplay(flow,9),{value:null,label:'…',width:0});
  assert.equal(playerLoadingDisplay(flow,1).label,'0%');
  assert.equal(playerLoadingDisplay(flow,2).label,'52%');
  assert.equal(playerLoadingDisplay(flow,3).width,130);
  for(const loaded of [-1,101,NaN,'100'])assert.equal(playerLoadingDisplay({nativeLoads:{1:{loaded}}},1).value,null);
});
test('local resource percentage follows measured counts rather than a synthetic minimum',()=>{
  assert.equal(resourceLoadingPercent(null),null);
  assert.equal(resourceLoadingPercent({stage:'catalog'}),null);
  assert.equal(resourceLoadingPercent({stage:'assets',completed:0,total:200}),0);
  assert.equal(resourceLoadingPercent({stage:'assets',completed:50,total:200}),25);
  assert.equal(resourceLoadingPercent({stage:'waiting-server'}),100);
});
test('chat follows the shared match after random parties are merged',()=>{
  assert.equal(chatRoomId({multiplayer:{room:{room_id:654321}},play:{room:{roomId:123456}}}),654321);
  assert.equal(chatRoomId({play:{room:{roomId:123456}}}),123456);
});
test('large native tank movies fit above the name and loading bar without changing frame scale',()=>{
  for(const bounds of [null,{left:-60,top:-20,width:350,height:300},{left:40,top:-120,width:250,height:500}]){
    const fit=loadingPortraitRect(bounds),left=Math.min(0,bounds?.left??0),top=Math.min(0,bounds?.top??0);
    const right=Math.max(200,(bounds?.left??0)+(bounds?.width??200)),bottom=Math.max(200,(bounds?.top??0)+(bounds?.height??200));
    assert.ok(fit.scale>0&&fit.scale<=1);
    assert.ok(fit.x+left*fit.scale>=-.001&&fit.y+top*fit.scale>=-.001);
    assert.ok(fit.x+right*fit.scale<=200.001&&fit.y+bottom*fit.scale<=136.001);
  }
});
