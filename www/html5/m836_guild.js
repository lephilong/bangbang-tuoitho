import {M824NativeUI} from './m824_native_ui.js';
import {M836NativeChat} from './m836_native_chat.js';
import {GUILD_NATIVE_CATALOG} from './m836_guild_catalog.js';
import {renderNativeGuildSkills} from './m81343_guild_skills.js';
import {renderGuildInvitations,guildPermissions} from './m81_guild_management.js';
import {element,numberText} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';

const size=(node,width,height)=>Object.assign(node._native.description.properties,{width,height});
export function guildFrameRights(account,charUuid){
 const member=Object.values(account.members||{}).flat().find(m=>m.charUuid===charUuid);
 return {member,officer:!!account.guild&&[account.guild.leaderUuid,account.guild.viceLeaderUuid].includes(charUuid),permissions:guildPermissions(account,charUuid,member)};
}
/** Native frame plus existing authoritative Guild mutations and shared chat. */
export function renderNetzoneGuild(ui,body){
 const host=element('div',null,'m836-guild');Object.assign(host.style,{position:'absolute',width:'1018px',height:'618px'});body.append(host);
 const native=new M824NativeUI(host,GUILD_NATIVE_CATALOG,()=>{},{fixed:true,component:'CorpsFrame'}),root=native.root;
 root.classList.add('m824-native');
 const q=(id,scope=root)=>scope?.querySelector(`[data-native-id="${id}"]`);
 const bind=(id,action,testId,label)=>{const node=q(id);if(node){node.onclick=action;if(testId)node.dataset.testid=testId;if(label)node.setAttribute('aria-label',label);}return node;};
 const text=(id,value)=>{const node=q(id);if(node){if(node.matches('input,textarea'))node.value=String(value??'');else node.textContent=String(value??'');}};
 const hide=id=>{const node=q(id);if(node)node.hidden=true;};
 const account=ui.snapshot.account||{},guild=account.guild,charUuid=ui.snapshot.meta?.character?.charUuid;
 const rights=guildFrameRights(account,charUuid);
 if(guild){
  native.applyState(root,'member',false);if(rights.officer)native.applyState(root,'viceLeader',false);
  if(!rights.officer&&account.teams?.find(t=>t.teamId===account.selfTeamId)?.leaderUuid===charUuid)native.applyState(root,'teamLeader',false);
  // The Flash proxy populated this officer overlay. Management is rendered in
  // its own native modal here; an empty overlay must not intercept Donate.
  hide('canvas4');
  const info=q('canvas2');info.append(native.component('ClanMyInfo'));size(info,298,394);
  const team=account.teams?.find(t=>t.teamId===account.selfTeamId);
  const leader=Object.values(account.members||{}).flat().find(m=>m.charUuid===guild.leaderUuid);
  text('lblClanName',guild.name);text('lblClanLeaderName',account.buddies?.[leader?.accountId]?.name||'—');
  const leaderLevel=q('cvsLeaderLevel'),badge=ui.assets.get('chrome.charLevel'+Number(account.buddies?.[leader?.accountId]?.level||1));
  if(leaderLevel&&badge){leaderLevel.replaceChildren();size(leaderLevel,80,40);const image=element('img');image.src=badge.url;image.alt='Cấp '+Number(account.buddies?.[leader?.accountId]?.level||1);Object.assign(image.style,{width:'80px',height:'40px'});leaderLevel.append(image);}
  text('txtActiveValue',numberText(guild.activeValue||0));text('txtCoin',numberText(guild.coin));text('txtLevel',guild.level);text('txtTeamMoney',numberText(team?.coin||0));text('txtNotice',guild.notice||'');
  const next=(ui.catalog.guildLevels||[]).find(row=>row.nLevel===guild.level);
  if(rights.officer&&next?.iNextCoin){const upgrade=ui.button('Nâng cấp Guild',()=>ui.confirm('Nâng cấp Guild',`Tiêu ${numberText(next.iNextCoin)} quỹ Guild để lên cấp ${guild.level+1}.`,()=>ui.client.guildAction('upgrade'),{success:'Đã nâng cấp Guild.'}),{disabled:!ui.canMutate()||guild.coin<next.iNextCoin,testId:'guild-upgrade'});Object.assign(upgrade.style,{position:'absolute',left:'158px',top:'333px',height:'28px'});info.append(upgrade);}
  const members=q('canvas1');members.replaceChildren();size(members,489,320);ui.renderGuildMembers(members,account);
  bind('btnMyClan',()=>{ui.guildTab='members';ui.render();},'guild-tab-members','Thành viên Guild');
  bind('btnLeaveClan',()=>ui.confirm('Rời Guild','Rời Guild hiện tại? Giới hạn tham gia lại trong ngày do máy chủ áp dụng.',()=>ui.client.guildAction('leave'),{button:'Rời Guild',success:'Đã rời Guild.'}),'guild-leave','Rời Guild');
  bind('btnCreateTeam',()=>ui.openGuildCreation(true),'guild-native-create-team','Tạo Team');
  bind('btnSkill',()=>{ui.guildTab='skills';ui.render();},'guild-tab-skills','Kỹ năng Guild');
  const donate=()=>{const item=ui.catalog.guildItems?.['8000002'];if(item)ui.confirm('Cống hiến Team','',null,{kind:'donation',item});};
  bind('btnDonate',donate,'guild-native-donate','Cống hiến Team');bind('btnCorpsCountribute',donate,'guild-native-contribute','Cống hiến Guild');
  bind('btnJoinLeague',()=>ui.onNavigate('guildwar'),'guild-native-battle','Vào đấu Guild');
  bind('btnWatchMatchRule',()=>ui.onNavigate('guildwar'),'guild-native-rules','Thể lệ đấu Guild');
  bind('btnRank',()=>ui.onNavigate('leaderboard'),'guild-native-rank','Xếp hạng Guild');
  for(const id of ['btnMemberInvite','btnInvite'])bind(id,()=>ui.openGuildInvite(account.selfTeamId),'guild-native-invite','Mời vào Guild');
  if(rights.officer)hide('btnInvite');
  const manage=()=>{ui.guildTab='manage';ui.render();};
  for(const id of ['btnRecruitManage','btnAppoint','btnViewApply'])bind(id,manage,id==='btnRecruitManage'?'guild-tab-manage':undefined,'Quản lý Guild');
  for(const id of ['btnCorpsGift','btnBuyBack']){const n=q(id);if(n){n.disabled=true;n.title='Chưa mở tại bản tham khảo';n.setAttribute('aria-label',n.title);}}
  hide('lblActTime');
 }else{
  const join=q('canvas3');join.replaceChildren();size(join,788,299);
  const delegated=element('div',null,'m836-guild-join');ui.renderGuildJoin(delegated);
  const list=delegated.querySelector('.m8-account-columns')?.firstElementChild;
  if(list){
   list.classList.add('m856-guild-directory');
   list.querySelector('h3')?.remove();list.querySelector('.m8-account-pager')?.remove();list.querySelector('label')?.remove();
   const search=list.querySelector('input');
   search.setAttribute('aria-label','Tên Guild');
   const toolbar=element('div',null,'m856-guild-search');
   const searchButton=list.querySelector('[data-testid="guild-search"]');
   toolbar.append(search,searchButton);
   const results=element('div',null,'m856-guild-results');
   results.append(...list.children);
   list.append(toolbar,results);
   join.append(list);
  }
  bind('btnCreateCorps',()=>ui.openGuildCreation(false),'guild-native-create','Tạo Guild');
  bind('btnSearchCorps',()=>list?.querySelector('input')?.focus(),'guild-native-search','Tìm Guild');
  const filter=bind('cbShowCanJoin',()=>{ui.guildJoinable=!ui.guildJoinable;ui.guildPage=0;ui.loadSection();},'guild-joinable','Chỉ Guild có thể gia nhập');
  if(filter){
   native.setSelected(filter,!!ui.guildJoinable);
   filter.setAttribute('aria-pressed',String(!!ui.guildJoinable));
  }
  const pages=Math.max(1,Math.ceil(Number(ui.cache.guildList?.amount||0)/10)),page=ui.guildPage||0;
  const move=delta=>{ui.guildPage=Math.max(0,Math.min(pages-1,page+delta));ui.loadSection();};
  const prev=bind('btnPreviousPage',()=>move(-1),'guild-page-prev','Trang trước'),next=bind('btnNextPage',()=>move(1),'guild-page-next','Trang sau');
  if(prev)prev.disabled=page<=0;if(next)next.disabled=page+1>=pages;
  text('lblPage',`${page+1}/${pages}`);
  const eligible=()=> (ui.cache.guildList?.datas||[]).find(r=>r.auto_join&&list?.querySelector(`[data-testid="guild-join-${r.guild_id}"]`)?.disabled===false);
  const quick=bind('btnJoinCorps',()=>{const row=eligible();if(row)list.querySelector(`[data-testid="guild-join-${row.guild_id}"]`).click();},'guild-native-quick-join','Vào nhanh Guild');
  if(quick){
   quick.disabled=!eligible();
   // The original button_ico_joinlegion_t bitmap already contains its caption.
   // Another HTML caption overlays the source lettering at narrow viewports.
  }
 }
 const close=bind('btnClose',()=>ui.onClose(),'guild-close','Đóng Guild');
 if(close){size(close,24,24);close.style.background='transparent url("'+ui.assets.ui.assets['public.close'].url+'") center/contain no-repeat';}
 for(const node of root.querySelectorAll('[data-component="NumTipFrame"],[data-component="SystemSetBar"],[data-component="CommunityMenuFrame"]'))node.hidden=true;
 const menu=q('frmMainButton');
 const routes={btnTank:'garage',btnShop:'shop',btnPackage:'inventory',btnCrystal:'crystals',btnHelper:'companions',btnMilitaryRank:'military',btnFriend:'friends',btnRank:'leaderboard',btnSocial:'mailbox',btnCorps:'guild',btnCorpsWar:'guildwar',btnQuest:'quests'};
 for(const[id,route]of Object.entries(routes)){const button=q(id,menu);if(button){button.onclick=()=>ui.onNavigate(route);button.setAttribute('aria-label',({garage:'Tank',shop:'Cửa hàng',inventory:'Túi đồ',crystals:'Tinh thể',companions:'Trợ thủ',military:'Quân hàm',friends:'Bạn bè',leaderboard:'Xếp hạng',guild:'Guild',guildwar:'Lãnh thổ chiến',mailbox:'Hòm thư',quests:'Nhiệm vụ'})[route]);}}
 const settings=q('btnSystemSet',menu);if(settings)settings.onclick=()=>ui.onSettings?.();
 const exit=q('btnBack',menu);if(exit){exit.onclick=()=>ui.onClose();exit.setAttribute('aria-label','Về sảnh');}
 const chat=new M836NativeChat();Object.assign(chat,{host,root,native,query:q,ui:{get state(){return ui.snapshot;},navigate:route=>ui.onNavigate(route)}});chat.initChat();
 // The original 1000px body lives inside an 1018px frame. Leave its 760px dock
 // clear; compact input controls use the same measured layout as the lobby.
 native.afterLayout=()=>chat.layoutChat(1000);
 const sidebar=q('cvsPlayerList'),players=q('lstPlayer',sidebar);
 let disposed=false,sidebarRequest=0;
 const renderPlayers=(rows,empty)=>{if(disposed||!players)return;players.replaceChildren(...rows.map(person=>{
  const row=element('article',null,'m836-guild-player'),name=element('strong',person.name),detail=element('span',`Cấp ${person.level||1} · ${person.status||'Offline'}`);
  const avatar=ui.assets.get(ui.assets.chrome?.avatars?.[String(person.avatarId)]);if(avatar){const image=element('img');image.src=avatar.url;image.alt='';Object.assign(image.style,{position:'absolute',left:'4px',top:'7px',width:'36px',height:'36px',objectFit:'contain'});row.append(image);}
  row.append(name,detail);if(person.id!==Number(ui.identity)){const button=ui.button('Chat riêng',()=>chat.choosePeer(person),{testId:`guild-chat-${person.id}`});row.append(button);}return row;
 }));if(!rows.length)players.append(element('p',empty));};
 const sidebarTab=async tab=>{
  ui.guildSidebarTab=tab;const request=++sidebarRequest;
  for(const[id,key]of [['btnHall','hall'],['btnFriend','friends'],['btnClan','guild']]){const node=q(id,sidebar);if(node)native.setSelected(node,key===tab);}
  const online=ui.snapshot.multiplayer?.online||[];
  if(tab==='friends'){
   try{const response=await fetch('/api/friends',{credentials:'same-origin',cache:'no-store'});const data=await response.json();if(disposed||request!==sidebarRequest)return;if(!response.ok)throw Error();renderPlayers((data.friends||[]).map(p=>({...p,status:p.online?'Online':'Offline'})),'Chưa có bạn bè.');}
   catch{if(!disposed&&request===sidebarRequest)renderPlayers([],'Chưa tải được bạn bè.');}
  }else if(tab==='guild'){
   const rows=Object.values(account.members||{}).flat().map(m=>{const p=account.buddies?.[m.accountId]||{},presence=online.find(o=>o.account_id===m.accountId);return {id:m.accountId,name:p.name||m.charUuid,level:p.level,avatarId:p.avatarId,status:presence?'Online':'Offline'};});renderPlayers(rows,guild?'Chưa có thành viên.':'Bạn chưa tham gia Guild.');
  }else renderPlayers(online.map(p=>({id:p.account_id,name:p.name,level:p.level,avatarId:p.avatar_id,status:{lobby:'Ở sảnh',waiting:'Trong phòng',selecting:'Chọn tank',battle:'Đang đấu'}[p.status]||'Đang bận'})),'Chưa có người chơi online.');
 };
 if(sidebar&&players){
  players.classList.add('m856-guild-players');players.style.overflow='auto';for(const[id,key]of [['btnHall','hall'],['btnFriend','friends'],['btnClan','guild']]){const node=q(id,sidebar);if(node){node.onclick=()=>sidebarTab(key);node.dataset.testid='guild-sidebar-'+key;node.setAttribute('aria-label',({hall:'Người chơi online',friends:'Bạn bè',guild:'Thành viên Guild'})[key]);}}
  sidebarTab(ui.guildSidebarTab||'hall');
 }
 let presenceKey=JSON.stringify(ui.snapshot.multiplayer?.online||[]);
 ui.guildNativeUpdate=()=>{const key=JSON.stringify(ui.snapshot.multiplayer?.online||[]);if(key!==presenceKey){presenceKey=key;if(ui.guildSidebarTab!=='friends')sidebarTab(ui.guildSidebarTab||'hall');}};
 if(account.invitation||account.teamInvitation){const invitations=element('div',null,'m836-guild-invites');Object.assign(invitations.style,{position:'absolute',left:'23px',top:'410px',width:'450px',height:'120px',overflow:'auto',zIndex:'4',background:'#135b83',padding:'5px',boxSizing:'border-box'});renderGuildInvitations(ui,invitations,account);root.append(invitations);}
 const tick=()=>{chat.pollChat();chat.pollPrivateBadge();};const timer=setInterval(tick,2000);
 let overlay=null;
 if(guild&&ui.guildTab==='manage'){
  const frame=createNativePanel({assets:{...ui.assets.panels.assets,...ui.assets.ui.assets},kind:'box1',width:750,height:470,close:{asset:'public.close',x:711,y:15,label:'Đóng quản lý Guild'},onClose:()=>{ui.guildTab='members';ui.render();}});
  overlay=frame.root;overlay.classList.add('m836-guild-management');Object.assign(overlay.style,{position:'absolute',left:'134px',top:'74px',zIndex:'20'});frame.close.dataset.testid='guild-manage-close';
  const scroll=element('div');Object.assign(scroll.style,{position:'absolute',inset:'40px 22px 20px',overflow:'auto'});ui.renderGuildManage(scroll,account);frame.content.append(scroll);host.append(overlay);
 }
 if(guild&&ui.guildTab==='skills'){
  overlay=element('div',null,'m836-guild-skills');Object.assign(overlay.style,{position:'absolute',inset:'0',zIndex:'20'});host.append(overlay);
  renderNativeGuildSkills(ui,overlay,account,rights.member,{onClose:()=>{delete ui.fields.guildSkillPickerSlot;ui.guildTab='members';ui.render();}});
 }
 if(overlay)root.inert=true;
 for(const id of ['btnCreateCorps','btnCreateTeam','btnLeaveClan','btnDonate','btnCorpsCountribute','btnMemberInvite','btnInvite']){const node=q(id);if(node)node.disabled=!ui.canMutate();}
 native.layout();
 ui.guildNativeDispose=()=>{disposed=true;ui.guildNativeUpdate=null;sidebarRequest++;clearInterval(timer);chat.disposeChat();native.dispose();host.remove();};
 return host;
}
