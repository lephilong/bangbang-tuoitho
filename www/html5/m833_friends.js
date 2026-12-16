import {M831Events} from './m831_events.js';
import {SOCIAL_NATIVE_CATALOG as C} from './m833_social_catalog.js';

const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});

export class M833Friends extends M831Events{
 constructor(options){super({...options,mode:'friends',nativeComponent:'FriendsFrame',nativeCatalog:C,stageSize:{width:1000,height:620},apiBase:'/api/netzone-social/',storagePrefix:'bb-m833-friends:'});this.onWhisper=options.onWhisper||(()=>{});this.onInvite=options.onInvite;}
 initExtra(){Object.assign(this.surface.style,{inset:'auto',left:'338px',top:'7px',width:'324px',height:'606px'});this.root.classList.add('m833-friends');this.root.setAttribute('aria-label','Bạn bè và danh sách chặn');this.q('btnClose').dataset.testid='friends-native-close';this.t('_FriendsFrame_Label1','BẠN BÈ');this.group='friends';this.searchGeneration=0;
  this.searchInput=this.q('txtSearch');if(this.searchInput.tagName!=='INPUT')this.searchInput=this.searchInput.querySelector('input');this.searchInput.maxLength=80;this.searchInput.placeholder='Tìm tên, tài khoản hoặc ID';this.searchInput.setAttribute('aria-label','Tìm người chơi');this.searchInput.dataset.testid='friends-native-search';this.searchInput.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing){e.preventDefault();this.searchPlayers();}};
  this.searchInput.oninput=()=>this.renderList();this.q('btnAddFriend').dataset.testid='friends-native-add';this.q('btnAddBlack').dataset.testid='friends-native-block';
  Object.assign(this.statusLine.style,{left:'28px',top:'552px',width:'268px',height:'28px'});Object.assign(this.retry.style,{left:'29px',top:'580px',width:'266px',height:'22px'});this.hide('cvsCharLevel');
 }
 render(){if(!this.data)return;const c=this.client.state?.meta?.character||{};this.t('lblPlayerName',(c.name||'')+' · LV'+(c.level||1));this.q('lblPlayerName')._native.description.properties.width=175;this.q('lblPlayerName')._native.description.properties.x=104;
  const avatar=this.assets.get(this.assets.chrome?.avatars?.[String(c.avatarId)]);if(avatar)this.native.setImage(this.q('imgHead'),avatar);
  this.renderList();this.native.layout();this.refresh();
 }
 renderList(){if(!this.data)return;const list=this.q('treeRelation'),query=(this.searchInput?.value||'').trim().toLocaleLowerCase('vi');list.replaceChildren();list.classList.add('m833-relation-list');
  for(const [group,title]of [['friends','Bạn bè'],['blocked','Danh sách chặn']]){const rows=this.data[group],head=el('button',`${this.group===group?'▾':'▸'} ${title} (${rows.length})`,'m833-relation-header');head.type='button';head.onclick=()=>{this.group=group;this.renderList();};list.append(head);if(group!==this.group)continue;
   const area=el('div',null,'m833-relation-rows');list.append(area);let shown=0;for(const peer of rows){if(query&&!peer.name.toLocaleLowerCase('vi').includes(query)&&!String(peer.id).includes(query))continue;shown++;const b=el('button',null,'m833-relation-entry');b.type='button';b.append(el('span',peer.online?'●':'○',peer.online?'is-online':''),el('span',peer.name));b.title=(peer.online?'Đang online':'Offline')+' · ID '+peer.id;b.dataset.peerId=peer.id;b.onclick=()=>this.options(peer);area.append(b);}if(!shown)area.append(el('p',query?'Không có trong danh sách. Nhấn Enter để tìm toàn máy chủ.':'Danh sách đang trống.'));
  }
 }
 refresh(){this.retry.hidden=!this.pending;this.retry.disabled=this.busy;for(const id of ['btnAddFriend','btnAddBlack'])this.q(id).disabled=this.busy||!!this.pending;}
 async searchPlayers(block=false){if(!this.current()||this.busy||this.pending)return;const query=this.searchInput.value.trim();if(!query){this.searchInput.focus();this.notice('Nhập tên, tài khoản hoặc ID rồi nhấn Enter.');return;}const generation=++this.searchGeneration;this.notice('Đang tìm người chơi…');
  try{const response=await fetch('/api/friends/search?q='+encodeURIComponent(query),{credentials:'same-origin',cache:'no-store',signal:this.abort.signal});const data=await response.json();if(!this.current()||generation!==this.searchGeneration)return;if(!response.ok||!data.success||data.profileId!==this.accountId)throw new Error(data.message||'Chưa tìm được người chơi.');const panel=this.dialog(block?'Thêm vào danh sách chặn':'Tìm và kết bạn');for(const peer of data.players){const row=el('div',null,'m833-search-result');row.append(el('span',peer.name+' · ID '+peer.id),this.button(block?'Chặn':peer.isFriend?'Xem':'Thêm bạn',()=>block?this.change('relation_block',peer):peer.isFriend?this.options(peer):this.change('relation_add_friend',peer),'friends-result-'+peer.id));panel.append(row);}if(!data.players.length)panel.append(el('p','Không tìm thấy người chơi.'));this.notice('');
  }catch(e){if(this.current()&&generation===this.searchGeneration)this.notice(e.message,true);}
 }
 options(peer){if(this.busy||this.pending)return;const blocked=peer.blocked,friend=peer.isFriend??this.data.friends.some(r=>r.id===peer.id),panel=this.dialog(peer.name+' · ID '+peer.id);
  if(!blocked){panel.append(this.button('Chat riêng',()=>{this.closeModal();this.onWhisper(peer);},'friend-whisper-'+peer.id));if(this.client.state?.play?.phase==='room'&&peer.online&&this.onInvite)panel.append(this.button('Mời vào phòng',()=>this.onInvite(peer.id),'friend-invite-'+peer.id));panel.append(this.button(friend?'Xóa bạn':'Thêm bạn',()=>this.change(friend?'relation_remove_friend':'relation_add_friend',peer),'friend-relation-'+peer.id),this.button('Chặn người chơi',()=>this.change('relation_block',peer),'friend-block-'+peer.id));}
  else panel.append(this.button('Bỏ chặn',()=>this.change('relation_unblock',peer),'friend-unblock-'+peer.id));
  panel.append(this.button('Sao chép tên',async()=>{try{await navigator.clipboard.writeText(peer.name);this.notice('Đã sao chép tên.');}catch{this.notice('Tên người chơi: '+peer.name);}}));
 }
 change(action,peer){if(['relation_block','relation_remove_friend'].includes(action)){const panel=this.dialog(action==='relation_block'?'Chặn người chơi':'Xóa khỏi bạn bè');panel.append(el('p',(action==='relation_block'?'Chặn chat riêng và ẩn tin nhắn của ':'Xóa ')+peer.name+'?'),this.button('Xác nhận',()=>this.perform({action,targetId:peer.id}),'friends-confirm'));return;}return this.perform({action,targetId:peer.id});}
 showReceipt(receipt){this.notice(receipt.message||'Đã cập nhật danh sách.');}
 action(id){if(id==='btnClose')return this.onClose();if(id==='btnAddFriend')return this.searchPlayers();if(id==='btnAddBlack')return this.searchPlayers(true);}
 dispose(){this.searchGeneration++;super.dispose();}
}
