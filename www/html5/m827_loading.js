import {chatRoomId} from './m818_pvp_presentation.js';
export const nativeLoadingClockFrame=elapsed=>Math.max(0,Math.min(61,Math.floor(Math.max(0,Number(elapsed)||0)/1000))-1);
export function loadingWaitSummary(flow){
 const roster=flow?.roster||[],ready=roster.filter(p=>{const n=flow?.nativeLoads?.[p.accountId]?.loaded;return typeof n==='number'&&n===100;});
 return {ready:ready.length,total:roster.length,label:roster.length?`${ready.length}/${roster.length} người đã tải xong`:'Chờ danh sách người chơi'};
}
const loadingSceneId=state=>state.play?.scene?.sceneId??state.flow?.scene?.sceneId??null;
export async function sendLoadingChat(view){
 const {ui,input,sendButton,chatToast}=view,text=input.value.trim();if(!text||view.sending||view.disposed)return;
 const generation=ui.client.generation,account=ui.state.accountId,roomId=chatRoomId(ui.state),scene=loadingSceneId(ui.state),channel=view.chatChannel;
 const current=()=>!view.disposed&&view.root.isConnected&&generation===ui.client.generation&&account===ui.state.accountId&&roomId===chatRoomId(ui.state)&&scene===loadingSceneId(ui.state);
 view.sending=true;sendButton.disabled=true;
 try{
  const r=await fetch('/api/chat',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel,roomId,text})}),data=await r.json();
  if(!current())return;
  if(!r.ok||!data.success||typeof data.message?.sender!=='string'||typeof data.message?.text!=='string')throw new Error(data.message||'Chưa gửi được tin nhắn.');
  if(input.value.trim()===text)input.value='';chatToast.hidden=false;chatToast.textContent=`${data.message.sender}: ${data.message.text}`;
 }catch(error){if(current()){input.setCustomValidity(error.message||'Chưa gửi được tin nhắn.');input.reportValidity();}}
 finally{view.sending=false;if(!view.disposed)sendButton.disabled=false;}
}
