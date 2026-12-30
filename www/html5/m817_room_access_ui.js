import {M824NativeUI} from './m824_native_ui.js';
import {ROOM_ACCESS_NATIVE_CATALOG} from './m817_room_access_catalog.js';
import {element,textInput,actionButton} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';

const at=(node,x,y,w,h)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;};
const roomStage={width:1018,height:618};

function scopeSnapshot(ui,edit){
  return {generation:ui.client.generation,account:ui.state.accountId,token:ui.screenToken,
    phase:edit?'room':'lobby',roomId:ui.state.multiplayer?.room?.room_id,
    ownerId:ui.state.multiplayer?.room?.owner_id};
}
function currentScope(ui,shade,snapshot,edit){
  return ui.findShade===shade&&ui.state.phase==='ready'&&ui.client.generation===snapshot.generation&&ui.state.accountId===snapshot.account
    &&ui.screenToken===snapshot.token&&ui.state.play.phase===snapshot.phase
    &&(!edit||(ui.state.multiplayer?.room?.room_id===snapshot.roomId
      &&ui.state.multiplayer?.room?.owner_id===snapshot.ownerId&&snapshot.ownerId===snapshot.account));
}
function attachRoomAccessLifecycle(ui,shade,snapshot,edit,close){
  const disposeRoomAccess=restoreFocus=>close(!!restoreFocus,true);
  const validateRoomAccess=()=>{
    if(ui.findShade!==shade)return false;
    if(!currentScope(ui,shade,snapshot,edit))close(false,true);
    return ui.findShade===shade;
  };
  ui.disposeRoomAccess=disposeRoomAccess;
  ui.validateRoomAccess=validateRoomAccess;
}
function restoreSurface(ui,shade,focusTarget,restoreFocus,snapshot){
  if(ui.findShade===shade)ui.findShade=null;
  if(ui.disposeRoomAccess)delete ui.disposeRoomAccess;
  if(ui.validateRoomAccess)delete ui.validateRoomAccess;
  shade.remove();
  for(const child of ui.content.children)child.inert=false;
  ui.footer.inert=false;
  if(restoreFocus&&ui.client.generation===snapshot.generation&&ui.state.accountId===snapshot.account
    &&ui.screenToken===snapshot.token&&focusTarget?.isConnected)focusTarget.focus({preventScroll:true});
}
function report(ui,message){
  if(!message)return;
  if(ui.error){ui.error.textContent=String(message);ui.error.hidden=false;}
  else if(ui.status)ui.status.textContent=String(message);
}
function clearRoomPassword(node){if(node)node.value='';}

/**
 * Original Dark FindRoomFrame for the room-code lookup, adapted to this
 * project's existing string-password route. EditRoomPasswordFrame remains on
 * the old local form until its exact btnClearPwd source bitmap is available.
 */
export function showRoomAccess(ui,{code=null,edit=false}={}){
  if(edit)return showLegacyEditRoomPassword(ui);
  if(ui.findShade||ui.state.play.busy||ui.state.multiplayer?.queue.active)return;
  return showNativeFindRoom(ui,{code});
}

function showNativeFindRoom(ui,{code=null}={}){
  if(ui.findShade||ui.state.play.busy||ui.state.multiplayer?.queue.active)return;
  const snapshot=scopeSnapshot(ui,false),shade=at(element('div',null,'m81-create-shade'),0,0,roomStage.width,roomStage.height);
  shade.dataset.testid='room-access-shade';shade.setAttribute('role','presentation');ui.findShade=shade;
  for(const child of ui.content.children)child.inert=true;
  ui.footer.inert=true;
  const frameHost=at(element('div',null,'m817-native-find-room-host'),330,180,358,258);
  shade.append(frameHost);
  let native=null,roomId=null,password=null,confirm=null,pending=false,disposed=false;
  const close=(restoreFocus=false,force=false)=>{
    if(disposed||(!force&&(pending||ui.state.play.busy)))return false;
    disposed=true;
    clearRoomPassword(password);
    native?.dispose();
    restoreSurface(ui,shade,ui.findButton,restoreFocus,snapshot);
    return true;
  };
  attachRoomAccessLifecycle(ui,shade,snapshot,false,close);
  const onAction=(id,node)=>{
    if(id==='btnCancel')close(true,false);
    else if(id==='btnConfirm')void submit();
  };
  try{native=new M824NativeUI(frameHost,ROOM_ACCESS_NATIVE_CATALOG,onAction,{fixed:true,component:'FindRoomFrame'});}
  catch(error){close(false,true);report(ui,error.message||'Không tải được khung tìm phòng.');return;}
  native.root.classList.add('m824-native');native.root.dataset.testid='room-access-native-frame';
  native.root.setAttribute('role','dialog');native.root.setAttribute('aria-modal','true');
  native.root.setAttribute('aria-label','Tìm và gia nhập phòng');native.root.tabIndex=-1;native.root.style.outline='none';
  const q=id=>native.root.querySelector(`[data-native-id="${id}"]`);
  roomId=q('txtRoomId');password=q('txtPassword');confirm=q('btnConfirm');const cancel=q('btnCancel');
  roomId.dataset.testid='m84-find-room-id';roomId.setAttribute('aria-label','Mã phòng');
  roomId.inputMode='numeric';roomId.maxLength=6;roomId.value=code==null?'':String(code);roomId.readOnly=code!=null;
  roomId.addEventListener('input',()=>{const start=roomId.selectionStart;roomId.value=roomId.value.replace(/[^0-9]/g,'').slice(0,6);if(start!=null)roomId.setSelectionRange(Math.min(start,roomId.value.length),Math.min(start,roomId.value.length));});
  password.dataset.testid='m84-find-room-password';password.setAttribute('aria-label','Mật khẩu phòng');
  password.type='password';password.maxLength=16;password.autocomplete='off';password.inputMode='text';
  password._native.description.properties.maxChars=16;
  confirm.dataset.testid='m84-find-room-confirm';confirm.setAttribute('aria-label','Gia nhập phòng');
  cancel.dataset.testid='m84-find-room-close';cancel.setAttribute('aria-label','Đóng tìm phòng');
  Object.assign(cancel._native.description.properties,{x:319,y:15,width:24,height:24});
  cancel._native.description.styles={};
  const closeArt=ui.assets.get('public.close');
  if(closeArt){native.setImage(cancel,closeArt);cancel._native.fixedArt=true;}
  confirm.addEventListener('click',event=>event.stopPropagation());
  shade.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close(true,false);}
    else if(event.key==='Enter'&&event.target!==confirm){event.preventDefault();event.stopPropagation();void submit();}
    else if(event.key==='Tab'){
      const controls=[cancel,roomId,password,confirm].filter(control=>!control.disabled&&!control.hidden),first=controls[0],last=controls.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus({preventScroll:true});}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus({preventScroll:true});}
    }
  },true);
  ui.content.append(shade);native.layout();
  (code!=null?password:roomId).focus({preventScroll:true});

  async function submit(){
    if(!currentScope(ui,shade,snapshot,false)||pending||confirm.disabled)return;
    const target=roomId.value.trim();
    if(!/^\d{6}$/.test(target)){report(ui,'Nhập mã phòng gồm 6 chữ số.');roomId.focus({preventScroll:true});return;}
    if(password.value.length>16){report(ui,'Mật khẩu phòng tối đa 16 ký tự.');password.focus({preventScroll:true});return;}
    pending=true;confirm.disabled=true;
    const secret=password.value;
    let joined=false;
    await ui.run(async()=>{
      if(!currentScope(ui,shade,snapshot,false))return;
      await ui.client.joinRoomCode(target,undefined,secret);
      joined=true;
    });
    if(joined){
      clearRoomPassword(password);
      if(ui.findShade===shade)close(false,true);
      return;
    }
    if(currentScope(ui,shade,snapshot,false)){
      pending=false;confirm.disabled=false;
    }
  }
}

