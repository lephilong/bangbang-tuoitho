import test from 'node:test';
import assert from 'node:assert/strict';
import {M883CoopRoom} from '../www/html5/m883_coop_room.js';
import {pveRoomTankName} from '../www/html5/m81327_pve_room.js';

test('solo room captions follow the selected tank skin without borrowing another tank skin',()=>{
  const assets={garage:{skins:[{tankId:10,externalId:3,itemId:30}],items:{30:{name:'Ma Vương'}}},tankName:()=> 'Tank gốc'};
  assert.equal(pveRoomTankName(assets,{tankId:10,externalId:3}),'Ma Vương');
  assert.equal(pveRoomTankName(assets,{tankId:11,externalId:3}),'Tank gốc');
});

const status=()=>({success:true,accountId:7,mapId:201,playerCount:2,sharedLives:6,dailyLimit:3,
  day:'2026-12-31',resetAt:1,used:0,clears:0,pendingDelivery:0,remaining:3,
  nextAward:{clearIndex:1,silver:10,experience:10,material:{itemId:3000001,quantity:1}}});
function fixture(){
  const view=Object.create(M883CoopRoom.prototype);
  view.account=7;view.generation=2;view.roomId=300001;view.entries={textContent:'Đang tải lượt…'};
  view.ui={state:{accountId:7,multiplayer:{room:{room_id:300001}}},client:{generation:2},nativeCoopRoom:view};
  return view;
}
test('personal daily entries reject another account and never fabricate a balance',async()=>{
  const old=globalThis.fetch;
  try{
    const v=fixture();globalThis.fetch=async()=>({ok:true,json:async()=>({...status(),accountId:8})});
    await v.refresh();assert.equal(v.entries.textContent,'Chưa đồng bộ lượt');
    globalThis.fetch=async()=>({ok:true,json:async()=>status()});await v.refresh();
    assert.equal(v.entries.textContent,'Lượt còn: 3/3');assert.match(v.entries.title,/cấu hình riêng/);
  }finally{globalThis.fetch=old;}
});
test('late daily status cannot repaint a different room, generation, account or disposed view',async()=>{
  const old=globalThis.fetch;
  try{for(const mutate of [v=>v.ui.state.accountId++,v=>v.ui.client.generation++,
    v=>v.ui.state.multiplayer.room.room_id++,v=>v.disposed=true,v=>v.ui.nativeCoopRoom=null]){
      const v=fixture();let done;globalThis.fetch=()=>new Promise(resolve=>{done=resolve;});
      const pending=v.refresh();mutate(v);done({ok:true,json:async()=>status()});await pending;
      assert.equal(v.entries.textContent,'Đang tải lượt…');
    }
  }finally{globalThis.fetch=old;}
});
