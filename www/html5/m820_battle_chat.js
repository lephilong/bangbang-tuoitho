import {chatRoomId} from './m818_pvp_presentation.js';

// Same authenticated chat API as the lobby. Room/team membership is checked
// by the server; a scene change cancels reads and discards late responses.
export class BattleChat {
  constructor({request=(...args)=>fetch(...args),schedule=(...args)=>globalThis.setTimeout(...args),cancel=(...args)=>globalThis.clearTimeout(...args)}={}){
    Object.assign(this,{request,schedule,cancel});this.channel='team';this.key=null;
    this.epoch=0;this.messages=[];this.since=0;this.pending=false;
  }
  sync(state,combat,generation){
    const roomId=chatRoomId(state),sceneId=combat?.sceneId??state?.play?.scene?.sceneId;
    const active=state?.phase==='ready'&&state?.play?.phase==='scene'&&roomId&&sceneId&&!combat?.result;
    const key=active?`${generation}:${state.accountId}:${sceneId}:${roomId}:${this.channel}`:null;
    if(key===this.key)return;
    this.stop();if(!key)return;
    this.key=key;this.roomId=roomId;this.poll(this.epoch);
  }
  stop(){
    this.epoch++;this.cancel(this.timer);this.abort?.abort();this.abort=null;
    this.key=null;this.roomId=null;this.messages=[];this.since=0;this.pending=false;
  }
  setChannel(channel){
    if(!['team','room'].includes(channel))throw new Error('Kênh chat không hợp lệ.');
    if(channel===this.channel)return;
    this.stop();this.channel=channel;
  }
  append(rows,advance=true){
    for(const row of rows){
      if(!Number.isSafeInteger(row?.id)||row.id<=0||row.channel!==this.channel||typeof row.text!=='string')continue;
      if(!this.messages.some(message=>message.id===row.id))this.messages.push({...row,name:row.sender||''});
      if(advance)this.since=Math.max(this.since,row.id);
    }
    this.messages.sort((a,b)=>a.id-b.id);this.messages=this.messages.slice(-50);
  }
  async poll(epoch){
    if(!this.key||epoch!==this.epoch)return;
    this.abort=new AbortController();
    try{
      const response=await this.request(`/api/chat?channel=${this.channel}&roomId=${this.roomId}&since=${this.since}`,{credentials:'same-origin',cache:'no-store',signal:this.abort.signal});
      if(response.ok){const data=await response.json();if(epoch===this.epoch&&data.success)this.append(data.messages||[]);}
    }catch{}finally{
      if(this.key&&epoch===this.epoch)this.timer=this.schedule(()=>this.poll(epoch),2000);
    }
  }
  async send(content,{channel=this.channel}={}){
    const text=String(content||'').trim();
    if(!this.key)throw new Error('Chat tạm ngắt. Hãy đợi kết nối máy chủ.');
    if(!['team','room'].includes(channel))throw new Error('Kênh chat không hợp lệ.');
    if(this.pending)throw new Error('Đang gửi tin nhắn trước.');
    if(!text)return false;
    if(text.length>200)throw new Error('Tin nhắn tối đa 200 ký tự.');
    const epoch=this.epoch,roomId=this.roomId;this.pending=true;
    try{
      const response=await this.request('/api/chat',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel,roomId,text})});
      const data=await response.json();
      if(epoch!==this.epoch)return false;
      if(!response.ok||!data.success||!Number.isSafeInteger(data.message?.id)||data.message.id<=0||data.message.channel!==channel||typeof data.message.text!=='string')throw new Error(typeof data.message==='string'?data.message:'Chưa gửi được tin nhắn. Hãy thử lại.');
      this.append([data.message],false);return true;
    }catch(error){if(epoch!==this.epoch)return false;throw error;}
    finally{if(epoch===this.epoch)this.pending=false;}
  }
}

// At the 600px minimum native height the minimap starts at389. Fit the
// left roster above it, preserving the authored72px spacing on taller frames.
export function battleRosterLayout(height,count){
  const top=136,step=72,room=Math.max(72,height-211-top-8);
  return {top,step,scale:Math.min(1,room/(Math.max(1,count)*step))};
}
