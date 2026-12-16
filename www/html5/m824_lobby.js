import {M824NativeUI} from './m824_native_ui.js';
import {selectedPrimaryTank} from './m8_meta_state.js';
import {assetImage} from './m8_ui_helpers.js';
import {chatRoomId} from './m818_pvp_presentation.js';
import {WELFARE_ROUTES} from './m830_welfare.js';

export const M824_CATALOG_SHA256='7a564abdb2d0ed51a42a37c4f96cb5d6b1f7ff86df3ef87cda3a984b2fd2e6b0';
export async function loadM824LobbyCatalog(){
  const response=await fetch('./m824_native_ui_catalog.json?v='+M824_CATALOG_SHA256,{cache:'default'});
  if(!response.ok)throw new Error('Không tải được giao diện sảnh.');
  const bytes=await response.arrayBuffer();
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==M824_CATALOG_SHA256)throw new Error('Tài nguyên sảnh chưa đồng bộ. Hãy tải lại trang.');
  return JSON.parse(new TextDecoder().decode(bytes));
}
const at=(node,x,y,w,h)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;};
export class M824Lobby{
  constructor(ui,catalog){
    this.ui=ui;this.host=document.createElement('div');this.host.className='m824-lobby';this.host.hidden=true;
    ui.viewport.prepend(this.host);this.native=new M824NativeUI(this.host,catalog,(id,node)=>this.action(id,node));
    this.root=this.native.root;this.root.classList.add('m824-native');
    this.query=(id,root=this.root)=>root.querySelector(`[data-native-id="${id}"]`);
    for(const selector of ['[data-component="SystemSetBar"]','[data-component="CommunityMenuFrame"]','[data-component="NumTipFrame"]','[data-native-id="cvsInviteQQFriend"]','[data-native-id="subLine"]','[data-native-id="btnCmInput"]','[data-native-id="cvsAcc"]','[data-component="MainQQFrame"]','[data-native-id="cvsReactiveQQFriend"]','[data-native-id="btnLevelUpTank"]','[data-component="NewYearGiftItem"]','[data-native-id="frmLevelGift"]'])
      for(const node of this.root.querySelectorAll(selector))node.hidden=true;
    this.platform=document.createElement('iframe');this.platform.src='./assets_m824/platform.html?v=bb-reference-ui-20261216n';this.platform.title='Sân khấu Bang Bang';
    this.platform.tabIndex=-1;this.platform.setAttribute('sandbox','allow-scripts');this.platform.className='m824-platform';this.root.insertBefore(this.platform,this.root.children[1]);
    this.movies=[this.platform];this.platform.onload=()=>this.syncMovies();
    const profile=this.root.querySelector('[data-component="CharInfo360Frame"]');profile.replaceChildren(ui.characterChrome.host);
    const coin=this.root.querySelector('[data-component="CoinFrame"]');for(const currency of ui.currencyViews)coin.append(currency.host);
    const silver=coin.querySelector('[data-native-id="cimagechecklocal1"] img');if(silver)silver.src=ui.assets.get('currency.diamond').url;
    this.center=this.root.querySelector('[data-component="CenterTankFrame"]');
    this.portrait=at(document.createElement('div'),47,108,200,200);this.portrait.className='m824-tank-portrait';this.center.append(this.portrait);
    const badge=this.query('imgTankLevel',this.center);Object.assign(badge._native.description.properties,{width:45,height:18});
    this.initEntrances();this.initChat();this.native.afterLayout=()=>this.layout();
    this.onVisibility=()=>this.syncMovies();document.addEventListener('visibilitychange',this.onVisibility);
    this.timer=setInterval(()=>{this.pollChat();this.pollPrivateBadge();},2000);
  }
  initEntrances(){
    this.eventRow=this.root.querySelector('[data-component="DynamicActFrame"]');
    const ids=['cvsBonfire','cvsDailyRewardBtn','cvsVnLuck','cvsMysteriousStore','cvsGrowthGift','cvsWorldBoss'];
    const nodes=ids.map(id=>this.query(id,this.eventRow)).filter(Boolean);
    for(const node of nodes){node.hidden=false;Object.assign(node._native.description.properties,{width:50,height:50});
      for(const tip of node.querySelectorAll('[data-native-id*="Tip"]'))tip.hidden=true;
    }
    this.eventRow.replaceChildren(...nodes);this.eventRow._native.flowLayout='row';Object.assign(this.eventRow.style,{display:'flex',gap:'16px'});
    const right=this.root.querySelector('[data-component="MainRightFrame"]');for(const child of right.children)child.hidden=!['cvsConvert','cvsActPrize','cvsActCenter','cvsHandBook'].includes(child.dataset.nativeId);
    right._native.description.styles.verticalGap=14;right.style.gap='14px';
    const left=this.root.querySelector('[data-component="MainLeftFrame"]');for(const child of left.children)child.hidden=child.dataset.nativeId==='cvsRandQuest';
    for(const node of this.root.querySelectorAll('[data-native-id="cvsOverTimeTip"]'))node.hidden=true;
    for(const[id,name]of [['btnQuest','quest'],['btnGambling','gambling']]){const button=this.query(id);if(!button)continue;const movie=document.createElement('iframe');movie.src=`./assets_m824/${name}.html?v=bb-reference-ui-20261216n`;movie.title=name==='quest'?'Nhiệm vụ':'Vòng quay';movie.setAttribute('sandbox','allow-scripts');movie.tabIndex=-1;Object.assign(movie.style,{width:'50px',height:'50px',border:'0',pointerEvents:'none'});movie.onload=()=>this.syncMovies();button.replaceChildren(movie);Object.assign(button._native.description.properties,{width:50,height:50});this.movies.push(movie);}
    // These reference events have no matching server rules yet.
    for(const[id,label]of [['btnCharge','Nạp tiền']]){const button=this.query(id);if(button){button.disabled=true;button.title=label+' — Chưa mở';button.setAttribute('aria-label',button.title);}}
    const convert=this.query('btnConvertItem');if(convert){convert.disabled=false;convert.dataset.testid='m830-open-supplies';convert.title='Đổi vật phẩm và mảnh Tank';convert.setAttribute('aria-label',convert.title);}
    const tests={btnPvp:'m8-pvp',btnPvE:'m81314-nav-pve',btnSwitch:'m8-switch-tank',btnTank:'m8-nav-garage',btnShop:'m8-nav-shop',btnPackage:'m8-nav-inventory',btnCrystal:'m8-nav-crystals',btnHelper:'m81314-nav-companions',btnWorldBoss:'m30-nav-worldboss',btnSystemSet:'m8-settings',btnBack:'m8-logout'};
    const labels={btnPvp:'Đấu trường PvP',btnPvE:'Phụ bản PvE',btnSwitch:'Đổi tank',btnTank:'Tank',btnShop:'Cửa hàng',btnPackage:'Túi đồ',btnCrystal:'Tinh thể',btnHelper:'Trợ thủ',btnWorldBoss:'Boss Thế Giới',btnSystemSet:'Cài đặt',btnBack:'Đăng xuất',btnAddCash:'Nhận tiếp tế',btnAddGift:'Nhận tiếp tế',btnAddGold:'Nhận tiếp tế'};
    for(const node of this.root.querySelectorAll('button[data-native-id]')){const id=node.dataset.nativeId;if(tests[id])node.dataset.testid=tests[id];if(labels[id]){node.title=labels[id];node.setAttribute('aria-label',labels[id]);}}
  }
  layout(){
    const width=this.host.clientWidth/this.native.scale;
    const bar=this.root.querySelector('[data-component="BottomBar"]');if(bar){bar.style.width=width+'px';const middle=this.query('_BottomBar_CImageCheckLocal2',bar);
      if(middle){middle.style.width=Math.max(0,width-77)+'px';const image=middle.querySelector('img');if(image)Object.assign(image.style,{width:'100%',height:'100%'});}
      const right=bar.lastElementChild;if(right?._native)right.style.left=(width-right.offsetWidth)+'px';}
    Object.assign(this.eventRow.style,{left:(width-110-(this.eventRow.children.length*66-16))+'px',top:'35px',width:(this.eventRow.children.length*66-16)+'px',height:'50px'});
    if(this.inputRoot){
      const available=Math.min(464,Math.max(210,width-778)),compact=available<440;
      const set=(id,key,value)=>{const node=this.query(id,this.inputRoot);if(node){node._native.description.properties[key]=value;node.style[key==='x'?'left':key==='y'?'top':key]=value+'px';}};
      set('imgIptBigBg','width',available-137);set('imgIptBigTail','x',available-21);set('imgIptBg','width',Math.max(40,available-185));set('imgIptTail','x',available-51);set('cvsInputArea','width',Math.max(40,available-168));set('txtInput','width',Math.max(40,available-168));set('btnSendChat','x',compact?available-42:344);
      for(const id of ['btnFriend','btnQuick']){const node=this.query(id,this.inputRoot);if(node)node.hidden=compact;}
    }
  }
  syncEvents(data){
    if(!data)return;
    const entries={imgDailyReward:!!data.checkin?.canClaimToday};
    for(const[id,visible]of Object.entries(entries)){const node=this.query(id);if(node)node.hidden=!visible;}
  }
  syncNativeEvents(data){
    if(!data)return;
    const entries={imgVnLuck:data.tickets>0||data.missions?.some(q=>!q.claimed&&q.progress>=q.need),imgGrowthGift:data.growth?.some(q=>!q.claimed&&q.progress>=q.need)};
    for(const [id,visible] of Object.entries(entries)){const node=this.query(id);if(node)node.hidden=!visible;}
  }
  syncMetaEvents(data){
    if(!data?.signin||!data?.bonfire)return;
    const entries={imgDailyReward:!data.signin.signed.includes(data.signin.day),imgBonfireTip:data.bonfire.stages.some(q=>!q.claimed&&data.bonfire.total>=q.need)};
    for(const[id,visible]of Object.entries(entries)){const node=this.query(id);if(node)node.hidden=!visible;}
  }
  action(id,node){
    const ui=this.ui;
    if(WELFARE_ROUTES[id]){ui.eventsTab=WELFARE_ROUTES[id];return ui.navigate('events');}
    const routes={btnSwitch:'garage',btnTank:'garage',btnPvp:'hall',btnPvE:'pve',btnShop:'shop',btnRank:'leaderboard',btnSocial:'leaderboard',btnCorps:'guild',btnCorpsWar:'guildwar',btnWorldBoss:'worldboss',btnQuest:'quests',btnDailyQuest:'quests',btnHandBook:'quests',btnHelper:'companions',btnCrystal:'crystals',btnPackage:'inventory',btnFriend:'friends',btnMilitaryRank:'military'};
    if(routes[id]){if(id==='btnPvp')ui.hallKind='normal';return ui.navigate(routes[id]);}
    if(id==='btnLeague'){ui.hallKind='ranked';return ui.navigate('hall');}
    if(id==='btnSystemSet')return ui.showSettings();
    if(id==='btnBack')return ui.run(()=>ui.client.logout());
  }
  initChat(){
    this.chat=this.root.querySelector('[data-component="SummerChatFrame"]');const get=id=>this.query(id,this.chat);
    this.native.applyState(this.chat,'alpha',false);this.native.applyState(this.chat,'x5',false);
    this.channel='world';this.since=0;this.chatGeneration=0;this.messages=new Map();this.seen=new Set();
    this.log=get('txtChatPanel');this.log.classList.add('m824-chat-log');Object.assign(this.log._native.description.properties,{y:28,height:120,width:394});delete this.log._native.description.styles.bottom;
    this.log.setAttribute('role','log');this.log.setAttribute('aria-label','Tin nhắn');
    for(const id of ['label0','label1','label2','label3','label4','vsbChatPanel','cvsChannel','cvsPrivateChatNum','btnCrossServer','btnBugleChannel']){const node=get(id);if(node)node.hidden=true;}
    const channels=[['btnNow','world','Tổng'],['btnRoom','room','Room'],['btnClan','team','Team'],['btnCorps','guild','Guild'],['btnPrivate','private','Chat riêng']];
    this.channels=channels;
    for(const[id,key,label]of channels){const button=get(id);if(!button)continue;const text=document.createElement('span');text.className='m824-tab-label';text.textContent=label;button.append(text);button.setAttribute('aria-label',label);
      button.onclick=()=>{this.peerPicker?.remove();this.channel=key;this.resetChat();for(const [other,channel]of channels){const tab=get(other);if(tab)this.native.setSelected(tab,key===channel);}this.syncChatPlaceholder();this.pollChat();if(key==='private'&&!this.peer)this.showPeers();};}
    this.privateBadge=document.createElement('span');this.privateBadge.className='m824-private-badge';this.privateBadge.hidden=true;get('btnPrivate').append(this.privateBadge);
    const inputRoot=this.inputRoot=this.chat.querySelector('[data-component="SummerCharInputFrame"]');this.input=inputRoot.querySelector('input');this.input.maxLength=200;this.input.setAttribute('aria-label','Nội dung chat');this.input.dataset.testid='m8-chat-input';
    this.input.onkeydown=event=>{event.stopPropagation();if(event.key==='Enter'&&!event.isComposing){event.preventDefault();this.sendChat();}};
    const send=get('btnSendChat');if(send){send.onclick=()=>this.sendChat();send.setAttribute('aria-label','Gửi chat');send.dataset.testid='m8-chat-send';}
    const friends=get('btnFriend');if(friends)friends.onclick=()=>this.showPeers();
    const channel=get('btnChannel');if(channel){channel.setAttribute('aria-label','Chọn kênh chat');channel.onclick=()=>this.showChatMenu('Kênh chat',channels.map(([id,key,label])=>[label,()=>get(id).click()]));}
    const quick=get('btnQuick');if(quick){quick.setAttribute('aria-label','Câu chat nhanh');quick.onclick=()=>this.showChatMenu('Câu chat nhanh',['Xin chào mọi người!','Mời bạn vào phòng nhé!','Chúc cả đội chơi vui!'].map(text=>[text,()=>{this.input.value=text;this.input.setCustomValidity('');this.input.focus({preventScroll:true});}]));}
    this.chat.addEventListener('keydown',event=>{if(event.key==='Escape'){this.peerPicker?.remove();this.input.focus({preventScroll:true});}});
    this.input.oninput=()=>this.input.setCustomValidity('');
    for(const[id,change]of [['btnPageUp',-120],['btnPagDown',120],['btnPageButtom',Infinity]]){const button=get(id);if(button)button.onclick=()=>{this.log.scrollTop=change===Infinity?this.log.scrollHeight:this.log.scrollTop+change;};}
    if(get('btnClear'))get('btnClear').onclick=()=>this.log.replaceChildren();
    const warning=get('imgWarning');if(warning)warning.hidden=false;
  }
  appendChat(message){
    const id=Number(message?.id);if(!Number.isSafeInteger(id)||id<1||this.seen.has(id)||message.channel!==this.channel||typeof message.sender!=='string'||typeof message.text!=='string')return;
    this.messages.set(id,{...message,id});this.seen.add(id);while(this.seen.size>512)this.seen.delete(this.seen.values().next().value);
    while(this.messages.size>80)this.messages.delete(Math.min(...this.messages.keys()));this.renderChat();
  }
  chatMessages(){return [...this.messages.values()].sort((a,b)=>a.id-b.id);}
  renderChat(){
    this.log.replaceChildren(...this.chatMessages().map(message=>{const line=document.createElement('div'),sender=document.createElement('strong'),text=document.createElement('span');sender.textContent=message.sender+(message.channel==='private'?' → '+message.recipient:'')+': ';text.textContent=message.text;line.append(sender,text);
      if(message.channel==='private'){const peer=message.senderId===this.privateSelfId?{id:message.recipientId,name:message.recipient}:{id:message.senderId,name:message.sender};line.tabIndex=0;line.title='Trả lời '+peer.name;line.onclick=()=>this.choosePeer(peer);line.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();this.choosePeer(peer);}};}
      return line;}));this.log.scrollTop=this.log.scrollHeight;
  }
  resetChat(){
    this.chatGeneration++;this.since=0;this.messages.clear();this.seen.clear();this.log.replaceChildren();
  }
  async pollChat(){
    if(this.host.hidden||this.host.inert||this.ui.state?.phase!=='ready'||this.ui.state.play?.phase!=='lobby'||this.polling===this.chatGeneration)return;
    const generation=this.chatGeneration;
    this.polling=generation;
    try{const room=chatRoomId(this.ui.state)||'';const response=await fetch(`/api/chat?channel=${encodeURIComponent(this.channel)}&roomId=${encodeURIComponent(room)}&since=${this.since}`,{credentials:'same-origin',cache:'no-store'});if(!response.ok)return;const data=await response.json();if(generation!==this.chatGeneration||this.host.hidden)return;
      if(this.channel==='private'){this.privateSelfId=data.selfId;this.privateReadId=Math.max(this.privateReadId||0,Number(data.lastId)||0);this.privateBadge.hidden=true;}
      for(const message of data.messages||[])this.appendChat(message);this.since=Math.max(this.since,Number(data.lastId)||0);
    }catch{}finally{if(this.polling===generation)this.polling=null;}
  }
  async sendChat(){
    const text=this.input.value.trim();if(!text||this.sending||this.host.hidden||this.host.inert)return;
    if(this.channel==='private'&&!this.peer){this.showPeers();return;}
    this.sending=true;const generation=this.chatGeneration;
    try{const response=await fetch('/api/chat',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel:this.channel,roomId:chatRoomId(this.ui.state),text,...(this.channel==='private'?{recipientId:this.peer.id}:{})})});const data=await response.json();if(generation!==this.chatGeneration)return;if(!response.ok||!data.success)throw new Error(data.message||'Chưa gửi được tin nhắn.');if(data.message){if(this.channel==='private')this.privateSelfId=data.message.senderId;this.appendChat(data.message);if(this.input.value.trim()===text)this.input.value='';}}
    catch(error){if(generation===this.chatGeneration){this.input.setCustomValidity?.(error.message||'Chưa gửi được tin nhắn.');this.input.reportValidity?.();}}
    finally{this.sending=false;}
  }
  syncChatPlaceholder(){if(this.input)this.input.placeholder=this.channel==='private'?(this.peer?'Gửi riêng tới '+this.peer.name:'Chọn người nhận tin riêng'):'Nhập chat rồi Enter…';}
  choosePeer(peer){
    if(!Number.isSafeInteger(peer?.id)||peer.id<1)return;this.peer={id:peer.id,name:String(peer.name||peer.id)};this.peerPicker?.remove();
    if(this.channel!=='private'){this.channel='private';this.resetChat();for(const[id,channel]of [['btnNow','world'],['btnRoom','room'],['btnClan','team'],['btnCorps','guild'],['btnPrivate','private']]){const tab=this.query(id,this.chat);if(tab)this.native.setSelected(tab,channel===this.channel);}this.pollChat();}
    this.syncChatPlaceholder();this.input.focus({preventScroll:true});
  }
  async showPeers(){
    this.peerPicker?.remove();const generation=this.chatGeneration,box=document.createElement('section');box.className='m824-peer-picker';box.setAttribute('aria-label','Chọn người nhận tin riêng');this.peerPicker=box;this.chat.append(box);
    const title=document.createElement('strong');title.textContent='Gửi tin nhắn riêng';const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Đóng danh sách người nhận');close.onclick=()=>box.remove();box.append(title,close);
    try{const response=await fetch('/api/friends',{credentials:'same-origin',cache:'no-store'});if(!response.ok)throw Error();const data=await response.json();if(generation!==this.chatGeneration||!box.isConnected)return;
      const peers=new Map((data.friends||[]).map(peer=>[peer.id,{id:peer.id,name:peer.name}]));
      for(const message of this.chatMessages().filter(m=>m.channel==='private')){const peer=message.senderId===this.privateSelfId?{id:message.recipientId,name:message.recipient}:{id:message.senderId,name:message.sender};if(peer.id)peers.set(peer.id,peer);}
      if(!peers.size){const note=document.createElement('p');note.textContent='Chọn một người trong danh sách bạn bè để trò chuyện.';box.append(note);}
      for(const peer of peers.values()){const button=document.createElement('button');button.type='button';button.textContent=peer.name;button.dataset.peerId=peer.id;button.onclick=()=>this.choosePeer(peer);box.append(button);}
      const add=document.createElement('button');add.type='button';add.textContent='Mở danh sách bạn bè';add.onclick=()=>{box.remove();this.ui.navigate('friends');};box.append(add);
    }catch{if(box.isConnected){const note=document.createElement('p');note.textContent='Chưa tải được danh sách bạn bè.';box.append(note);}}
  }
  showChatMenu(title,entries){
    this.peerPicker?.remove();const box=document.createElement('section');box.className='m824-peer-picker';box.setAttribute('aria-label',title);this.peerPicker=box;
    const heading=document.createElement('strong');heading.textContent=title;const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Đóng '+title.toLowerCase());close.onclick=()=>box.remove();box.append(heading,close);
    for(const[label,action]of entries){const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=()=>{box.remove();action();};box.append(button);}
    this.chat.append(box);
  }
  async pollPrivateBadge(){
    if(this.host.hidden||this.host.inert||this.ui.state?.phase!=='ready'||this.channel==='private'||this.badgePolling||Date.now()-(this.lastBadgeAt||0)<5000)return;
    this.badgePolling=true;this.lastBadgeAt=Date.now();const generation=this.chatGeneration;
    try{const response=await fetch('/api/chat?channel=private&since='+(this.privateReadId||0),{credentials:'same-origin',cache:'no-store'});if(!response.ok)return;const data=await response.json();if(generation!==this.chatGeneration||this.host.hidden||this.channel==='private')return;
      const count=(data.messages||[]).filter(message=>message.senderId!==data.selfId).length;this.privateBadge.hidden=count===0;this.privateBadge.textContent=count>9?'9+':String(count);this.privateBadge.setAttribute('aria-label',count+' tin nhắn riêng mới');
    }catch{}finally{this.badgePolling=false;}
  }
  update(state){
    const accountKey=`${state.accountId}:${this.ui.client.generation??0}`;if(this.accountKey&&this.accountKey!==accountKey){this.resetChat();this.peer=null;this.privateSelfId=null;this.privateReadId=0;this.privateBadge.hidden=true;this.peerPicker?.remove();}this.accountKey=accountKey;
    const tank=selectedPrimaryTank(state.meta),key=JSON.stringify(tank);if(key!==this.tankKey){this.tankKey=key;this.portrait.querySelector('.m8-portrait')?.dispose?.();this.portrait.replaceChildren(this.ui.assets.portraitForTank(tank,{size:200,animate:true}));
      const title=this.query('lblTankName',this.center);if(title){title.textContent=this.ui.assets.tankName(tank?.tankId);Object.assign(title._native.description.properties,{x:55,y:51,width:140,height:28});}
      const badge=this.query('imgTankLevel',this.center),art=this.ui.assets.get(`chrome.tankLevel${Math.min(11,tank?.level||1)}`);badge.replaceChildren(...(art?[assetImage(art,'Cấp '+tank.level)]:[]));this.native.layout();}
  }
  syncMovies(){for(const movie of this.movies)movie.contentWindow?.postMessage({type:'bbdark:visibility',visible:!this.host.hidden&&!this.host.inert&&!document.hidden},'*');}
  setVisible(visible,inert=false){const opening=this.host.hidden&&visible;if(!visible&&!this.host.hidden)this.resetChat();this.host.hidden=!visible;this.host.inert=inert;this.syncMovies();if(visible){this.native.layout();if(opening)this.pollChat();}}
  dispose(){clearInterval(this.timer);this.chatGeneration++;document.removeEventListener('visibilitychange',this.onVisibility);this.native.resizeObserver.disconnect();cancelAnimationFrame(this.native.layoutFrame);this.portrait.querySelector('.m8-portrait')?.dispose?.();this.host.remove();}
}
