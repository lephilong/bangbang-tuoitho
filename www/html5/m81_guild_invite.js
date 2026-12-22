// The invite targets a team selected from the signed-in player's Guild.
// No fabricated friend directory. Existing invitation acknowledgement is not delivery proof.
import {element,assetImage,textInput} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';
function at(n,x,y,w,h){Object.assign(n.style,{position:'absolute',left:`${x}px`,top:`${y}px`,...(w?{width:`${w}px`}:{}),...(h?{height:`${h}px`}:{})});return n;}
export function guildInviteTabStops({close,name,friend,submit,friendsList}){
 const visibleOptions=friendsList&&!friendsList.hidden?[...friendsList.querySelectorAll('button')]:[];
 return [close,name,friend,...visibleOptions,submit].filter(node=>node&&!node.disabled&&!node.hidden);
}
export function guildInviteFriendRows(response,data,identity,permission){
 if(permission)throw new Error(permission);
 if(!response.ok||!data?.success)throw new Error(data?.message||`Chưa tải được danh sách bạn bè (HTTP ${response.status}).`);
 if(data.profileId!==Number(identity))throw new Error('Phiên đã thay đổi. Hãy mở lại cửa sổ mời.');
 return (Array.isArray(data.friends)?data.friends:[]).filter(row=>Number.isSafeInteger(row?.id)&&row.id>0
  &&typeof row.name==='string'&&row.name.trim()&&row.name.length<=100);
}
export function renderGuildInvite(ui,value){
 const epoch=ui.epoch,generation=ui.client.generation,identity=ui.identity;let submitted=false;
 const current=()=>!ui.disposed&&!submitted&&ui.epoch===epoch&&ui.client.generation===generation&&ui.identity===identity&&ui.confirmation===value;
 const assets={...ui.assets?.panels?.assets,...ui.assets?.ui?.assets},overlay=element('div',null,'m8-account-modal');
 let friendRequest=0,friendController=null;
 const cancelFriendLoad=()=>{friendRequest++;friendController?.abort();friendController=null;};
 const close=()=>{if(current()&&!ui.pending){cancelFriendLoad();ui.confirmation=null;ui.render();}};
 const panel=createNativePanel({assets,width:358,height:300,state:'CONFIRM',close:{asset:'public.close',x:319,y:15,label:'Hủy'},onClose:close});
 panel.close.dataset.testid='account-confirm-cancel';panel.close.disabled=!!ui.pending;
 panel.root.setAttribute('role','dialog');panel.root.setAttribute('aria-modal','true');panel.root.setAttribute('aria-label',value.title);
 Object.assign(panel.content.style,{font:'bold 14px Tahoma,sans-serif',color:'#fff'});
 function label(key,text,y){const a=assets[key],n=a?assetImage(a):element('div',text);if(!a)n.style.textAlign='center';panel.content.append(at(n,a?(358-a.width)/2:25,y,a?.width||308,a?.height||24));}
 label('invite.title',value.title,20);label('invite.name','Nhập tên nhân vật được mời',86);
 const context=element('div',value.teamName);context.style.textAlign='center';panel.content.append(at(context,25,57,308,22));
 const name=textInput(ui.fields['gm-invite-name']||'',{maxLength:100});name.dataset.accountField='gm-invite-name';name.setAttribute('aria-label','Tên nhân vật được mời');const input=assets['dialog.inputMedium'];
 Object.assign(name.style,{boxSizing:'border-box',padding:'5px 15px',background:input?`url("${input.url}") no-repeat`:'transparent',border:'none',color:'#fff',font:'bold 16px Tahoma,sans-serif'});panel.content.append(at(name,74,121,210,35));
 const friendsList=element('div');friendsList.hidden=true;friendsList.id='guild-invite-friends';friendsList.setAttribute('role','group');friendsList.setAttribute('aria-label','Bạn bè có thể mời');Object.assign(friendsList.style,{boxSizing:'border-box',padding:'3px',background:'rgba(8,57,91,.96)',border:'1px solid #9bdcff',borderRadius:'4px',overflowY:'auto'});panel.content.append(at(friendsList,42,165,274,76));
 let friendsLoading=false;
 const status=element('div');status.setAttribute('role','status');Object.assign(status.style,{fontSize:'11px',textAlign:'center',color:'#fff0ac',pointerEvents:'none'});panel.content.append(at(status,20,171,318,35));
 function showFriends(visible){friendsList.hidden=!visible;status.hidden=visible;friend.setAttribute('aria-expanded',String(visible));}
 const friend=ui.button('',async()=>{
  if(!current()||friendsLoading||!ui.canMutate())return;
  if(!friendsList.hidden){showFriends(false);refresh();return;}
  const permission=value.invitePermission();if(permission){status.textContent=permission;friend.disabled=true;return;}
  friendsLoading=true;const request=++friendRequest;friendController=new AbortController();friend.disabled=true;status.textContent='Đang tải danh sách bạn bè…';
  const live=()=>current()&&overlay.isConnected&&request===friendRequest;
  try{
   const signal=AbortSignal.any([friendController.signal,AbortSignal.timeout(10000)]);
   const response=await fetch('/api/netzone-social/status',{credentials:'same-origin',cache:'no-store',signal});
   const data=await response.json();
   if(!live())return;
   const rows=guildInviteFriendRows(response,data,identity,value.invitePermission());friendsList.replaceChildren();
   if(!rows.length){friendsList.append(element('div','Chưa có bạn bè để mời.'));}
   else for(const peer of rows){
    const choose=ui.button(`${peer.online?'●':'○'} ${peer.name}`,()=>{if(!current())return;name.value=peer.name;ui.fields['gm-invite-name']=name.value;showFriends(false);refresh();name.focus();},{testId:`guild-invite-friend-${peer.id}`});
    choose.setAttribute('aria-label',`${peer.name}${peer.online?' · đang online':' · offline'}`);Object.assign(choose.style,{display:'block',boxSizing:'border-box',width:'100%',minHeight:'23px',height:'23px',padding:'0 5px',border:'0',background:'transparent',color:peer.online?'#fff0ac':'#c9e8f7',textAlign:'left',font:'12px Tahoma,sans-serif',cursor:'pointer',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'});friendsList.append(choose);
   }
   showFriends(true);status.textContent='';
   if(rows.length)friendsList.querySelector('button')?.focus({preventScroll:true});
  }catch(error){if(live()){showFriends(false);status.textContent=error.name==='TimeoutError'?'Máy chủ phản hồi chậm. Hãy thử lại.':error.name==='SyntaxError'?'Chưa đọc được danh sách bạn bè.':error.message;}}
  finally{if(request===friendRequest){friendsLoading=false;friendController=null;if(current())friend.disabled=!ui.canMutate()||!!value.invitePermission();}}
 },{disabled:!ui.canMutate()});
 friend.setAttribute('aria-label','Chọn từ danh sách bạn bè');friend.setAttribute('aria-expanded','false');friend.setAttribute('aria-controls','guild-invite-friends');friend.title='Chọn một người bạn đang có trong danh sách.';const friendArt=assets['invite.friends'];if(friendArt)friend.append(assetImage(friendArt));Object.assign(friend.style,{border:'none',padding:'0',background:'transparent'});panel.content.append(at(friend,288,128,friendArt?.width||32,friendArt?.height||24));
 const submit=ui.button('',()=>{if(!current()||!ui.canMutate())return;const state=value.inviteState(name.value);if(state.error){refresh();return;}cancelFriendLoad();submitted=true;submit.disabled=true;panel.close.disabled=true;ui.fields['gm-invite-name']=name.value;ui.perform(()=>value.task(name.value),value.success);},{testId:'account-confirm'});
 submit.setAttribute('aria-label','Xác nhận mời');const icon=assets['dialog.confirm'];if(icon)submit.append(at(assetImage(icon),(120-icon.width)/2,(35-icon.height)/2,icon.width,icon.height));Object.assign(submit.style,{border:'none',padding:'0',backgroundRepeat:'no-repeat'});panel.content.append(at(submit,119,248,120,35));
 function refresh(){const state=value.inviteState(name.value);status.textContent=state.error||'';submit.disabled=!current()||!ui.canMutate()||!!state.error;submit.style.backgroundImage=`url("${assets[submit.disabled?'dialog.gray':'dialog.green'].url}")`;}
 name.addEventListener('input',()=>{if(current()){ui.fields['gm-invite-name']=name.value;refresh();}});
 overlay.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(!friendsList.hidden){showFriends(false);refresh();friend.focus();return;}close();}if(e.key==='Tab'){e.preventDefault();const list=guildInviteTabStops({close:panel.close,name,friend,submit,friendsList}),i=list.indexOf(document.activeElement);list[(i+(e.shiftKey?-1:1)+list.length)%list.length]?.focus();}});
 refresh();overlay.append(panel.root);overlay.initialFocus=name;return overlay;
}
