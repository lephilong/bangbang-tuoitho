import {element,assetImage,setText} from './m8_ui_helpers.js';
import {NativePveTips,NativePveGuildSkills} from './m883_pve_native.js';
import {PVE_ROOM_ART} from './m81327_pve_room_art.js';
import {pveRoomGuildOptions} from './m81327_pve_room.js';
import {validTeamPveStatus} from './m882_pve_finder.js';
import {createTallRoomCard} from './m826_room_ui.js';

const at=(n,x,y,w,h)=>{Object.assign(n.style,{position:'absolute',left:x+'px',top:y+'px',...(w==null?{}:{width:w+'px'}),...(h==null?{}:{height:h+'px'})});return n;};

/** RoomFrame.pve presentation for the local type-3 rooms-v1 co-op protocol.
 * Its two human seats/map201/entry rules are not cast to native type 4. */
export class M883CoopRoom {
  constructor(ui,room){
    this.ui=ui;this.account=ui.state.accountId;this.generation=ui.client.generation;this.roomId=room.room_id;this.disposed=false;
    this.root=at(element('div',null,'m883-coop-source'),0,0,808,559);this.root.style.pointerEvents='none';
    this.root.dataset.testid='pve-coop-native';ui.content.append(this.root);
    const art=(key,x,y,w,h)=>{const asset=PVE_ROOM_ART[key]||ui.assets.get(key),node=at(assetImage(asset,''),x,y,w??asset?.width,h??asset?.height);node.dataset.coopArt=key;return node;};
    this.closed=createTallRoomCard(ui,null,2,false,null,{closed:true});this.root.append(this.closed.root);
    this.tipsHost=at(element('section'),509,93,284,160);this.tipsHost.style.pointerEvents='auto';this.root.append(this.tipsHost);
    this.tips=new NativePveTips(this.tipsHost,()=>{if(this.live()){ui.eventsTab='vip';ui.navigate('events');}},{testId:'pve-coop-vip'});
    this.guildHost=at(element('section'),513,274,269,101);this.guildHost.style.pointerEvents='auto';this.root.append(this.guildHost);
    this.guild=new NativePveGuildSkills(this.guildHost,()=>{if(this.live())ui.navigate('guild');},{testPrefix:'pve-coop-guild-'});
    this.thew=at(element('span',null,'m84-flow-centered'),205,55,40,22);this.thew.style.fontSize='11px';
    this.thew.title='Thể lực nhân vật · PvE tổ đội dùng lượt ngày, không mua thể lực tại phòng này';
    this.entries=at(element('span','Đang tải lượt…','m84-flow-centered'),330,55,184,22);
    this.entries.dataset.testid='pve-coop-entries';this.entries.style.fontSize='11px';this.entries.style.pointerEvents='auto';
    this.entries.setAttribute('role','status');this.entries.setAttribute('aria-live','polite');
    this.root.append(art('flow.label_liveness_t',157,55),art('flow.label40x20',201,53),this.thew,this.entries,
      art('flow.word_difficulty_t',550,406.5),art('flow.roomstatus_filter_bk',589,398),
      art('flow.option_seleted_bk',595,404),art('flow.word_normal_selected_t',613,408),art('flow.word_difficult_disabled_t',690,408),
      art('flow.label_normal_t',510,447));
    this.root.dataset.rules='local-rooms-v1-map201-two-human';
    this.refresh();this.timer=setInterval(()=>this.refresh(),60000);
  }
  matches(room){return !this.disposed&&this.ui.state.accountId===this.account&&this.ui.client.generation===this.generation&&room?.room_id===this.roomId;}
  live(){return this.matches(this.ui.state.multiplayer?.room)&&this.ui.nativeCoopRoom===this;}
  async refresh(){
    if(this.disposed||this.loading)return;this.loading=true;this.abort=new AbortController();
    try{
      const response=await fetch('/api/team-pve/status',{credentials:'same-origin',cache:'no-store',signal:this.abort.signal});
      if(!response.ok)throw new Error('Chưa tải được lượt PvE tổ đội');
      const status=await response.json();if(!validTeamPveStatus(status,this.account))throw new Error('Lượt PvE chưa đồng bộ tài khoản');
      if(!this.live())return;
      setText(this.entries,`Lượt còn: ${status.remaining}/${status.dailyLimit}`);
      this.entries.title=`Đặt lại 00:00 Việt Nam · Đã thắng ${status.clears} lượt hôm nay · 2 người, 6 mạng chung, 15 phút. Luật/phần thưởng cấu hình riêng của máy chủ hiện tại.`;
    }catch(error){if(this.live()&&error.name!=='AbortError'){setText(this.entries,'Chưa đồng bộ lượt');this.entries.title='Không dùng số lượt giả. Máy chủ vẫn kiểm tra lượt khi bắt đầu. '+error.message;}}
    finally{this.loading=false;}
  }
  update(snapshot){
    const meta=snapshot.meta?.character;setText(this.thew,meta?.accountId===this.account&&Number.isSafeInteger(meta.thew)?meta.thew:'—');
    const busy=!!snapshot.play.busy||snapshot.phase!=='ready';this.tips.setDisabled(busy);
    this.guild.update(snapshot,this.ui.assets.account,pveRoomGuildOptions,{disabled:busy});
  }
  dispose(){if(this.disposed)return;this.disposed=true;clearInterval(this.timer);this.abort?.abort();this.tips.dispose();this.guild.dispose();this.closed.dispose();this.root.remove();}
}
