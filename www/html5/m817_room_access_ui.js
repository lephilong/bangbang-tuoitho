import {element,textInput,actionButton} from './m8_ui_helpers.js';
import {createNativePanel} from './m81_native_panel.js';

const at=(node,x,y,w,h)=>{Object.assign(node.style,{position:'absolute',left:x+'px',top:y+'px',width:w+'px',height:h+'px'});return node;};
/** Passwords live only in this transient form and the authenticated request. */
export function showRoomAccess(ui,{code=null,edit=false}={}){
  if(ui.findShade||ui.state.play.busy||ui.state.multiplayer?.queue.active)return;
  const generation=ui.client.generation,account=ui.state.accountId,token=ui.screenToken;
  const roomId=ui.state.multiplayer?.room?.room_id;
  const shade=at(element('div',null,'m81-create-shade'),0,0,1018,618);ui.findShade=shade;
  for(const child of ui.content.children)child.inert=true;ui.footer.inert=true;
  const password=textInput('',{type:'password',maxLength:16,placeholder:edit?'Để trống để bỏ mật khẩu':'Nhập mật khẩu nếu phòng có khóa'});
  password.autocomplete=edit?'new-password':'off';password.setAttribute('aria-label','Mật khẩu phòng');password.dataset.testid='room-access-password';
  const close=()=>{if(ui.state.play.busy)return;password.value='';shade.remove();ui.findShade=null;for(const child of ui.content.children)child.inert=false;ui.footer.inert=false;(edit?ui.roomPassword:ui.findButton)?.focus({preventScroll:true});};
  const panel=createNativePanel({assets:{...ui.assets.ui.assets,...ui.assets.panels.assets},kind:'box1',state:'CONFIRM',width:390,height:310,
    close:{asset:'public.close',x:351,y:15,label:'Đóng'},onClose:close});
  const title=edit?'Mật khẩu phòng':'Tìm và gia nhập đội';shade.setAttribute('role','dialog');shade.setAttribute('aria-modal','true');shade.setAttribute('aria-label',title);
  shade.append(at(panel.root,314,154,390,310));panel.content.append(at(element('strong',title,'m817-access-title'),35,20,320,26));
  const input=textInput(code||'',{maxLength:6,placeholder:'Mã phòng 6 chữ số'});input.inputMode='numeric';input.setAttribute('aria-label','Mã phòng');input.readOnly=edit||!!code;
  input.value=edit?String(roomId):input.value;input.dataset.testid='m84-find-room-id';
  panel.content.append(at(input,42,69,306,34),at(password,42,117,306,34));
  const status=at(element('p',edit?'Chỉ chủ phòng được thay đổi. Thành viên đang ở trong phòng được giữ nguyên.':'Phòng có khóa yêu cầu mật khẩu khi gia nhập.','m817-access-status'),42,160,306,61);status.setAttribute('role','status');panel.content.append(status);
  const valid=()=>ui.findShade===shade&&ui.screenToken===token&&ui.client.generation===generation&&ui.state.accountId===account
    &&ui.state.play.phase===(edit?'room':'lobby')&&(!edit||ui.state.multiplayer?.room?.room_id===roomId);
  const confirm=at(actionButton(edit?'Lưu mật khẩu':'Gia nhập',()=>ui.run(async()=>{
    if(!valid()||confirm.disabled)return;
    if(!edit&&!/^[0-9]{6}$/.test(input.value)){status.textContent='Nhập mã phòng gồm 6 chữ số.';return;}
    confirm.disabled=true;
    try{
      if(edit){await ui.client.setRoomPassword(password.value);if(valid())close();}
      else await ui.client.joinRoomCode(input.value,undefined,password.value);
      password.value='';
    }catch(error){if(valid())status.textContent=error.message;}
    finally{if(valid())confirm.disabled=false;}
  }),{className:'m816-create-submit',testId:edit?'room-password-save':'m84-find-room-confirm'}),127,253,136,36);
  panel.content.append(confirm);
  shade.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.stopPropagation();close();}
    else if(event.key==='Enter'){event.preventDefault();confirm.click();}
    else if(event.key==='Tab'){
      const controls=[...shade.querySelectorAll('button,input')].filter(el=>!el.disabled&&el.getClientRects().length),first=controls[0],last=controls.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus({preventScroll:true});}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus({preventScroll:true});}
    }
  });
  ui.content.append(shade);(edit||code?password:input).focus({preventScroll:true});
}
