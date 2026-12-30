import {M831Events} from './m831_events.js';
import {nativeLevelStrip} from './m81_profile.js';
import {SOCIAL_NATIVE_CATALOG as C} from './m833_social_catalog.js';

const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{className:cls||'',...(text==null?{}:{textContent:String(text)})});

function attachNativeFriendScroll(container,viewport,assets){
 const urls=Object.fromEntries(['up','down','block','bk'].map(kind=>[kind,assets.get(`flow.scrollbar_${kind}`)?.url]));
 if(Object.values(urls).some(url=>!url))return {sync(){},dispose(){}};
 const track=el('div',null,'dark-scroll-track');Object.assign(track.style,{left:'244px',top:'1px',height:'316px',backgroundImage:`url("${urls.bk}")`,backgroundPosition:'center',backgroundSize:'100% 100%'});
 const makeButton=(kind,label)=>{const button=el('button');button.type='button';button.title=label;button.setAttribute('aria-label',label);button.dataset.testid=`friends-native-scroll-${kind}`;button.style.backgroundImage=`url("${urls[kind]}")`;track.append(button);return button;};
 const up=makeButton('up','Lên'),down=makeButton('down','Xuống'),thumb=makeButton('block','Kéo để cuộn');down.style.bottom='0px';
 const abort=new AbortController(),height=316,step=34;
 const metrics=()=>{const client=viewport.clientHeight,max=Math.max(0,viewport.scrollHeight-client),travel=height-36,thumbHeight=Math.max(18,Math.round(travel*client/Math.max(1,client+max)));return{client,max,travel,thumbHeight,range:Math.max(1,travel-thumbHeight)};};
 const sync=()=>{const m=metrics();thumb.style.height=`${m.thumbHeight}px`;thumb.hidden=!m.max;thumb.style.top=`${18+(m.max?m.range*viewport.scrollTop/m.max:0)}px`;};
 up.addEventListener('click',()=>{viewport.scrollTop-=step;},{signal:abort.signal});down.addEventListener('click',()=>{viewport.scrollTop+=step;},{signal:abort.signal});
 viewport.addEventListener('scroll',sync,{passive:true,signal:abort.signal});track.addEventListener('wheel',event=>{if(!event.ctrlKey){event.preventDefault();viewport.scrollTop+=step*Math.sign(event.deltaY);}},{passive:false,signal:abort.signal});
 track.addEventListener('click',event=>{event.stopPropagation();if(event.target!==track)return;const rect=track.getBoundingClientRect(),scale=height/Math.max(1,rect.height),local=(event.clientY-rect.top)*scale;viewport.scrollTop+=viewport.clientHeight*(local>thumb.offsetTop?1:-1);},{signal:abort.signal});
 thumb.addEventListener('pointerdown',event=>{event.preventDefault();thumb.setPointerCapture(event.pointerId);const rect=track.getBoundingClientRect(),scale=height/Math.max(1,rect.height),startY=event.clientY,startScroll=viewport.scrollTop,m=metrics(),scrollPerPixel=scale*m.max/m.range;const move=next=>{viewport.scrollTop=startScroll+(next.clientY-startY)*scrollPerPixel;};const end=()=>{thumb.removeEventListener('pointermove',move);thumb.removeEventListener('lostpointercapture',end);};thumb.addEventListener('pointermove',move,{signal:abort.signal});thumb.addEventListener('lostpointercapture',end,{once:true,signal:abort.signal});},{signal:abort.signal});
 container.append(track);const observer=new ResizeObserver(sync);observer.observe(viewport);sync();
 return {sync,dispose:()=>{abort.abort();observer.disconnect();track.remove();}};
}

