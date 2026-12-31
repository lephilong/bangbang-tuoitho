import {M824NativeUI} from './m824_native_ui.js';
import {M836NativeChat} from './m836_native_chat.js';
import {PVE_FINDER_CATALOG} from './m882_pve_finder_catalog.js';
import {ROOM_ACCESS_NATIVE_CATALOG} from './m817_room_access_catalog.js';
import {validRoomPassword} from './m81337_rooms_protocol.js';
import {element} from './m8_ui_helpers.js';
import {EVENT_NATIVE_CATALOG} from './m831_event_catalog.js';

const PAGE_SIZE=8;
const routes={btnTank:'garage',btnShop:'shop',btnPackage:'inventory',btnCrystal:'crystals',btnHelper:'companions',
  btnMilitaryRank:'military',btnFriend:'friends',btnRank:'leaderboard',btnCorps:'guild',btnQuest:'quests'};
const rect=(node,x,y,width,height)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:width+'px',height:height+'px'});return node;};
const uint=n=>Number.isSafeInteger(n)&&n>=0;
export function validTeamPveStatus(v,account){
  if(!v||v.success!==true||v.accountId!==account||v.mapId!==201||v.playerCount!==2||v.sharedLives!==6
    ||v.dailyLimit!==3||!/^\d{4}-\d{2}-\d{2}$/.test(v.day)||!uint(v.resetAt)||!uint(v.used)||!uint(v.clears)
    ||v.clears>v.used||!uint(v.pendingDelivery)||v.remaining!==Math.max(0,v.dailyLimit-v.used))return false;
  const a=v.nextAward;
  return v.remaining===0?a===null:!!a&&a.clearIndex===v.clears+1&&uint(a.silver)&&uint(a.experience)
    &&a.material?.itemId===3000001&&uint(a.material.quantity)&&a.material.quantity>0;
}

/** Original StationFrame; rows are explicitly supplied by local rooms-v1,
 * not cast to Dark/native type-4 rooms. No fake rooms or observer actions. */
