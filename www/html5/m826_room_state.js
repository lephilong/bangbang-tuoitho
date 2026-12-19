import {sharedWaitingRoom,roomCanStart} from './m81337_rooms_ui.js';
export function roomLaunchReadiness(room){
 if(!room)return {canStart:true,ready:0,total:0,reason:'Bắt đầu chọn tank'};
 const humans=room.seats.filter(s=>s.kind==='human'),peers=humans.filter(s=>s.account_id!==room.owner_id);
 const pending=humans.some(s=>s.result_pending),connected=humans.length>0&&humans.every(s=>s.connected),ready=peers.every(s=>s.ready);
 const teams=room.kind==='team_pve'?humans.length===2:room.kind==='random'||[1,2].every(c=>room.seats.some(s=>s.camp===c&&s.kind!=='empty'));
 if(room.kind==='team_pve'){
  const reason=pending?'Chờ đồng đội đóng kết quả trận':room.matching?'Đang ghép đồng đội':!connected?'Đồng đội mất kết nối · Chờ kết nối lại':!teams?`Mời thêm 1 người chơi PvE (${humans.length}/2)`:!ready?'Đã đủ đội hình · Chờ đồng đội sẵn sàng':'Đội PvE 2/2 đã sẵn sàng · Vào game để chọn tank';
  return {canStart:!room.matching&&!pending&&connected&&ready&&teams,ready:humans.filter(s=>!s.result_pending&&(s.account_id===room.owner_id||s.ready)).length,total:humans.length,reason};
 }
 return {canStart:!room.matching&&!pending&&connected&&ready&&teams,ready:humans.filter(s=>!s.result_pending&&(s.account_id===room.owner_id||s.ready)).length,total:humans.length,
  reason:pending?'Chờ thành viên đóng kết quả trận':room.matching?'Đang ghép đối thủ':!connected?'Đang chờ thành viên kết nối lại':!ready?'Chờ các thành viên sẵn sàng':!teams?(room.kind==='team_pve'?'Mời thêm một người để chơi PvE tổ đội':'Mỗi phe cần có người hoặc bot'):room.kind==='random'?'Ghép đội đối thủ cùng số người':'Bắt đầu chọn tank'};
}
export async function launchWaitingRoom(ui){
 const generation=ui.client.generation,account=ui.state.accountId,before=sharedWaitingRoom(ui.state),id=before?.room_id;
 if(before&&(before.owner_id!==account||!roomLaunchReadiness(before).canStart))return;
 const self=before?.seats.find(s=>s.account_id===account)||ui.state.flow.roster.find(s=>s.accountId===account);
 if(!self?.ready)await ui.client.setReady(true);
 if(generation!==ui.client.generation||account!==ui.state.accountId||ui.state.play.phase!=='room')return;
 const latest=ui.client.state||ui.state,current=sharedWaitingRoom(latest);
 if(before&&(!current||current.room_id!==id||current.owner_id!==account||!roomLaunchReadiness(current).canStart||current.kind!=='random'&&!roomCanStart(current)))return;
 return current?.kind==='random'?ui.client.queueRandomRoom():ui.client.startMatch();
}
