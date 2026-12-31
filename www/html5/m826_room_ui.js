import {M824NativeUI} from './m824_native_ui.js';
import {ROOM_NATIVE_CATALOG} from './m826_room_catalog.js';
import {element,assetImage,nativeText} from './m8_ui_helpers.js';
import {roomNamePresentation,styleRoomPlayerName,roomOrnamentKey,roomOrnamentRect} from './m81330_room_layout.js';
const at=(e,x,y,w,h)=>{Object.assign(e.style,{position:'absolute',left:x+'px',top:y+'px',...(w==null?{}:{width:w+'px'}),...(h==null?{}:{height:h+'px'})});return e;};
export function createNetzoneRoomForm(onClose,assets){
 const root=element('div',null,'m826-create-frame'),native=new M824NativeUI(root,ROOM_NATIVE_CATALOG,id=>{if(id==='btnCancel')onClose();},{component:'PvpCreateRoomFrame',fixed:true});native.root.classList.add('m824-native');
 const query=id=>native.root.querySelector(`[data-native-id="${id}"]`);query('txtDesc').hidden=true;query('label1').hidden=true;
 const close=query('btnCancel');Object.assign(close._native.description.properties,{x:433,y:15,width:24,height:24});close._native.description.styles={};close.setAttribute('aria-label','Đóng tạo phòng');close.dataset.testid='room-create-close';
 close.replaceChildren(assetImage(assets.get('public.close'),'Đóng'));close._native.fixedArt=true;
 return {root,content:native.root,native,query};
}
export function createTallRoomCard(ui,person,slot,host,seat,{closed=false}={}){
 const root=at(element('article',null,'m84-room-card m817-random-card m826-native-card'),20+slot*157,81,158,318),native=new M824NativeUI(root,ROOM_NATIVE_CATALOG,()=>{},{component:'RoomPlayerFrame',fixed:true});native.root.classList.add('m824-native');
 const q=id=>native.root.querySelector(`[data-native-id="${id}"]`),hide=id=>{const e=q(id);if(e)e.hidden=true;};
 root.dataset.slot=String(slot);root.dataset.camp='1';root.dataset.accountId=person?String(person.accountId):'';
 for(const id of ['btnAddFriend','btnHost','btnHand','imgHonor','imgHelper','imgRent','gridBuff1','gridBuff2','cvsBubble','frmInteract','cvsCountDown','imgUnRecallIcon','image4'])hide(id);
 let portrait=null;const mutations=[],own=person?.accountId===ui.state.accountId,master=person?.accountId===(ui.state.multiplayer?.room?.owner_id||ui.state.flow.creatorAccountId);
 if(!person){native.applyState(native.root,closed?'close':'waiting',false);root.setAttribute('aria-label',closed?'Vị trí đóng · PvE tổ đội tối đa hai người':`Vị trí ${slot+1} · Đang chờ người chơi`);}
 else{
  root.setAttribute('aria-label',person.name);q('imgSelf').hidden=!own;
  const namePresentation=roomNamePresentation(person,ui.assets),name=styleRoomPlayerName(q('lblPlayerName'),namePresentation);name.textContent=person.name;name.title=person.name;Object.assign(name._native.description.properties,{x:namePresentation.name[0],y:namePresentation.name[1],width:namePresentation.name[2],height:namePresentation.name[3]});
  const vip=roomNamePresentation(person,ui.assets);q('imgVipLevel').hidden=!vip.vipAsset;if(vip.vipAsset){native.setImage(q('imgVipLevel'),vip.vipAsset);at(q('imgVipLevel'),...vip.vip);Object.assign(q('imgVipLevel')._native.description.properties,{x:vip.vip[0],y:vip.vip[1],width:vip.vip[2],height:vip.vip[3]});}
  const head=ui.assets.get(ui.assets.chrome?.avatars?.[String(person.avatarId)]);q('imgHead').replaceChildren(...(head?[assetImage(head,person.name)]:[]));
  const badge=ui.assets.get('chrome.charLevel'+person.level);q('cvsCharLevel').replaceChildren(...(badge?[assetImage(badge,'Cấp '+person.level)]:[]));
  const tank={...person,level:person.tankLevel||1};portrait=ui.assets.portraitForTank(tank,{size:140,animate:true,preferNative:true});native.root.append(at(portrait,9,125,140,140));
  q('lblTankName').textContent=nativeText(ui.assets.garage.items[ui.assets.garage.skins.find(s=>s.externalId===person.externalId&&s.tankId===person.tankId)?.itemId]?.name||ui.assets.tankName(person.tankId));q('lblTankName').title=q('lblTankName').textContent;Object.assign(q('lblTankName')._native.description.properties,{x:41,width:105,height:22});
  const tankLevel=ui.assets.get('tank.level'+tank.level)||ui.assets.get('chrome.tankLevel'+tank.level);q('imgTankLevel').replaceChildren(...(tankLevel?[assetImage(tankLevel,'Lv.'+tank.level)]:[]));
  const ornament=ui.assets.accountPresentation?.decorations?.[String(person.decorateId)],key=roomOrnamentKey(ornament,'normal'),art=key&&ui.assets.get(key),rect=roomOrnamentRect(art,'normal');
  if(rect){const img=ui.assets.menuArt(art,'','m826-room-ornament',{nativePriority:20});q('imgOrnate').replaceChildren(at(img,rect.x,rect.y,rect.width,rect.height));Object.assign(q('imgOrnate')._native.description.properties,{width:158,height:318});q('imgOrnate').style.overflow='hidden';}else hide('imgOrnate');
  const info=q('btnPlayerInfo');Object.assign(info._native.description.properties,{x:121});info.hidden=!own;info.setAttribute('aria-label','Hồ sơ '+person.name);info.onclick=()=>ui.navigate('profile');
  const roomId=ui.state.multiplayer?.room?.room_id,account=ui.state.accountId,generation=ui.client.generation;
  const kick=q('btnKick');kick.hidden=!host||own;kick.setAttribute('aria-label','Mời '+person.name+' rời phòng');kick.dataset.testid='room-remove-'+seat?.slot;kick.onclick=()=>{if(!kick.disabled&&ui.state.multiplayer?.room?.room_id===roomId&&ui.state.accountId===account&&ui.client.generation===generation)ui.run(()=>ui.client.removeRoomSeat(seat.slot,seat.account_id));};mutations.push(kick);
  for(const id of ['cvsTank','imgMasterBG','imgMemberBG','imgMasterIcon','imgMemberIcon','imgRedReady','lblPing'])q(id).style.zIndex='1';
 }
 native.layout();const owner=q('imgMasterIcon'),ready=q('imgRedReady'),ping=q('lblPing');
 return {root,person,portrait,ready,owner,ping,own,master,mutations,native,updateState(){if(person){q('imgMasterBG').hidden=!master;q('imgMemberBG').hidden=master;q('imgMemberIcon').hidden=master;}},dispose(){portrait?.dispose?.();native.dispose();}};
}