export class M833Friends extends M831Events{
 constructor(options){super({...options,mode:'friends',nativeComponent:'FriendsFrame',nativeCatalog:C,stageSize:{width:1000,height:620},apiBase:'/api/netzone-social/',storagePrefix:'bb-m833-friends:'});this.onWhisper=options.onWhisper||(()=>{});this.onInvite=options.onInvite;}
 initExtra(){Object.assign(this.surface.style,{inset:'auto',left:'338px',top:'7px',width:'324px',height:'606px'});this.root.classList.add('m833-friends');this.root.setAttribute('aria-label','Bạn bè và danh sách chặn');this.q('btnClose').dataset.testid='friends-native-close';this.t('_FriendsFrame_Label1','Bạn bè');this.openGroups=new Set(['friends']);this.lastSearch='';this.searchGeneration=0;
  const relation=this.q('treeRelation');this.viewport=el('div',null,'dark-friend-tree dark-scroll-content');relation.replaceChildren(this.viewport);
  this.scrollTrack=attachNativeFriendScroll(relation,this.viewport,this.assets);
  this.searchInput=this.q('txtSearch');if(this.searchInput.tagName!=='INPUT')this.searchInput=this.searchInput.querySelector('input');this.searchInput.maxLength=80;this.searchInput.placeholder='Tìm tên bạn trong d.sách';this.searchInput.setAttribute('aria-label','Tên bạn');this.searchInput.dataset.testid='friends-native-search';this.searchInput.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing){e.preventDefault();this.searchPlayers();}};
  this.searchInput.oninput=()=>this.renderList();this.q('btnAddFriend').dataset.testid='friends-native-add';this.q('btnAddBlack').dataset.testid='friends-native-block';
  Object.assign(this.statusLine.style,{left:'28px',top:'552px',width:'268px',height:'28px'});Object.assign(this.retry.style,{left:'29px',top:'580px',width:'266px',height:'22px'});
 }
 render(){if(!this.data)return;this.renderCharacterHeader();this.renderList();this.native.layout();this.refresh();
 }
 renderCharacterHeader(){const c=this.client.state?.meta?.character||{},key=JSON.stringify([c.name,c.avatarId,c.level]);if(key===this.headerKey)return;this.headerKey=key;this.t('lblPlayerName',c.name||'');
  const avatar=this.assets.get(this.assets.chrome?.avatars?.[String(c.avatarId)]);if(avatar)this.native.setImage(this.q('imgHead'),avatar);this.renderLevel(c.level);
 }
 update(){super.update();if(this.disposed)return;const before=this.headerKey;this.renderCharacterHeader();if(before!==this.headerKey)this.native.layout();}
 renderLevel(value){const host=this.q('cvsCharLevel'),level=Number(value),key=String(value);if(!Number.isFinite(level)||level<1){const old=host.querySelector('[data-native-level-effect]');old?.dispose?.();old?.remove();host.hidden=true;delete host.dataset.charLevel;return;}if(host.dataset.charLevel===key)return;
  const old=host.querySelector('[data-native-level-effect]');old?.dispose?.();old?.remove();const badge=this.assets.get(`chrome.charLevel${level}`);host.hidden=!badge;
  if(!badge){delete host.dataset.charLevel;return;}host.dataset.charLevel=key;this.native.setImage(host.querySelector('[data-native-id="imgRank"]')||host,badge);
  const effectIndex=level<11?0:Math.min(6,1+Math.floor((level-11)/5)),effect=effectIndex&&this.assets.get(`chrome.charLevelEffect${effectIndex}`),strip=effect?.levelStrip&&nativeLevelStrip({assets:this.assets},effect);if(strip)host.append(strip);
 }
 renderList(){if(!this.data||!this.viewport)return;const list=this.viewport,query=(this.searchInput?.value||'').trim().toLocaleLowerCase('vi'),previousQuery=this.lastSearch||'',scroll=query===previousQuery?list.scrollTop:0;
  if(query&&query!==previousQuery)for(const group of ['friends','blocked'])if((this.data[group]||[]).some(peer=>peer.name?.toLocaleLowerCase('vi').includes(query)))this.openGroups.add(group);
  this.lastSearch=query;list.replaceChildren();
  for(const [group,title]of [['mentors','Sư Đồ'],['friends','Bạn bè'],['blocked','Sổ đen']]){const expanded=this.openGroups.has(group),head=el('button',title,'friend-group');head.type='button';head.setAttribute('aria-expanded',String(expanded));list.append(head);head.onclick=()=>{this.openGroups.has(group)?this.openGroups.delete(group):this.openGroups.add(group);this.renderList();};if(!expanded)continue;
   for(const peer of this.data[group]||[]){const name=String(peer.name||'');if(!name||!name.toLocaleLowerCase('vi').includes(query))continue;const b=el('button',name,'friend-entry');b.type='button';b.title=name;b.dataset.peerId=peer.id;b.dataset.online=String(!!peer.online);b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded',String(this.selectedPeerId===String(peer.id)));b.onclick=()=>this.options(peer);list.append(b);}
  }
  list.scrollTop=scroll;this.scrollTrack?.sync();
 }
 refresh(){this.retry.hidden=!this.pending;this.retry.disabled=this.busy;for(const id of ['btnAddFriend','btnAddBlack'])this.q(id).disabled=this.busy||!!this.pending;}
 async searchPlayers(block=false){if(!this.current()||this.busy||this.pending)return;const query=this.searchInput.value.trim();if(!query){this.searchInput.focus();this.notice('Nhập tên, tài khoản hoặc ID rồi nhấn Enter.');return;}const generation=++this.searchGeneration;this.notice('Đang tìm người chơi…');
  try{const response=await fetch('/api/friends/search?q='+encodeURIComponent(query),{credentials:'same-origin',cache:'no-store',signal:this.abort.signal});const data=await response.json();if(!this.current()||generation!==this.searchGeneration)return;if(!response.ok||!data.success||data.profileId!==this.accountId)throw new Error(data.message||'Chưa tìm được người chơi.');const panel=this.dialog(block?'Thêm vào danh sách chặn':'Tìm và kết bạn');for(const peer of data.players){const row=el('div',null,'m833-search-result');row.append(el('span',peer.name+' · ID '+peer.id),this.button(block?'Chặn':peer.isFriend?'Xem':'Thêm bạn',()=>block?this.change('relation_block',peer):peer.isFriend?this.options(peer):this.change('relation_add_friend',peer),'friends-result-'+peer.id));panel.append(row);}if(!data.players.length)panel.append(el('p','Không tìm thấy người chơi.'));this.notice('');
  }catch(e){if(this.current()&&generation===this.searchGeneration)this.notice(e.message,true);}
 }
 closeModal(){const selected=this.selectedPeerId;super.closeModal();this.selectedPeerId=null;if(!selected||!this.viewport)return;const row=[...this.viewport.querySelectorAll('.friend-entry')].find(node=>node.dataset.peerId===selected);row?.setAttribute('aria-expanded','false');if(row&&!this.disposed)row.focus({preventScroll:true});}
 options(peer){if(this.busy||this.pending)return;const blocked=peer.blocked,friend=peer.isFriend??this.data.friends.some(r=>r.id===peer.id),panel=this.dialog(peer.name+' · ID '+peer.id);this.selectedPeerId=String(peer.id);const selected=[...this.viewport.querySelectorAll('.friend-entry')].find(node=>node.dataset.peerId===this.selectedPeerId);selected?.setAttribute('aria-expanded','true');
  if(!blocked){panel.append(this.button('Chat riêng',()=>{this.closeModal();this.onWhisper(peer);},'friend-whisper-'+peer.id));if(this.client.state?.play?.phase==='room'&&peer.online&&this.onInvite)panel.append(this.button('Mời vào phòng',()=>this.onInvite(peer.id),'friend-invite-'+peer.id));panel.append(this.button(friend?'Xóa bạn':'Thêm bạn',()=>this.change(friend?'relation_remove_friend':'relation_add_friend',peer),'friend-relation-'+peer.id),this.button('Chặn người chơi',()=>this.change('relation_block',peer),'friend-block-'+peer.id));}
  else panel.append(this.button('Bỏ chặn',()=>this.change('relation_unblock',peer),'friend-unblock-'+peer.id));
  panel.append(this.button('Sao chép tên',async()=>{try{await navigator.clipboard.writeText(peer.name);this.notice('Đã sao chép tên.');}catch{this.notice('Tên người chơi: '+peer.name);}}));
 }
 change(action,peer){if(['relation_block','relation_remove_friend'].includes(action)){const panel=this.dialog(action==='relation_block'?'Chặn người chơi':'Xóa khỏi bạn bè');panel.append(el('p',(action==='relation_block'?'Chặn chat riêng và ẩn tin nhắn của ':'Xóa ')+peer.name+'?'),this.button('Xác nhận',()=>this.perform({action,targetId:peer.id}),'friends-confirm'));return;}return this.perform({action,targetId:peer.id});}
 showReceipt(receipt){this.notice(receipt.message||'Đã cập nhật danh sách.');}
 action(id){if(id==='btnClose')return this.onClose();if(id==='btnAddFriend')return this.searchPlayers();if(id==='btnAddBlack')return this.searchPlayers(true);}
 dispose(){this.searchGeneration++;this.scrollTrack?.dispose();const effect=this.q('cvsCharLevel')?.querySelector('[data-native-level-effect]');effect?.dispose?.();super.dispose();}
}