function showLegacyEditRoomPassword(ui){
  if(ui.findShade||ui.state.play.busy||ui.state.multiplayer?.queue.active)return;
  const snapshot=scopeSnapshot(ui,true),shade=at(element('div',null,'m81-create-shade'),0,0,roomStage.width,roomStage.height);
  ui.findShade=shade;for(const child of ui.content.children)child.inert=true;ui.footer.inert=true;
  const password=textInput('',{type:'password',maxLength:16,placeholder:'Để trống để bỏ mật khẩu'});
  password.autocomplete='new-password';password.setAttribute('aria-label','Mật khẩu phòng');password.dataset.testid='room-access-password';
  let pending=false,disposed=false;
  const close=(restoreFocus=false,force=false)=>{
    if(disposed||(!force&&(pending||ui.state.play.busy)))return false;
    disposed=true;password.value='';restoreSurface(ui,shade,ui.roomPassword,restoreFocus,snapshot);return true;
  };
  attachRoomAccessLifecycle(ui,shade,snapshot,true,close);
  shade.setAttribute('role','dialog');shade.setAttribute('aria-modal','true');shade.setAttribute('aria-label','Mật khẩu phòng');
  const panel=createNativePanel({assets:{...ui.assets.ui.assets,...ui.assets.panels.assets},kind:'box1',state:'CONFIRM',width:390,height:310,
    close:{asset:'public.close',x:351,y:15,label:'Đóng'},onClose:()=>close(true,false)});
  shade.append(at(panel.root,314,154,390,310));panel.content.append(at(element('strong','Mật khẩu phòng','m817-access-title'),35,20,320,26));
  const input=textInput(String(snapshot.roomId??''),{maxLength:6,placeholder:'Mã phòng 6 chữ số'});input.inputMode='numeric';
  input.setAttribute('aria-label','Mã phòng');input.readOnly=true;input.dataset.testid='m84-edit-room-id';
  panel.content.append(at(input,42,69,306,34),at(password,42,117,306,34));
  const status=at(element('p','Chỉ chủ phòng được thay đổi. Thành viên đang ở trong phòng được giữ nguyên.','m817-access-status'),42,160,306,61);status.setAttribute('role','status');panel.content.append(status);
  const valid=()=>currentScope(ui,shade,snapshot,true);
  const confirm=at(actionButton('Lưu mật khẩu',()=>ui.run(async()=>{
    if(!valid()||confirm.disabled||pending)return;
    if(password.value.length>16){status.textContent='Mật khẩu phòng tối đa 16 ký tự.';return;}
    pending=true;confirm.disabled=true;
    try{await ui.client.setRoomPassword(password.value);if(valid())close(false,true);}
    catch(error){if(valid())status.textContent=error.message;}
    finally{if(valid()){pending=false;confirm.disabled=false;}}
  }),{className:'m816-create-submit',testId:'room-password-save'}),127,253,136,36);
  panel.content.append(confirm);
  shade.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.stopPropagation();close(true,false);}
    else if(event.key==='Enter'){event.preventDefault();confirm.click();}
    else if(event.key==='Tab'){
      const controls=[...shade.querySelectorAll('button,input')].filter(el=>!el.disabled&&el.getClientRects().length),first=controls[0],last=controls.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus({preventScroll:true});}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus({preventScroll:true});}
    }
  },true);
  ui.content.append(shade);password.focus({preventScroll:true});
}
