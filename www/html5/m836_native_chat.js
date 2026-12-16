import {chatRoomId} from './m818_pvp_presentation.js';
/** Shared native chat, owned by one visible outside-battle screen. */
export class M836NativeChat {
  layoutChat(width){
    if(this.inputRoot){
      const available=Math.min(464,Math.max(210,width-778)),compact=available<440;
      const set=(id,key,value)=>{const node=this.query(id,this.inputRoot);if(node){node._native.description.properties[key]=value;node.style[key==='x'?'left':key==='y'?'top':key]=value+'px';}};
      set('imgIptBigBg','width',available-137);set('imgIptBigTail','x',available-21);set('imgIptBg','width',Math.max(40,available-185));set('imgIptTail','x',available-51);set('cvsInputArea','width',Math.max(40,available-168));set('txtInput','width',Math.max(40,available-168));set('btnSendChat','x',compact?available-42:344);
      for(const id of ['btnFriend','btnQuick']){const node=this.query(id,this.inputRoot);if(node)node.hidden=compact;}
    }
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
  disposeChat(){this.chatGeneration++;this.host.hidden=true;this.peerPicker?.remove();}
}