export class M882PveFinder {
  constructor(owner){
    this.owner=owner;this.generation=owner.client.generation;this.account=owner.snapshot.accountId;
    this.page=0;this.directory=null;this.disposed=false;this.pending=false;this.loading=false;this.request=0;this.peopleRequest=0;
    this.style=element('link');this.style.rel='stylesheet';const href=new URL('./m882_pve_finder.css',import.meta.url);href.search=new URL(import.meta.url).search;this.style.href=href.href;owner.host.append(this.style);
    this.host=element('div',null,'m882-pve-finder-host');owner.content.replaceChildren(this.host);
    this.native=new M824NativeUI(this.host,PVE_FINDER_CATALOG,()=>{},{fixed:true,component:'StationFrame'});
    this.root=this.native.root;this.root.classList.add('m824-native','m882-pve-finder');this.root.dataset.testid='pve-finder';
    this.q=(id,scope=this.root)=>scope?.querySelector(`[data-native-id="${id}"]`);
    const bind=(id,action,label)=>{const node=this.q(id);if(node){node.onclick=action;node.dataset.testid='pve-finder-'+id;if(label)node.setAttribute('aria-label',label);}return node;};
    this.close=bind('btnClose',()=>owner.requestClose(),'Đóng tìm đội PvE');
    const closeArt=owner.assets.get('public.close');
    if(closeArt){this.close._native.description.styles={};this.native.setImage(this.close,closeArt);this.close._native.fixedArt=true;}
    this.create=bind('btnCreate',()=>this.perform('Tạo phòng PvE tổ đội',()=>owner.client.createRoom({kind:'team_pve'})),'Tạo phòng PvE tổ đội');
    this.find=bind('btnFindRoom',()=>this.openFind(),'Tìm phòng bằng mã');
    this.quick=bind('btnQuickJoin',()=>this.quickJoin(),'Vào nhanh PvE tổ đội');
    this.prev=bind('btnLastRoomPage',()=>this.move(-1),'Trang trước');this.next=bind('btnNextRoomPage',()=>this.move(1),'Trang sau');
    for(const id of ['btnHard','btnSweep']){const n=this.q(id);if(n){n.disabled=true;n.title='Chế độ PvE tổ đội hiện tại dùng màn Thường, hai người.';}}
    this.q('btnNormal').disabled=true;
    for(const n of this.root.querySelectorAll('[data-native-id="swfQuickJoin"],[data-component="NumTipFrame"],[data-component="SystemSetBar"],[data-component="CommunityMenuFrame"]'))n.hidden=true;
    // M8UI owns the shared original footer; do not mount a second menu on it.
    this.q('cvsButton').hidden=true;
    this.status=rect(element('p','Đang tải phòng…','m882-finder-status'),515,365,282,14);
    this.status.setAttribute('role','status');this.status.setAttribute('aria-live','polite');this.status.dataset.testid='pve-finder-status';this.root.append(this.status);
    this.list=this.q('lstRoom');this.list._native.flowLayout='rows';Object.assign(this.list.style,{display:'flex',flexDirection:'column',overflow:'hidden'});
    this.chat=new M836NativeChat();Object.assign(this.chat,{host:this.host,root:this.root,native:this.native,query:this.q,
      ui:{get state(){return owner.snapshot;},navigate:route=>owner.onNavigate?.(route)}});this.chat.initChat();
    this.native.afterLayout=()=>this.chat.layoutChat(1000);
    for(const[id,route]of Object.entries(routes)){const n=this.q(id);if(n)n.onclick=()=>owner.onNavigate?.(route);}
    this.sidebar='hall';
    for(const[id,tab]of [['btnHall','hall'],['btnFriend','friends'],['btnClan','guild']]){
      const n=this.q(id,this.q('cvsPlayerList'));if(n){n.onclick=()=>{this.sidebar=tab;this.paintPeople(true);};n.setAttribute('aria-label',({hall:'Online',friends:'Bạn bè',guild:'Guild'})[tab]);}
    }
    this.tick=()=>{if(!this.live()||document.hidden||this.host.inert)return;this.chat.pollChat();this.chat.pollPrivateBadge();
      if(Date.now()-(this.lastLoad||0)>5000&&!this.loading&&!this.pending&&!owner.snapshot.play?.busy)void this.load();};
    this.timer=setInterval(this.tick,2000);this.update();void this.load();
  }
  live(){return !this.disposed&&this.owner.live()&&this.owner.inLobby&&this.account===this.owner.snapshot?.accountId&&this.generation===this.owner.client.generation;}
  mutable(){return this.live()&&this.owner.mutable&&!this.pending&&!this.dialog;}
  update(){
    if(!this.live())return;
    this.owner.onStageSize({width:1018,height:618});
    this.owner.onInteractionLock(this.owner.interactionLocked);
    const busy=!this.mutable()||this.loading||!this.personal||this.personal.remaining===0||!!this.owner.snapshot.multiplayer?.queue.active;
    for(const n of [this.create,this.find,this.quick])n.disabled=busy;
    this.close.disabled=!!this.pending;
    this.prev.disabled=busy||this.page<=0;this.next.disabled=busy||!this.directory||(this.page+1)*PAGE_SIZE>=this.directory.total;
    for(const row of this.list.querySelectorAll('[data-room-joinable]')){row.disabled=busy||row.dataset.roomJoinable!=='true';}
    this.paintMap();this.paintPeople();this.native.layout();
  }
  paintMap(){
    const card=this.owner.cards.find(c=>c.mapId===201),preview=this.owner.asset(card?.map?.gui)||this.owner.asset(card?.map?.minimap);
    const img=this.q('imgGui');if(preview)this.native.setImage(img,preview);else img.hidden=true;
    img?.setAttribute('aria-label',card?.name||'Màn PvE tổ đội');
    // Bind real native companion/city data; never descriptor demo 1234/SSS.
    const presentation=this.owner.teamFinderPresentation?.(),grade=presentation?.grade;
    this.q('txtHelperScore').textContent=presentation?.info?.power??'—';this.q('imgEval').hidden=!grade;
    if(grade)this.native.setImage(this.q('imgEval'),grade);
    this.q('txtNoPass').hidden=!!grade;this.q('txtNoPass').textContent=presentation?.cleared?'Đã qua ải':'Chưa qua ải';
    const a=this.personal?.nextAward,material=a&&this.owner.assets.garage?.items?.[String(a.material.itemId)];
    const rewards=a?[
      {art:EVENT_NATIVE_CATALOG.art.coin,text:`${a.silver.toLocaleString('vi-VN')} Bạc`},
      {art:this.owner.assets.get('chrome.expLabel'),text:`${a.experience.toLocaleString('vi-VN')} EXP`},
      {art:material?.icon&&this.owner.assets.get(material.icon),text:`${material?.name||'Mảnh giáp sắt'} ×${a.material.quantity}`},
    ]:[];
    for(let i=0;i<4;i++){
      const frame=this.q('frmReward'+i),reward=rewards[i];frame.hidden=!reward;if(!reward)continue;
      const icon=this.q('imgItem',frame),quality=this.q('imgQuality',frame),label=this.q('lblNum',frame);
      quality.hidden=true;icon.hidden=!reward.art;if(reward.art)this.native.setImage(icon,reward.art);
      label.textContent=reward.text;Object.assign(label._native.description.properties,{x:1,width:73,height:31});
      Object.assign(label.style,{fontSize:'11px',lineHeight:'14px',whiteSpace:'normal',textAlign:'center',overflow:'hidden'});
      frame.title=`Thưởng thêm khi thắng lượt ${a.clearIndex} hôm nay: ${reward.text}`;
    }
    const help=this.q('imgSplitHelp');if(help)help.title='PvE tổ đội: 2 người, 6 mạng chung, 3 lượt/ngày. Thưởng theo lượt vượt ải của từng người; đặt lại lúc 00:00 Việt Nam.';
  }
  async load(){
    if(!this.live()||this.loading)return null;
    const request=++this.request;this.loading=true;this.update();
    try{
      this.personalAbort?.abort();this.personalAbort=new AbortController();
      const [reply,response]=await Promise.all([this.owner.client.roomDirectory('team_pve',this.page*PAGE_SIZE,PAGE_SIZE),
        fetch('/api/team-pve/status',{credentials:'same-origin',cache:'no-store',signal:this.personalAbort.signal})]);
      if(!response.ok)throw new Error('Chưa tải được lượt PvE tổ đội của bạn.');
      const personal=await response.json();if(!validTeamPveStatus(personal,this.account))throw new Error('Thông tin lượt PvE tổ đội chưa đồng bộ với tài khoản.');
      if(!this.live()||request!==this.request)return null;
      this.personal=personal;
      const directory=reply?.directory;if(!directory||directory.kind!=='team_pve')throw new Error('Chưa nhận được danh sách PvE tổ đội.');
      this.directory=directory;this.lastLoad=Date.now();
      if(this.page>0&&this.page*PAGE_SIZE>=directory.total){this.page=Math.max(0,Math.ceil(directory.total/PAGE_SIZE)-1);this.loading=false;return await this.load();}
      this.paintRows();this.status.textContent=this.owner.notice||`${directory.total} phòng · Trang ${this.page+1}/${Math.max(1,Math.ceil(directory.total/PAGE_SIZE))} · Còn ${personal.remaining}/${personal.dailyLimit} lượt`;
      this.status.title=`Đã thắng ${personal.clears} lượt hôm nay. Đặt lại 00:00 Việt Nam.`+(personal.pendingDelivery?` Có ${personal.pendingDelivery} phần thưởng đang chờ phát khi túi đủ chỗ; đăng nhập lại để đồng bộ.`:'');
      return directory;
    }catch(error){if(this.live()&&request===this.request){this.directory=null;this.personal=null;this.list.replaceChildren();this.status.textContent=error.message||'Chưa tải được phòng. Đang thử lại.';this.status.title=this.status.textContent;}return null;}
    finally{if(this.live()&&request===this.request){this.loading=false;this.lastLoad=Date.now();this.update();}}
  }
  paintRows(){
    this.list.replaceChildren();
    for(const row of this.directory?.rows||[]){
      const node=this.native.component('PveRoomListSmallItem');node._native.description.properties.height=36;node.classList.add('m882-finder-row');node.dataset.roomCode=row.code;
      if(!row.joinable)this.native.applyState(node,'waitingCanNotIn',false);
      const q=id=>this.q(id,node),map=this.owner.cards.find(c=>c.mapId===row.map_id);
      for(const[id,value]of [['lblRoomId',row.code],['lblRoomName',row.name],['lblMapName',map?.name||`Màn ${row.map_id}`],['lblPlayerNum',`${row.human_count}/${row.capacity}`]])q(id).textContent=String(value);
      q('imgLock').hidden=!row.locked;
      for(const button of node.querySelectorAll('button')){
        button.dataset.roomJoinable=String(row.joinable);button.disabled=!this.mutable()||!row.joinable;button.setAttribute('aria-label',`${row.name}, mã ${row.code}, ${row.human_count}/${row.capacity}${row.locked?', có mật khẩu':''}`);
        button.onclick=()=>{if(!this.mutable()||!row.joinable)return;if(row.locked)this.openFind(row.code);else void this.perform('Gia nhập PvE tổ đội',()=>this.owner.client.joinRoomCode(row.code,undefined,'','team_pve'));};
      }
      this.list.append(node);
    }
    this.native.layout();
  }
  move(delta){if(!this.mutable()||this.loading)return;this.page=Math.max(0,this.page+delta);void this.load();}
  async perform(label,action){
    if(!this.mutable())return false;
    this.pending=true;this.update();
    try{await this.owner.run(()=>this.owner.perform(label,action));return true;}
    catch(error){if(this.live())this.status.textContent=error.message;return false;}
    finally{this.pending=false;if(this.live()){this.status.textContent=this.owner.notice||this.status.textContent;this.update();}}
  }
  async quickJoin(){
    if(!this.mutable()||this.loading||!this.personal||this.personal.remaining===0)return;
    this.loading=true;this.update();let row=null,complete=false;
    try{
      for(let offset=0;offset<1000000;offset+=50){
        const reply=await this.owner.client.roomDirectory('team_pve',offset,50);
        if(!this.live())return;
        const d=reply?.directory;if(!d||d.kind!=='team_pve')throw new Error('Chưa nhận được danh sách PvE tổ đội.');
        row=d.rows.find(r=>r.joinable&&!r.locked);if(row||offset+50>=d.total){complete=true;break;}
      }
    }catch(error){if(this.live())this.status.textContent=error.message;}
    finally{this.loading=false;if(this.live())this.update();}
    if(!complete||!this.mutable())return;
    // A fresh join still goes through server capacity/password/kind checks.
    // Never auto-create after a failed join or an uncertain list response.
    return this.perform(row?'Gia nhập PvE tổ đội':'Tạo phòng PvE tổ đội',()=>row?
      this.owner.client.joinRoomCode(row.code,undefined,'','team_pve'):this.owner.client.createRoom({kind:'team_pve'}));
  }
  openFind(code=null){
    if(!this.mutable())return;
    const shade=rect(element('div',null,'m882-finder-shade'),0,0,1018,618),host=rect(element('div'),330,180,358,258);
    shade.append(host);this.root.append(shade);this.dialog={shade};
    const native=new M824NativeUI(host,ROOM_ACCESS_NATIVE_CATALOG,()=>{},{fixed:true,component:'FindRoomFrame'});this.dialog.native=native;
    native.root.classList.add('m824-native');native.root.setAttribute('role','dialog');native.root.setAttribute('aria-modal','true');native.root.setAttribute('aria-label','Tìm phòng PvE tổ đội');
    const q=id=>native.root.querySelector(`[data-native-id="${id}"]`),input=q('txtRoomId'),password=q('txtPassword'),confirm=q('btnConfirm'),cancel=q('btnCancel');
    input.value=code||'';input.maxLength=6;input.inputMode='numeric';input.readOnly=!!code;input.setAttribute('aria-label','Mã phòng PvE');
    password.type='password';password.maxLength=16;password.autocomplete='off';password.setAttribute('aria-label','Mật khẩu phòng PvE');
    const dialog=this.dialog;dialog.password=password;
    const close=()=>{if(this.pending)return;password.value='';native.dispose();shade.remove();this.dialog=null;if(this.live()){this.update();this.find.focus({preventScroll:true});}};dialog.close=close;
    const submit=async()=>{
      if(!this.live()||this.pending||this.dialog!==dialog||this.owner.snapshot.play.busy)return;
      if(!/^\d{6}$/.test(input.value)){input.setCustomValidity('Nhập mã phòng gồm 6 chữ số.');input.reportValidity();return;}
      if(!validRoomPassword(password.value)){password.setCustomValidity('Mật khẩu tối đa 16 ký tự, không có khoảng trắng.');password.reportValidity();return;}
      const target=input.value,secret=password.value;this.pending=true;confirm.disabled=true;this.update();
      try{await this.owner.run(()=>this.owner.perform('Gia nhập PvE tổ đội',()=>this.owner.client.joinRoomCode(target,undefined,secret,'team_pve')));}
      catch(error){if(this.live())this.status.textContent=error.message;}
      finally{this.pending=false;if(this.live()&&this.dialog===dialog){confirm.disabled=false;this.status.textContent=this.owner.notice||this.status.textContent;this.update();}}
    };
    confirm.onclick=submit;cancel.onclick=close;
    input.oninput=()=>{input.value=input.value.replace(/\D/g,'').slice(0,6);input.setCustomValidity('');};password.oninput=()=>password.setCustomValidity('');
    shade.addEventListener('keydown',event=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
      else if(event.key==='Enter'){event.preventDefault();event.stopPropagation();void submit();}
      else if(event.key==='Tab'){const nodes=[cancel,input,password,confirm].filter(n=>!n.disabled),first=nodes[0],last=nodes.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    });
    this.update();native.layout();(code?password:input).focus({preventScroll:true});
  }
  async paintPeople(force=false){
    const account=this.owner.snapshot.account||{},online=this.owner.snapshot.multiplayer?.online||[],key=JSON.stringify([this.sidebar,online,account.revision]);
    if(!force&&key===this.peopleKey)return;this.peopleKey=key;const tab=this.sidebar,request=++this.peopleRequest;
    const scope=this.q('cvsPlayerList'),list=this.q('lstPlayer',scope);if(!list)return;
    for(const[id,type]of [['btnHall','hall'],['btnFriend','friends'],['btnClan','guild']])this.native.setSelected(this.q(id,scope),type===tab);
    let rows=online.map(p=>({id:p.account_id,name:p.name,level:p.level,avatarId:p.avatar_id}));
    if(tab==='guild')rows=Object.values(account.members||{}).flat().map(p=>({id:p.accountId,...account.buddies?.[p.accountId]}));
    if(tab==='friends')try{const response=await fetch('/api/friends',{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error();rows=(await response.json()).friends||[];}catch{rows=[];}
    if(!this.live()||request!==this.peopleRequest||this.sidebar!==tab)return;
    list.replaceChildren();list.classList.add('m882-finder-people');
    for(const p of rows){const row=element('article',null,'m836-guild-player'),name=element('strong',p.name||'Người chơi'),detail=element('span',`Cấp ${p.level||1}`);
      const avatar=this.owner.assets.get(this.owner.assets.chrome?.avatars?.[String(p.avatarId)]);
      if(avatar){const image=element('img');image.src=avatar.url;image.alt='';Object.assign(image.style,{position:'absolute',left:'4px',top:'7px',width:'36px',height:'36px',objectFit:'contain'});row.append(image);}row.append(name,detail);list.append(row);}
  }
  dispose(){if(this.disposed)return;this.disposed=true;this.request++;this.peopleRequest++;this.personalAbort?.abort();clearInterval(this.timer);this.chat.disposeChat();
    if(this.dialog){this.dialog.password.value='';this.dialog.native.dispose();this.dialog.shade.remove();this.dialog=null;}this.native.dispose();this.style.remove();this.host.remove();}
}
